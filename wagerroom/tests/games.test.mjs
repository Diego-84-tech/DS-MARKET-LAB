import { test } from "node:test";
import assert from "node:assert/strict";
import { empty, handle, tick } from "../engine.mjs";
import { race } from "../engines/race.mjs";
import { coins } from "../engines/coins.mjs";
import { catalog } from "../engines/registry.mjs";
import { readFileSync, existsSync } from "node:fs";
import { art } from "../public/assets.mjs";
const start = 1000000000;
function world() {
  let db = empty();
  function act(id, action = "state", data = {}, ms = 0) {
    const copy = structuredClone(db);
    const out = handle(
      copy,
      id,
      { revision: db.players[id]?.revision ?? 0, action, ...data },
      start + ms,
      () => 0.1,
    );
    db = copy;
    return out;
  }
  function register(id) {
    return act(id, "register", { name: "Player" + id });
  }
  return { act, register, db: () => db };
}
test("registry, artwork, version and isolated hosting", () => {
  for (const path of Object.values(art))
    assert.ok(existsSync("public/" + path));
  for (const id of ["math", "race", "coins"]) assert.ok(catalog[id]?.rules);
  assert.equal(
    world().act("a").version,
    JSON.parse(readFileSync("package.json")).version,
  );
  const conf = readFileSync("../netlify.toml", "utf8");
  assert.match(conf, /publish = "wagerroom\/public"/);
  assert.match(conf, /directory = "wagerroom\/functions"/);
});
test("ten flips include tie in NO, lane outcome uses total time", () => {
  let i = 0;
  assert.equal(coins(() => (i++ < 5 ? 0 : 1)).winner, 1);
  let j = 0;
  assert.equal(race(() => (j++ < 2 ? 0.99 : 0)).winner, 1);
  assert.equal(race(() => 0).winner, 0);
});
test("cash, settled profit, stale operation and payout", () => {
  const { act } = world();
  assert.equal(act("a").player.cash, 100000);
  const ticket = { game: "coins", stake: 1000, pick: 0 };
  const win = act("a", "play", ticket);
  assert.equal(win.player.cash, 101500);
  assert.equal(win.player.profit, 1500);
  assert.throws(() => act("a", "play", { ...ticket, revision: 0 }));
  assert.throws(() => act("a", "play", { ...ticket, stake: -1 }));
  assert.equal(act("a", "play", { ...ticket, pick: 1 }).player.cash, 100500);
  assert.equal(act("a", "daily").player.profit, 500);
  assert.throws(() => act("a", "daily"));
});
test("community answers hidden until expiration, author excluded", () => {
  const { act, register } = world();
  register("a");
  register("b");
  const room = act("a", "contribute", { number: 73 }).rooms[0].id;
  assert.equal(act("b").rooms.length, 0);
  const other = act("b", "contribute", { number: 21 }).rooms[1];
  assert.equal(other.number, undefined);
  const bet = { room, stake: 500, pick: 0 };
  assert.throws(() => act("a", "spectate", bet));
  act("b", "spectate", bet);
  assert.equal(act("b", "state", {}, 900001).player.cash, 101000);
  assert.equal(act("b", "state", {}, 900002).player.cash, 101000);
});
function match() {
  const w = world();
  for (const id of ["a", "b", "c"]) w.register(id);
  const room = w.act("a", "create", {
    name: "Pool · first to 3",
    minutes: 10,
    stake: 1000,
  }).rooms[0].id;
  w.act("b", "join", { room });
  w.act("c", "spectate", { room, pick: 0, stake: 500 });
  return { ...w, room };
}
test("PVP abandonment settles spectators once, both competitors lose", () => {
  const { act, room, db } = match();
  act("a", "report", { room, pick: 1 });
  assert.throws(() => act("b", "spectate", { room, pick: 0, stake: 500 }));
  for (const i of ["a", "b"])
    assert.equal(act(i, "state", {}, 600001).player.cash, 99000);
  assert.equal(db().players.c.cash, 100500);
  tick(db(), start + 800000);
  assert.equal(db().players.c.cash, 100500);
  assert.equal(db().players.a.misses, 1);
});
test("PVP agreement pays both winner and correct spectator", () => {
  const { act, room } = match();
  act("a", "report", { room, pick: 0 });
  act("b", "report", { room, pick: 0 });
  assert.equal(act("a").player.cash, 101000);
  assert.equal(act("c").player.cash, 100500);
  assert.throws(() => act("b", "report", { room, pick: 1 }));
});
test("unmatched private challenge expires, invite access only", () => {
  const { act, register } = world();
  register("a");
  register("b");
  const room = act("a", "create", {
    name: "Best of 5",
    minutes: 20,
    private: true,
    stake: 2500,
  }).rooms[0].id;
  assert.deepEqual(act("b").rooms, []);
  assert.equal(act("b", "state", { invite: room }).rooms.length, 1);
  assert.equal(act("a", "state", {}, 900000).player.cash, 100000);
});
test("quiz hides answers and grades only submitted responses; timeout settles once", () => {
  const { act } = world();
  const data = { stake: 500, pick: 0, game: "math" };
  const q = act("a", "play", data).active;
  assert.equal(q.questions, undefined);
  for (let i = 0; i < 50; i++) act("a", "answer", { round: q.id, answer: 2 });
  assert.equal(act("a", "finish", { round: q.id }).player.cash, 100500);
  act("a", "play", data);
  assert.equal(act("a", "state", {}, 65000).player.cash, 100000);
  assert.equal(act("a", "state", {}, 95000).player.cash, 100000);
});

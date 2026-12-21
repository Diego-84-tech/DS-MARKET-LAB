import test from "node:test";
import assert from "node:assert/strict";
import { empty, handle } from "../engine.mjs";
import { platform } from "../platform/index.mjs";
import { candles } from "../public/platform/charts.mjs";
import { sources } from "../public/platform/sources.mjs";
import { indices } from "../platform/markets.mjs";
import { series } from "../platform/feed.mjs";
function session() {
  const db = empty();
  function send(id, action = "state", req = {}, time = 100000) {
    const copy = structuredClone(db);
    const res = handle(
      copy,
      id,
      { action, revision: db.players[id]?.revision ?? 0, ...req },
      time,
    );
    Object.assign(db, copy);
    return res;
  }
  return { db, send };
}
test("module registry dispatches new actions once and rejects duplicate ids or actions", () => {
  const plug = {
    id: "plug",
    actions: { hello: (ctx) => ctx.n++ },
    read: () => 1,
  };
  const ctx = { req: { action: "hello" }, n: 0 };
  const host = platform([plug]);
  assert.equal(host.dispatch(ctx), true);
  assert.equal(ctx.n, 1);
  assert.deepEqual(host.read({}), { plug: 1 });
  assert.throws(() => platform([plug, plug]));
  assert.throws(() => platform([plug, { ...plug, id: "other" }]));
});
test("candles honor boundaries and include high, low and close", () => {
  assert.deepEqual(
    candles(
      [4, 7, 1, 3, 8].map((value, i) => ({ value, time: 10000 + i * 5000 })),
    ),
    [
      { time: 0, open: 4, high: 7, low: 1, close: 3 },
      { time: 30000, open: 8, high: 8, low: 8, close: 8 },
    ],
  );
});
test("server quotes match chart, pin terms and settle exactly once after downtime", () => {
  const { db, send } = session();
  const quote = send("a", "state", { chart: "velocity" }).platform.markets;
  assert.equal(quote.points.length, 120);
  const price = quote.points.at(-1).value;
  assert.equal(price, quote.items[0].price);
  const order = {
    symbol: "velocity",
    pick: 0,
    stake: 500,
    time: 100000,
    price,
  };
  assert.throws(() => send("a", "openPosition", { ...order, price: 0 }));
  const res = send("a", "openPosition", order);
  assert.equal(res.holds[0].stake, 500);
  assert.equal(res.player.cash, 99500);
  assert.ok(!JSON.stringify(res).includes(db.marketKey));
  assert.throws(() => send("a", "openPosition", order));
  assert.equal(
    send("b", "state", { chart: "velocity" }).platform.markets.points.at(-1)
      .value,
    price,
  );
  const close = series(db.marketKey, indices[0], 160000)[0].value;
  for (const time of [900000, 990000]) {
    const result = send("a", "state", {}, time);
    assert.equal(result.holds.length, 0);
    assert.equal(result.platform.markets.history.length, 1);
    assert.equal(result.platform.markets.history[0].close, close);
    assert.equal(result.player.cash, 100000 + Math.sign(close - price) * 500);
  }
});
function match(tracker) {
  const { db, send } = session();
  for (const id of ["Ann", "Ben", "Cal"]) send(id, "register", { name: id });
  const room = send("Ann", "create", {
    tracker,
    title: "Saturday event",
    stake: 500,
    minutes: 10,
  }).rooms[0].id;
  send("Ben", "join", { room });
  return { db, send, room };
}
test("series requires agreement every round, hides pending reports and locks spectator entry", () => {
  const { send, room } = match("series");
  const track = (id, values, sequence = 1) =>
    send(id, "track", { room, values, sequence });
  assert.throws(() => send("Ann", "report", { room, pick: 0 }));
  track("Ann", 0);
  assert.throws(() => send("Cal", "spectate", { room, pick: 0, stake: 500 }));
  assert.equal(send("Ben").rooms[0].tracker.proposals, undefined);
  assert.equal(track("Ben", 1).rooms[0].tracker.conflict, true);
  track("Ben", 0);
  assert.throws(() => track("Ann", 0));
  for (const round of [2, 3]) {
    track("Ann", 0, round);
    track("Ben", 0, round);
  }
  assert.equal(send("Ann").player.cash, 100500);
  assert.equal(send("Ben").player.cash, 99500);
});
test("time, points and ties apply the right direction to players and spectators", () => {
  for (const [type, values, profit] of [
    ["time", [4.123, 5], 500],
    ["points", [4, 5], -500],
    ["points", [5, 5], 0],
  ]) {
    const { send, room } = match(type);
    send("Cal", "spectate", { room, pick: 0, stake: 500 });
    for (const name of ["Ann", "Ben"])
      send(name, "track", { room, values, sequence: 1 });
    assert.equal(send("Ann").player.profit, profit);
    assert.equal(send("Cal").player.profit, profit);
    assert.equal(send("Ben").player.profit, -profit || 0);
  }
});
test("poll voters and predictors are separate, turnout and ties refund, majority pays", () => {
  for (const votes of [[0], [0, 0, 1, 1], [0, 0, 1]]) {
    const { send } = session();
    const topic = send("a").platform.polls[0][0];
    const { id: room, end } = send("a", "createPoll", { topic }).rooms[0];
    const bet = { room, pick: 0, stake: 500 };
    for (let i = 0; i <= votes.length; i++) {
      const id = "Guest" + i;
      send(id, "register", { name: id });
      send(id, "contribute", { number: 1 });
      if (i === votes.length) {
        send(id, "spectate", bet);
        assert.throws(() => send(id, "vote", bet));
        assert.equal(
          send(id).rooms.find((r) => r.id === room).ballots,
          undefined,
        );
        assert.equal(
          send(id, "state", {}, end).player.profit,
          votes.length === 3 ? 500 : 0,
        );
      } else {
        send(id, "vote", { room, pick: votes[i] });
        assert.throws(() => send(id, "spectate", bet));
        assert.throws(() => send(id, "vote", bet));
      }
    }
  }
});
test("private previews reduce NOVA backups and validate Apex traces", () => {
  const [nova, apex] = sources;
  assert.ok(
    !JSON.stringify(
      nova.read({
        totalCodesCracked: 4,
        bestStreak: 1,
        timedWins: 3,
        secret: "private",
      }),
    ).includes("private"),
  );
  assert.throws(() => nova.read({}));
  const run = {
    car: "r1",
    strip: "s2",
    distance: "quarter",
    et: 10,
    reaction: 0.25,
    samples: [
      [0, 0],
      [5, 102],
      [10.25, 402.336],
    ],
  };
  assert.equal(apex.read(run).total, 10.25);
  assert.throws(() => apex.read({ ...run, et: 6 }));
  assert.throws(() => apex.read({ ...run, car: "<script>" }));
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { empty, handle, tick } from "../engine.mjs";
import { tiers } from "../platform/limits.mjs";
import { opponentArt } from "../public/platform/opponents.mjs";
function setup() {
  const db = empty();
  let now = 50000;
  const act = (id, action = "state", data = {}) => {
    const copy = structuredClone(db);
    const res = handle(
      copy,
      id,
      { action, revision: db.players[id]?.revision, ...data },
      now,
    );
    Object.assign(db, copy);
    return res;
  };
  for (const id of ["Ada", "Bob", "Cal"]) {
    act(id);
    act(id, "register", { name: id });
  }
  const begin = (id, mode, stake = 0, data = {}) =>
    act(id, "duelStart", { mode, stake, tier: 0, index: 0, ...data }).platform
      .duels.match;
  const tap = (id, ms) => {
    const m = db.duels.find((x) => x.id === db.players[id].duel);
    now = Math.max(now, m.cue);
    const { token } = act(id, "state", { signal: m.id });
    now += ms;
    return act(id, "duelTap", { id: m.id, token, ms });
  };
  function train() {
    for (let i = 0; i < 10; i++) {
      begin("Ada", "practice");
      tap("Ada", 300 + i);
    }
  }
  const enable = (more = {}) =>
    act("Ada", "ghostSettings", {
      mode: "Competitive",
      consent: true,
      limit: 2000,
      loss: 1000,
      target: 2000,
      matches: 5,
      ...more,
    });
  return {
    act,
    db,
    tap,
    begin,
    train,
    enable,
    advance: (n) => {
      now += n;
      tick(db, now);
    },
  };
}
test("public and club wagers use identical table limits, hidden outcome and single settlement", () => {
  const { act, db, tap, begin } = setup();
  assert.throws(() => begin("Ada", "npc", 2500));
  assert.throws(() => begin("Ada", "npc", 10000, { tier: 1 }));
  for (const tier of tiers) {
    const p = db.players.Ada;
    p.cash = 1e11;
    if (tier.id) p.membership = { id: tier.id, until: 1e10 };
    for (const n of tier.stakes) {
      const cash = db.players.Ada.cash;
      const m = begin("Ada", "npc", n, { tier: tier.id });
      assert.equal(m.time, undefined);
      assert.throws(() => act("Ada", "duelTap", { id: m.id, ms: 200 }));
      assert.equal(tap("Ada", 232).player.cash, cash + n);
      assert.throws(() => act("Ada", "duelTap", { id: m.id, ms: -1 }));
    }
  }
});
test("competitive reserves, losses, withdrawals, no auto-refill, no direct staking", () => {
  const { db, act, train, begin, tap, enable } = setup();
  train();
  assert.throws(() => enable({ consent: false }));
  enable();
  const funded = act("Ada", "ghostMove", { amount: 20000 });
  assert.equal(funded.platform.profiles.own.wagered, 0);
  assert.throws(() =>
    begin("Bob", "direct", 1000, { code: db.players.Ada.publicId }),
  );
  const m = begin("Bob", "random", 1000);
  assert.equal(m.opponent.name, "Ada");
  assert.equal(db.players.Ada.ghost.balance, 19000);
  assert.throws(() => act("Ada", "ghostMove", { amount: -20000 }));
  assert.throws(() => begin("Cal", "random", 100));
  assert.equal(tap("Bob", 232).player.cash, 101000);
  assert.equal(db.players.Ada.cash, 80000);
  assert.equal(db.players.Ada.ghost.balance, 19000);
  assert.throws(() => begin("Cal", "random", 100));
  assert.equal(act("Ada", "ghostMove", { amount: -19000 }).player.cash, 99000);
  assert.equal(act("Ada").platform.duels.ghost.unread, 1);
  assert.equal(act("Ada", "ghostSeen").platform.duels.ghost.unread, 0);
});
test("offline wins stay in reserve, stop at target, no repeated paid pair", () => {
  const { db, act, train, begin, tap, enable, advance } = setup();
  train();
  enable({ loss: 2000 });
  act("Ada", "ghostMove", { amount: 2000 });
  begin("Bob", "random", 2000);
  tap("Bob", 420);
  assert.equal(db.players.Ada.ghost.balance, 4000);
  assert.equal(db.players.Ada.cash, 98000);
  assert.throws(() => begin("Cal", "random", 500));
  enable({ target: 5000 });
  assert.throws(() => begin("Bob", "random", 500));
  advance(86400000);
  begin("Bob", "random", 500);
  advance(20000);
  assert.equal(db.players.Ada.ghost.balance, 4500);
});
test("passive, personal, direct and leaderboard replays, disabling and reward cap", () => {
  const { db, act, train, begin, tap, enable } = setup();
  train();
  const code = db.players.Ada.publicId;
  begin("Ada", "self");
  tap("Ada", 270);
  begin("Bob", "record", 0, { code });
  assert.equal(tap("Bob", 270).platform.duels.result.status, "Tie");
  begin("Bob", "direct", 0, { code });
  tap("Bob", 250);
  assert.equal(act("Ada").platform.duels.ghost.balance, 0);
  assert.throws(() => begin("Bob", "random", 100));
  for (let i = 0; i < 10; i++) {
    const name = "User" + i;
    act(name);
    act(name, "register", { name });
    begin(name, "random");
    tap(name, 240 + i);
  }
  assert.equal(db.players.Ada.ghost.balance, 1000);
  assert.throws(() => begin("Bob", "random"));
  enable({ mode: "Disabled" });
  assert.throws(() => begin("Bob", "direct", 0, { code }));
});
test("live queue refunds, same-stake pairing, early taps and timeouts", () => {
  const { act, begin, tap, advance, db } = setup();
  const cancel = begin("Ada", "live", 500);
  assert.equal(
    act("Ada", "duelTap", { cancel: true, id: cancel.id }).player.cash,
    100000,
  );
  const m = begin("Ada", "live", 500);
  assert.equal(begin("Bob", "live", 100).queued, true);
  assert.equal(begin("Cal", "live", 500).id, m.id);
  act("Ada", "duelTap", { ms: -1, id: m.id });
  assert.throws(() => act("Ada", "duelTap", { ms: -1, id: m.id }));
  assert.equal(tap("Cal", 300).player.cash, 100500);
  assert.equal(db.players.Ada.cash, 99500);
  advance(31000);
  assert.equal(db.players.Bob.cash, 100000);
  begin("Bob", "npc", 1000);
  advance(20000);
  assert.equal(db.players.Bob.cash, 99000);
  assert.equal(db.duels.length, 0);
});
test("photo adapter accepts only local keys", () => {
  assert.match(opponentArt({ photoKey: "rival-10" }), /rival-10.webp/);
  assert.doesNotMatch(opponentArt({ photoKey: "../private" }), /<img/);
});
test("unusually repetitive fast inputs suspend wagering, practice restores eligibility", () => {
  const { act, begin, tap } = setup();
  for (let i = 0; i < 5; i++) {
    begin("Ada", "practice");
    tap("Ada", 110);
  }
  assert.equal(act("Ada").platform.duels.flagged, true);
  assert.throws(() => begin("Ada", "npc", 100));
  begin("Ada", "practice");
  tap("Ada", 315);
  assert.equal(act("Ada").platform.duels.flagged, false);
});

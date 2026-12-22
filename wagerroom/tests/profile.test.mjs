import test from "node:test";
import assert from "node:assert/strict";
import { empty, handle } from "../engine.mjs";
import { basic, parts } from "../public/platform/parts.mjs";
import { portrait } from "../public/platform/portrait.mjs";
function setup() {
  let db = empty();
  return (id, action = "state", data = {}, time = 0) => {
    const copy = structuredClone(db);
    const result = handle(
      copy,
      id,
      { revision: db.players[id]?.revision ?? 0, action, ...data },
      100000 + time,
      () => 0.1,
    );
    db = copy;
    return result;
  };
}
test("Public ID survives renaming. Profile changes cannot overwrite balances or results", () => {
  const send = setup();
  const original = send("secretcookie").platform.profiles.own;
  assert.ok(original.code.startsWith("WR-"));
  assert.equal(
    send("b", "state", { lookup: original.code }).platform.profiles.found,
    null,
  );
  send("secretcookie", "register", { name: "TestOne" });
  send("secretcookie", "play", { game: "coins", stake: 1000, pick: 0 });
  send("secretcookie", "play", { game: "coins", stake: 1000, pick: 1 });
  send("secretcookie", "editProfile", {
    name: "TestTwo",
    display: "Tester",
    bio: "A runner",
    phone: "555-8888",
    publicId: "fake",
    groups: {},
    cash: 0,
    profit: 99,
    history: [],
  });
  const p = send("b", "state", { lookup: original.code }).platform.profiles
    .found;
  assert.equal(p.name, "TestTwo");
  assert.equal(p.code, original.code);
  assert.equal(p.wagered, 2000);
  assert.equal(p.profit, 500);
  assert.equal(p.gains, 1500);
  assert.equal(p.losses, 1000);
  assert.equal(p.cash, 100500);
  assert.deepEqual(p.groups["10 Coin Flip"], {
    wins: 1,
    losses: 1,
    draws: 0,
    forfeits: 0,
  });
  assert.doesNotMatch(
    JSON.stringify(p),
    /secretcookie|555-8888|More heads|history|revision/,
  );
  assert.throws(() => send("b", "editProfile", { name: "testtwo" }));
  assert.throws(() =>
    send("b", "editProfile", { name: "Other", bio: "<script>" }),
  );
});
test("Free kit renders all options. Upgrades require server prices, are reusable and never change betting profit", () => {
  const send = setup();
  for (const [k, list] of Object.entries(parts)) {
    for (const i of list.keys())
      assert.doesNotMatch(portrait({ ...basic, [k]: i }), /undefined|NaN/);
  }
  const start = send("a", "saveAvatar", { face: basic, cost: 0 });
  assert.equal(start.player.cash, 100000);
  const face = { ...basic, Hair: 4, Beard: 3 };
  for (const cost of [0, -1, 2500])
    assert.throws(() => send("a", "saveAvatar", { face, cost }));
  assert.throws(() =>
    send("a", "saveAvatar", { face: { ...face, Nose: 99 }, cost: 4000 }),
  );
  const updated = send("a", "saveAvatar", { face, cost: 4000 });
  assert.equal(updated.player.cash, 96000);
  assert.throws(() =>
    send("a", "saveAvatar", {
      face,
      cost: 4000,
      revision: start.player.revision,
    }),
  );
  send("a", "saveAvatar", { face: basic, cost: 0 });
  const again = send("a", "saveAvatar", { face, cost: 0 }).platform.profiles;
  assert.equal(again.own.cash, 96000);
  assert.equal(again.own.wagered, 0);
  assert.equal(again.own.profit, 0);
  assert.equal(again.own.spent, 4000);
  assert.deepEqual(again.own.face, face);
});
test("on-time reports, conflicts, missing reports and unfilled invites have different outcomes", () => {
  for (const mode of ["unfilled", "silent", "conflict", "agree"]) {
    const send = setup();
    send("a", "register", { name: "RacerA" });
    send("b", "register", { name: "RacerB" });
    const room = send("a", "create", {
      tracker: "series",
      title: "Private event",
      stake: 1000,
      private: true,
      minutes: 10,
    }).rooms[0].id;
    if (mode !== "unfilled") {
      send("b", "join", { room });
      send("a", "track", { room, sequence: 1, values: 0 });
      if (mode === "conflict")
        send("b", "track", { room, sequence: 1, values: 1 });
      if (mode === "agree") {
        send("b", "track", { room, sequence: 1, values: 0 });
        for (const sequence of [2, 3])
          for (const id of ["a", "b"])
            send(id, "track", { room, sequence, values: 0 });
      }
    }
    const look = (name) =>
      send("viewer", "state", { lookup: name }, 910000).platform.profiles.found;
    const a = look("RacerA"),
      b = look("RacerB");
    assert.doesNotMatch(
      JSON.stringify(a),
      /Private event|RacerB|proposals|ballots/,
    );
    assert.equal(a.follow.waiting, Number(mode === "silent"));
    assert.equal(b.follow.missed, Number(mode === "silent"));
    assert.equal(a.follow.conflict, Number(mode === "conflict"));
    assert.equal(a.follow.completed, Number(mode === "agree"));
    assert.equal(a.groups.PVP?.wins ?? 0, Number(mode === "agree"));
    assert.equal(a.wagered, mode === "unfilled" ? 0 : 1000);
  }
});

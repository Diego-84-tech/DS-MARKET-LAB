import { test } from "node:test";
import assert from "node:assert/strict";
import { games } from "../engines/registry.mjs";
import { handle, empty } from "../engine.mjs";
import { economy } from "../settings.mjs";
test("replace race simulator without editing the ledger or UI", () => {
  const real = games.race.run;
  try {
    games.race.run = () => ({ winner: 1, detail: "alternate" });
    const state = empty();
    const out = handle(state, "demo", {
      action: "play",
      revision: 0,
      game: "race",
      pick: 1,
      stake: economy.stakes[0],
    });
    assert.equal(out.result.detail, "alternate");
    assert.equal(out.player.cash, economy.start + economy.stakes[0]);
    assert.equal(out.player.history.length, 3);
  } finally {
    games.race.run = real;
  }
});

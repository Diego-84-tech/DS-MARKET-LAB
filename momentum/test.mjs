import test from "node:test";
import assert from "node:assert/strict";
import { simulate } from "./engine.mjs";
test("replay, independent fills, settlement and reset", () => {
  const r = simulate(58, 0);
  assert.deepEqual(r, simulate(58, 0));
  assert.equal(r.markets.length, 200);
  let cash = Array(10).fill(10000),
    sold = 0;
  for (const m of r.markets) {
    const pos = cash.map(() => 0);
    for (const { player: i, up, cents, qty, sold: closed } of m.trades) {
      assert.equal(closed, Math.max(0, up ? -pos[i] : pos[i]));
      const price = up ? cents : 100 - cents;
      cash[i] += closed * (100 - price) - (qty - closed) * price;
      sold += closed;
      pos[i] += up ? qty : -qty;
      assert.ok(cash.every((v) => v >= 0));
    }
    assert.deepEqual(pos, m.pos);
    cash = cash.map(
      (v, i) =>
        v +
        Math.abs(pos[i]) *
          (m.outcome === 0 ? 50 : Math.sign(pos[i]) === m.outcome ? 100 : 0),
    );
    assert.deepEqual(cash, m.cash);
  }
  assert.ok(sold > 0);
  const next = simulate(901, 1800000, r.next, 2);
  assert.deepEqual(next.players, r.next);
  assert.ok(
    next.markets[0].cash.every(
      (v, i) => v - next.markets[0].change[i] === 10000,
    ),
  );
});
test("trading alone yields identical results", () => {
  const full = simulate(721, 0),
    solo = simulate(721, 0, [full.players[0]]);
  assert.deepEqual(
    solo.markets.map((m) => m.cash[0]),
    full.markets.map((m) => m.cash[0]),
  );
  assert.deepEqual(solo.next[0], full.next[0]);
});

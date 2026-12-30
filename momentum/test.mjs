import test from "node:test";
import assert from "node:assert/strict";
import { simulate } from "./engine.mjs";
test("replay, matching, settlement and reset", () => {
  const r = simulate(58, 0);
  assert.deepEqual(r, simulate(58, 0));
  assert.equal(r.markets.length, 200);
  let cash = Array(10).fill(10000),
    sold = 0;
  for (const m of r.markets) {
    const pos = cash.map(() => 0);
    for (const {
      above: a,
      below: b,
      qty: q,
      cents: p,
      sellAbove,
      sellBelow,
    } of m.trades) {
      assert.notEqual(a, b);
      cash[a] += sellBelow * 100 - q * p;
      cash[b] += sellAbove * 100 - q * (100 - p);
      sold += sellBelow + sellAbove;
      pos[a] += q;
      pos[b] -= q;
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

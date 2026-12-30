import test from "node:test";
import assert from "node:assert/strict";
import { simulate } from "./legacy.mjs";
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
test("archived v0.3 trading alone yields identical results", () => {
  const full = simulate(721, 0),
    solo = simulate(721, 0, [full.players[0]]);
  assert.deepEqual(
    solo.markets.map((m) => m.cash[0]),
    full.markets.map((m) => m.cash[0]),
  );
  assert.deepEqual(solo.next[0], full.next[0]);
});
import {
  advance,
  reset,
  control,
  initial,
  snapshot,
  duration,
} from "./session.mjs";
test("stop freezes trades and resets across devices, resume continues, then restart", async () => {
  const s = initial(0, 51),
    reports = [];
  const save = (r) => reports.push(r);
  const at = duration - 150;
  control(s, "stop", at);
  await advance(s, duration * 5, save);
  assert.deepEqual(snapshot(s, at), snapshot(structuredClone(s), duration * 5));
  control(s, "start", duration * 5);
  await advance(s, duration * 5 + 150, save);
  assert.equal(reports.length, 1);
  assert.deepEqual(s.players, reports[0].next);
  assert.ok(
    snapshot(s, duration * 5 + 150).players.every((p) => p.cash === 10000),
  );
  await advance(s, 21 * duration, save);
  assert.equal(reports.length, 16);
  assert.ok(s.since !== null);
  assert.equal(s.number, 17);
  await reset(s, 21 * duration, save);
  assert.equal(s.number, 18);
  assert.deepEqual(s.players, reports.at(-1).next);
  assert.ok(
    snapshot(s, 21 * duration).players.every((p) => p.balance === 10000),
  );
});
test("switch rates without revaluing or resetting trades, including stopped time", async () => {
  const s = initial(0, 5);
  let now = 215000,
    expected = now;
  for (const speed of [2, 5, 10, 1]) {
    const before = snapshot(s, now);
    control(s, "speed:" + speed, now);
    assert.deepEqual(snapshot(s, now).players, before.players);
    now += 11111;
    expected += 11111 * speed;
    assert.equal(snapshot(s, now).simulated, expected);
  }
  control(s, "stop", now);
  control(s, "speed:5", now + 1000);
  assert.equal(snapshot(s, now + 3000).simulated, expected);
  control(s, "start", now + 4000);
  assert.equal(snapshot(s, now + 5000).simulated, expected + 5000);
});
import { simulate as adaptive, fill, roster } from "./engine.mjs";
import { roster as prior } from "./legacy.mjs";
test("15 simulated minutes settle, reset, learn and retain each selected speed", async () => {
  for (const speed of [1, 2, 5, 10]) {
    const s = initial(0, 51);
    control(s, "speed:" + speed, 0);
    const reports = [];
    await advance(s, duration / speed - 1, (r) => reports.push(r));
    assert.equal(s.number, 1);
    await advance(s, duration / speed, (r) => reports.push(r));
    assert.equal(reports.length, 1);
    assert.equal(reports[0].markets.length, 1);
    assert.equal(s.speed, speed);
    assert.equal(snapshot(s, duration / speed).simulated, 0);
    assert.deepEqual(reports[0].next, s.players);
    assert.ok(s.players.every((p) => p.learner.runs === 1));
    assert.ok(
      snapshot(s, duration / speed).players.every((p) => p.cash === 10000),
    );
  }
});
test("legacy trades settle before new clock and roster start", async () => {
  const s = {
    number: 10,
    players: prior(),
    seed: 42,
    start: 0,
    elapsed: 0,
    since: 0,
  };
  const before = snapshot(s, 128501);
  await advance(s, 128501, () => {});
  assert.deepEqual(snapshot(s, 128501), before);
  let old;
  await advance(s, 135000, (r) => (old = r));
  assert.equal(old.markets.length, 15);
  assert.equal(s.number, 11);
  assert.deepEqual(s.players, roster());
  assert.equal(snapshot(s, 135000).speed, 1);
});
test("all in, partial sale, full exit and no self-funded round trip gain", () => {
  for (const logit of [-4, -1, 0, 1, 4]) {
    const b = { above: 0, below: 0, cash: 10000 };
    const buy = fill(b, 1, 1, logit);
    assert.ok(buy.qty > 6);
    assert.equal(b.cash, 0);
    const held = b.above;
    const part = fill(b, 3, 0.5, logit + b.above / 100000);
    assert.ok(part.value > 0 && b.above < held && b.above > 0);
    fill(b, 3, 1, logit + b.above / 100000);
    assert.equal(b.above, 0);
    assert.ok(b.cash <= 10000);
    assert.equal(fill({ cash: 0, above: 0, below: 0 }, 1, 1, 0), undefined);
  }
});
test("anonymous prices respond to trades, equal initial opportunity, historical replay stable", () => {
  const players = roster();
  assert.ok(players.every((p) => !p.style && !p.risk));
  const full = adaptive(42, 0),
    one = adaptive(42, 0, [players[0]]);
  assert.deepEqual(full.line, one.line);
  assert.notDeepEqual(full.quotes, one.quotes);
  assert.deepEqual(full, adaptive(42, 0));
  assert.ok(full.next.some((p) => p.learner.weights.some((w) => w !== 0)));
  const a = snapshot(initial(0, 42), 345000);
  assert.ok(a.recent.length && a.recent.every((t) => !("player" in t)));
});

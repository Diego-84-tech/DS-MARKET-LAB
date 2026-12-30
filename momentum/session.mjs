import { simulate, roster } from "./engine.mjs";
import { simulate as legacy } from "./legacy.mjs";
import { randomInt } from "node:crypto";
export const duration = 900000,
  speeds = [1, 2, 5, 10],
  speedActions = speeds.map((n) => "speed:" + n);
export function initial(start, seed) {
  return {
    start,
    seed,
    players: roster(),
    number: 1,
    speed: 1,
    elapsed: 0,
    since: start,
  };
}
export function progress(s, now) {
  return (
    s.elapsed +
    (s.since === null ? 0 : Math.max(0, now - s.since)) * (s.speed ?? 1)
  );
}
const oldRoom = (s) => !s.players[0].learner;
function run(s, frames) {
  return (oldRoom(s) ? legacy : simulate)(
    s.seed,
    s.start,
    s.players,
    s.number,
    frames,
  );
}
function rollover(s, finished, a) {
  s.players = oldRoom(s) ? roster() : a.next;
  s.number++;
  s.start = finished;
  s.since = finished;
  s.elapsed = 0;
  s.seed = randomInt(2 ** 32);
  s.speed ??= 1;
  delete s.boundary;
}
export async function advance(s, now, save) {
  // Let the live v0.3 market settle at its original clock before switching.
  if (oldRoom(s) && !s.boundary)
    s.boundary = Math.min(
      1800000,
      (Math.floor(progress(s, now) / 9000) + 1) * 9000,
    );
  while (s.since !== null && progress(s, now) >= (s.boundary ?? duration)) {
    const target = s.boundary ?? duration,
      frames = target / (oldRoom(s) ? 50 : 5000);
    const a = run(s, frames);
    const finished = s.since + (target - s.elapsed) / (s.speed ?? 1);
    await save({
      ...a,
      number: s.number,
      seed: s.seed,
      start: s.start,
      version: oldRoom(s) ? "0.3.0" : "0.4.0",
      finished,
      frames,
      speed: s.speed ?? 100,
    });
    rollover(s, finished, a);
  }
}
export function control(s, action, now) {
  if (speedActions.includes(action) && !oldRoom(s)) {
    s.elapsed = progress(s, now);
    if (s.since !== null) s.since = now;
    s.speed = Number(action.slice(6));
  }
  if (action === "stop" && s.since !== null) {
    s.elapsed = progress(s, now);
    s.since = null;
  }
  if (action === "start" && s.since === null) s.since = now;
}
export function snapshot(s, now, detail = false) {
  const elapsed = progress(s, now),
    old = oldRoom(s),
    simulated = old ? elapsed * 100 : elapsed;
  const a = run(s, Math.floor(simulated / 5000));
  const recent = old
    ? [...(a.markets.at(-1)?.trades || []), ...a.trades]
    : a.trades;
  return {
    number: s.number,
    elapsed,
    simulated,
    speed: s.speed ?? 100,
    legacy: old,
    running: s.since !== null,
    ...(detail && s.since === null
      ? { settled: a.markets, openTrades: a.trades }
      : {}),
    cents: a.cents,
    line: a.line,
    quotes: a.quotes,
    market: a.markets.length + 1,
    players: a.players.map((p, i) => ({
      name: p.name,
      balance: a.equity[i],
      cash: a.cash[i],
      above: old ? Math.max(0, a.pos[i]) : a.books[i].above / 100,
      below: old ? Math.max(0, -a.pos[i]) : a.books[i].below / 100,
      runs: p.learner?.runs ?? p.memory.reduce((n, h) => n + h.n, 0),
    })),
    trades: a.markets.reduce((n, m) => n + m.trades.length, a.trades.length),
    recent: recent
      .slice(-5)
      .reverse()
      .map((t) => ({
        up: t.up,
        sell: t.sell ?? !!t.sold,
        qty: t.qty,
        price: t.price ?? (t.up ? t.cents : 100 - t.cents),
      })),
  };
}
export async function reset(s, now, save) {
  const frames = Math.floor(progress(s, now) / (oldRoom(s) ? 50 : 5000));
  const a = run(s, frames);
  await save({
    ...a,
    number: s.number,
    seed: s.seed,
    start: s.start,
    version: oldRoom(s) ? "0.3.0" : "0.4.0",
    finished: now,
    frames,
    speed: s.speed ?? 100,
    reason: "Manual reset at liquidation value",
  });
  rollover(s, now, a);
}

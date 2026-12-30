import { simulate, roster } from "./engine.mjs";
import { randomInt } from "node:crypto";
export const duration = 1800000;
export function initial(start, seed) {
  return {
    start,
    seed,
    players: roster(),
    number: 1,
    elapsed: 0,
    since: start,
  };
}
export function progress(s, now) {
  return s.elapsed + (s.since === null ? 0 : Math.max(0, now - s.since));
}
export async function advance(s, now, save) {
  while (s.since !== null && progress(s, now) >= duration) {
    const report = simulate(s.seed, s.start, s.players, s.number);
    const finished = s.since + duration - s.elapsed;
    await save({ ...report, finished });
    s.players = report.next;
    s.number++;
    s.since = finished;
    s.start = finished;
    s.elapsed = 0;
    s.seed = randomInt(2 ** 32);
  }
}
export function control(s, action, now) {
  if (action === "stop" && s.since !== null) {
    s.elapsed = progress(s, now);
    s.since = null;
  }
  if (action === "start" && s.since === null) {
    s.since = now;
  }
}
export function snapshot(s, now, detail = false) {
  const elapsed = progress(s, now);
  const result = { number: s.number, elapsed, running: s.since !== null };

  const a = simulate(
    s.seed,
    s.start,
    s.players,
    s.number,
    Math.floor(elapsed / 50),
  );
  return {
    ...result,
    ...(detail && !result.running
      ? { settled: a.markets, openTrades: a.trades }
      : {}),
    cents: a.cents,
    line: a.line,
    market: a.markets.length + 1,
    players: a.players.map((p, i) => ({
      name: p.name,
      style: a.styles[p.style],
      balance: a.equity[i],
      memory: p.memory,
      cash: a.cash[i],
      position: a.pos[i],
    })),
    trades: a.markets.reduce((n, m) => n + m.trades.length, a.trades.length),
    recent: [...(a.markets.at(-1)?.trades || []), ...a.trades]
      .slice(-5)
      .reverse(),
  };
}

export async function reset(s, now, save) {
  const frames = Math.floor(progress(s, now) / 50);
  const a = simulate(s.seed, s.start, s.players, s.number, frames);
  await save({
    ...a,
    version: "0.3.0",
    number: s.number,
    seed: s.seed,
    start: s.start,
    finished: now,
    frames,
    reason: "Manual reset at market value",
  });
  s.players = a.next;
  s.number++;
  s.start = now;
  s.since = now;
  s.elapsed = 0;
  s.seed = randomInt(2 ** 32);
}

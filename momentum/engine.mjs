import { series, step } from "../wagerroom/platform/feed.mjs";
const index = { id: "momentum", center: 48000, range: 22 };
export const styles = ["Trend", "Reversal", "Anchor", "Breakout", "Fade"];
export function roster() {
  return "Ada Bruno Cleo Dex Eve Felix Gia Hugo Iris Juno"
    .split(" ")
    .map((name, i) => ({
      id: "P" + (i + 1),
      name,
      style: i % 5,
      risk: 3 + (i % 4),
      memory: styles.map(() => ({ n: 0, total: 0 })),
    }));
}
export function simulate(
  seed,
  start,
  agents = roster(),
  number = 1,
  frames = 36000,
) {
  function stream(s) {
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  }
  const streams = agents.map((p) =>
    stream(seed ^ Math.imul(Number(p.id.slice(1)), 2654435761)),
  );
  const players = structuredClone(agents),
    cash = players.map(() => 10000),
    markets = [];
  const prices = series(
    String(seed),
    index,
    start + frames * step,
    frames + 1,
  ).map((p) => p.value);
  for (let m = 0; m * 180 <= frames && m < 200; m++) {
    const line = prices.slice(m * 180, m * 180 + 181),
      open = line[0],
      trades = [],
      pos = cash.map(() => 0),
      before = cash.slice();
    for (let t = 1; t < 180 && t < line.length; t++) {
      const x = line[t],
        trend = x - line[Math.max(0, t - 8)],
        gap = x - open;
      const cents = Math.round(
        50 + 49 * Math.tanh(gap / (18 * Math.sqrt(181 - t))),
      );
      players.forEach(({ style, risk }, i) => {
        const rand = streams[i];
        if (rand() > 0.018) return;
        const bias = [trend, -trend, 48000 - x, gap, -gap][style];
        const up = bias + 24 * (rand() - 0.5) > 0;
        const price = up ? cents : 100 - cents;
        const sold = Math.max(0, up ? -pos[i] : pos[i]);
        const qty =
          sold +
          Math.min(Math.floor(cash[i] / price), 1 + Math.floor(risk * rand()));
        if (!qty) return;
        cash[i] += 100 * sold - price * qty;
        pos[i] += up ? qty : -qty;
        trades.push({ tick: t, player: i, up, cents, qty, sold });
      });
    }
    if (line.length < 181) {
      const cents = quote(line);
      const equity = cash.map(
        (c, i) => c + Math.abs(pos[i]) * (pos[i] > 0 ? cents : 100 - cents),
      );
      return {
        players,
        styles,
        markets,
        line,
        trades,
        cash,
        pos,
        before,
        equity,
        cents,
        next: frames
          ? learn(players, equity, streams)
          : structuredClone(players),
      };
    }
    const outcome = Math.sign(line[180] - open);
    cash.forEach(
      (v, i) =>
        (cash[i] +=
          outcome === 0
            ? 50 * Math.abs(pos[i])
            : 100 * Math.max(0, pos[i] * outcome)),
    );
    if (cash.some((v) => v < 0)) throw Error("ledger mismatch");
    markets.push({
      line,
      trades,
      outcome,
      pos,
      cash: cash.slice(),
      change: cash.map((v, i) => v - before[i]),
    });
  }
  const next = learn(players, cash, streams);
  return {
    version: "0.3.0",
    label: "Fictional simulation · rule-based agents",
    number,
    seed,
    start,
    players,
    styles,
    markets,
    next,
  };
}

function learn(players, cash, streams) {
  const next = structuredClone(players);
  next.forEach((p, i) => {
    const rand = streams[i];
    const result = p.memory[p.style];
    result.n++;
    result.total += cash[i] - 10000;
    const score = (h) => (h.n ? h.total / h.n : 0);
    if (cash[i] < 10000 || rand() < 0.2) {
      const unused = p.memory.flatMap((h, j) => (h.n ? [] : [j]));
      p.style = unused.length
        ? unused[Math.floor(rand() * unused.length)]
        : rand() < 0.2
          ? Math.floor(rand() * 5)
          : p.memory.map(score).indexOf(Math.max(...p.memory.map(score)));
    }
  });
  return next;
}
export function quote(line) {
  return Math.round(
    50 +
      49 *
        Math.tanh(
          (line.at(-1) - line[0]) / (18 * Math.sqrt(182 - line.length)),
        ),
  );
}

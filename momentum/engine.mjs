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
export function simulate(seed, start, agents = roster(), number = 1) {
  let s = seed >>> 0;
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const players = structuredClone(agents),
    cash = players.map(() => 10000),
    markets = [];
  const prices = series(
    String(seed),
    index,
    start + 200 * 180 * step,
    36001,
  ).map((p) => p.value);
  for (let m = 0; m < 200; m++) {
    const line = prices.slice(m * 180, m * 180 + 181),
      open = line[0],
      trades = [],
      pos = cash.map(() => 0),
      before = cash.slice();
    for (let t = 1; t < 180; t++) {
      const x = line[t],
        trend = x - line[Math.max(0, t - 8)],
        gap = x - open;
      const bids = [],
        asks = [];
      players.forEach(({ style, risk }, i) => {
        if (rand() > 0.11) return;
        const bias = [trend, -trend, 48000 - x, gap, -gap][style];
        const quote = Math.max(
          1,
          Math.min(
            99,
            Math.round(
              50 +
                43 * Math.tanh(gap / (18 * Math.sqrt(181 - t))) +
                13 * Math.tanh(bias / 40) +
                12 * (rand() - 0.5),
            ),
          ),
        );
        const buy =
          pos[i] === 0
            ? rand() < quote / 100
            : pos[i] < 0
              ? rand() < 0.68
              : rand() < 0.32;
        const price = buy ? quote : 100 - quote;
        const qty = Math.min(
          Math.floor(cash[i] / price) + Math.max(0, buy ? -pos[i] : pos[i]),
          Math.ceil(risk * rand() * 3),
        );
        if (qty) (buy ? bids : asks).push({ i, quote, qty });
      });
      bids.sort((a, b) => b.quote - a.quote);
      asks.sort((a, b) => a.quote - b.quote);
      while (bids.length && asks.length && bids[0].quote >= asks[0].quote) {
        const a = bids[0],
          b = asks[0],
          i = a.i,
          j = b.i,
          p = Math.floor((a.quote + b.quote) / 2),
          q = Math.min(a.qty, b.qty);
        const sellBelow = Math.min(q, Math.max(0, -pos[i])),
          sellAbove = Math.min(q, Math.max(0, pos[j]));
        cash[i] += 100 * sellBelow - p * q;
        cash[j] += 100 * sellAbove - (100 - p) * q;
        pos[i] += q;
        pos[j] -= q;
        trades.push({
          tick: t,
          above: i,
          below: j,
          cents: p,
          qty: q,
          sellAbove,
          sellBelow,
        });
        a.qty -= q;
        b.qty -= q;
        if (!a.qty) bids.shift();
        if (!b.qty) asks.shift();
      }
    }
    const outcome = Math.sign(line[180] - open);
    cash.forEach(
      (v, i) =>
        (cash[i] +=
          outcome === 0
            ? 50 * Math.abs(pos[i])
            : 100 * Math.max(0, pos[i] * outcome)),
    );
    if (cash.some((v) => v < 0) || cash.reduce((a, b) => a + b) !== 100000)
      throw Error("ledger mismatch");
    markets.push({
      line,
      trades,
      outcome,
      pos,
      cash: cash.slice(),
      change: cash.map((v, i) => v - before[i]),
    });
    if (cash.filter((v) => v > 0).length <= 1) break;
  }
  const next = structuredClone(players);
  next.forEach((p, i) => {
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
  return {
    version: "0.1.0",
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

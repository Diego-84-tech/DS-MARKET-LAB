import { series, step } from "../wagerroom/platform/feed.mjs";

const index = { id: "momentum", center: 48000, range: 22 };
const label = "Fictional simulation · adaptive paper traders";
export const actions = [
  "Hold",
  "Buy Above",
  "Buy Below",
  "Sell Above",
  "Sell Below",
];
export function roster() {
  return "Ada Bruno Cleo Dex Eve Felix Gia Hugo Iris Juno"
    .split(" ")
    .map((name, i) => ({
      name,
      id: "P" + (i + 1),
      learner: { runs: 0, mean: 0, weights: Array(72).fill(0) },
    }));
}
function generator(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
// Independent parameter exploration. Updates use profit relative to this trader's history.
function choosePolicy(learner, random) {
  return learner.weights.map((v) => v + random() + random() + random() - 1.5);
}
export function decide(features, weights, book) {
  let action = 0,
    top = -Infinity,
    fraction = 0;
  for (let row = 0; row < 6; row++) {
    let value = 0;
    for (let j = 0; j < features.length; j++)
      value += features[j] * weights[row * features.length + j];
    if (row === 5) {
      fraction = Math.min(1, Math.abs(value));
      continue;
    }
    if (row === 1 || row === 2) {
      if (!book.cash) continue;
    }
    if ((row === 3 && !book.above) || (row === 4 && !book.below)) continue;
    if (value > top) {
      top = value;
      action = row;
    }
  }
  return { action, fraction };
}
// One unit of inventory is 0.01 contract. A winning unit pays one cent.
// A logarithmic market maker charges the integral over each fill, not a stale quote.
const depth = 100000;
const softplus = (x) => Math.max(0, x) + Math.log1p(Math.exp(-Math.abs(x)));
function cost(logit, units) {
  return depth * (softplus(logit + units / depth) - softplus(logit));
}
export function fill(book, action, fraction, logit) {
  if (!action || !(fraction > 0 && fraction <= 1)) return;
  const up = action === 1 || action === 3,
    key = up ? "above" : "below",
    sell = action >= 3;
  const side = up ? logit : -logit;
  let qty, value;
  if (sell) {
    qty = Math.round(book[key] * fraction);
    value = Math.floor(-cost(side, -qty) + 1e-8);
  } else {
    const budget = Math.round(book.cash * fraction);
    if (!budget) return;
    const delta = budget / depth;
    const logExpansion =
      delta + Math.log(-Math.expm1(-delta)) + softplus(-side);
    qty = Math.floor(depth * softplus(logExpansion) + 1e-8);
    value = Math.ceil(cost(side, qty) - 1e-8);
  }
  if (!qty || value < 0 || (!value && !sell)) return;
  if ((sell && qty > book[key]) || (!sell && value > book.cash))
    throw Error("Invalid fill");
  book.cash += sell ? value : -value;
  book[key] += sell ? -qty : qty;
  return {
    up,
    sell,
    qty: qty / 100,
    price: Math.round((value * 10000) / qty) / 100,
    value,
  };
}
const quote = (logit) => Math.round(100 / (1 + Math.exp(-logit)));
export function simulate(
  seed,
  start,
  agents = roster(),
  number = 1,
  frames = 180,
) {
  const players = structuredClone(agents);
  const policies = players.map((p) =>
    choosePolicy(
      p.learner,
      generator(seed ^ Math.imul(+p.id.slice(1), 2654435761)),
    ),
  );
  const random = generator(seed ^ 0xacead);
  const books = players.map(() => ({ cash: 10000, above: 0, below: 0 }));
  const line = series(
    String(seed),
    index,
    start + frames * step,
    frames + 1,
  ).map((p) => p.value);
  const trades = [],
    quotes = [50];
  let net = 0,
    logit = 0;
  for (let t = 1; t < line.length && t < 180; t++) {
    const gap = line[t] - line[0],
      base = 50 + 49 * Math.tanh(gap / (18 * Math.sqrt(181 - t)));
    logit = Math.log(base / (100 - base)) + net / depth;
    const cents = quote(logit),
      orders = [];
    // Everyone observes the same pre-trade market and only their own wallet.
    books.forEach((b, i) => {
      if (!b.cash && !b.above && !b.below) return;
      const worth =
        b.cash + (b.above * cents) / 100 + (b.below * (100 - cents)) / 100 || 1;
      const features = [
        1,
        t / 180,
        cents / 100,
        (cents - quotes.at(-1)) / 100,
        Math.tanh(gap / 100),
        ...[1, 4, 16].map((n) =>
          Math.tanh((line[t] - line[Math.max(0, t - n)]) / 100),
        ),
        b.cash / worth,
        (b.above * cents) / 100 / worth,
        (b.below * (100 - cents)) / 100 / worth,
        Math.tanh(net / depth),
      ];
      orders.push({ ...decide(features, policies[i], b), i });
    });
    // Shuffle simultaneous orders to avoid permanent player priority.
    for (let n = orders.length; n > 0; n--) {
      const j = Math.floor(random() * n),
        { action, fraction, i } = orders[j];
      orders[j] = orders[n - 1];
      const order = fill(books[i], action, fraction, logit);
      if (!order) continue;
      const change =
        Math.round(order.qty * 100) * (order.up !== order.sell ? 1 : -1);
      net += change;
      logit += change / depth;
      trades.push({ ...order, player: i, tick: t });
    }
    quotes.push(quote(logit));
  }
  const settled = frames === 180;
  const outcome = settled ? Math.sign(line[180] - line[0]) : null;
  const cents = settled ? 50 + 50 * outcome : quotes.at(-1);
  const balances = books.map((b) =>
    settled
      ? b.cash + Math.floor((b.above * cents + b.below * (100 - cents)) / 100)
      : b.cash +
        Math.floor(-cost(logit, -b.above) - cost(-logit, -b.below) + 1e-8),
  );
  const next = structuredClone(players);
  if (frames)
    next.forEach((p, i) => {
      const l = p.learner,
        profit = balances[i] - 10000;
      const advantage = Math.tanh((profit - l.mean) / 10000);
      l.runs++;
      l.mean += (profit - l.mean) / l.runs;
      l.weights = l.weights.map(
        (w, j) => w + (advantage * (policies[i][j] - w)) / Math.sqrt(l.runs),
      );
    });
  const market = {
    line,
    trades,
    quotes,
    outcome,
    positions: books.map((b) => [b.above / 100, b.below / 100]),
    cash: balances,
    change: balances.map((v) => v - 10000),
  };
  return {
    number,
    version: "0.4.0",
    label,
    seed,
    start,
    players,
    policies,
    markets: settled ? [market] : [],
    line,
    quotes,
    trades,
    cents,
    books,
    cash: books.map((b) => b.cash),
    equity: balances,
    next,
  };
}

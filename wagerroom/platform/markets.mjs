import { randomBytes, randomUUID } from "node:crypto";
import { fund, pay } from "../engines/wallet.mjs";
import { feeds, step } from "./feed.mjs";
import { check } from "../engines/settlement.mjs";
export const indices = [
  {
    id: "velocity",
    name: "Velocity",
    provider: "synthetic",
    center: 125000,
    range: 90,
    duration: 60000,
  },
  {
    id: "momentum",
    name: "Momentum",
    provider: "synthetic",
    center: 48000,
    range: 22,
    duration: 180000,
  },
];
const format = (n) => (n / 100).toFixed(2);
function feed(db, source, now, count) {
  return feeds[source.provider](db.marketKey, source, now, count);
}
function open({ db, p, req, now }) {
  const source = indices.find(
    (x) => x.id === req.symbol && x.enabled !== false,
  );
  check(source && [0, 1].includes(req.pick), "Select a market and direction");
  check(!p.positions?.[source.id], "This index already has an open ticket");
  const quote = feed(db, source, now, 1)[0];
  check(
    req.latest === true ||
      (quote.time === req.time && quote.value === req.price),
    "Price changed. Reopen the ticket for a fresh quote.",
  );
  const name =
    source.name +
    " · " +
    (req.pick ? "Below " : "Above ") +
    format(quote.value);
  fund(p, req.stake, name, now);
  const ticket = {
    id: randomUUID(),
    name,
    pick: req.pick,
    stake: req.stake,
    mult: 2,
    entry: quote.value,
    opened: now,
    end: quote.time + source.duration,
    source: { ...source },
  };
  (p.positions ??= {})[source.id] = ticket;
}
function tick({ db, now }) {
  db.marketKey ??= randomBytes(32).toString("hex");
  for (const p of Object.values(db.players)) {
    for (const [symbol, ticket] of Object.entries(p.positions ?? {})) {
      if (ticket.end > now) continue;
      const close = feed(db, ticket.source, ticket.end, 1)[0].value;
      const winner = close === ticket.entry ? -1 : close > ticket.entry ? 0 : 1;
      const result = pay(
        p,
        ticket,
        {
          winner,
          detail:
            "Closed at " +
            format(close) +
            " · " +
            new Date(ticket.end).toISOString(),
        },
        now,
      );
      p.closedMarkets = [
        { ...ticket, close, paid: result.paid, status: result.status },
        ...(p.closedMarkets ?? []),
      ].slice(0, 12);
      delete p.positions[symbol];
    }
  }
}
function read({ db, p, req, now }) {
  const items = indices
    .filter((x) => x.enabled !== false || p.positions?.[x.id])
    .map((x) => ({
      id: x.id,
      name: x.name,
      duration: x.duration,
      price: feed(db, x, now, 1)[0].value,
    }));
  const selected =
    req.chart && (items.find((x) => x.id === req.chart) ?? items[0]);
  return {
    items,
    step,
    selected: selected?.id,
    points: selected
      ? feed(
          db,
          indices.find((x) => x.id === selected.id),
          now,
          120,
        )
      : [],
    tickets: Object.values(p.positions ?? {}),
    history: p.closedMarkets ?? [],
  };
}
export default {
  id: "markets",
  tick,
  read,
  actions: { openPosition: open },
  holds: ({ p }) =>
    Object.values(p.positions ?? {}).map((t) => ({
      name: t.name,
      stake: t.stake,
      end: t.end,
    })),
};

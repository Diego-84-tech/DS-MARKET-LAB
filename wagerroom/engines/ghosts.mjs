import { check } from "./settlement.mjs";
import { record } from "./wallet.mjs";
import { membership, tiers } from "../platform/limits.mjs";
const defaults = {
  mode: "Passive",
  balance: 0,
  limit: 2000,
  loss: 10000,
  target: 50000,
  matches: 50,
  log: [],
  net: 0,
};
export function ghost(p) {
  return p.ghost ?? structuredClone(defaults);
}
export function day(g, now) {
  const date = Math.floor(now / 86400000);
  return g.day?.date === date
    ? g.day
    : { date, count: 0, lost: 0, profit: 0, rewards: 0, peers: [] };
}
export function settings({ p, req, now }) {
  const g = (p.ghost ??= ghost(p));
  if (req.action === "ghostMove") {
    const n = req.amount;
    check(
      Number.isSafeInteger(n) &&
        n !== 0 &&
        n % 100 === 0 &&
        n >= -g.balance &&
        Number.isSafeInteger(g.balance + n),
      "Check available ghost funds",
    );
    record(p, n > 0 ? "To ghost wallet" : "From ghost wallet", -n, now);
    p.history[0].transfer = true;
    g.balance += n;
    return;
  }
  if (req.action === "ghostSeen") {
    g.unread = 0;
    return;
  }
  const { mode, limit, loss, target, matches } = req;
  check(["Disabled", "Passive", "Competitive"].includes(mode), "Select a mode");
  check(
    mode !== "Competitive" || (p.registered && req.consent === true),
    "Choose a player name and accept the risk first",
  );
  check(
    [limit, loss, target, matches].every(
      (x) => Number.isSafeInteger(x) && x > 0 && x <= 1e10,
    ) && matches <= 100,
    "Check limits. Maximum 100 matches daily.",
  );
  Object.assign(g, { mode, limit, loss, target, matches });
}
export function eligible(p, peer, stake, tier, now) {
  const g = ghost(p),
    d = day(g, now);
  if (
    !p.registered ||
    g.mode === "Disabled" ||
    g.lock ||
    d.count >= g.matches ||
    d.peers.includes(peer)
  )
    return false;
  if (g.mode === "Passive") return !stake && d.rewards < 1000;
  return (
    stake > 0 &&
    (!tier || membership(p, now)?.id === tier) &&
    tiers[tier].stakes.includes(stake) &&
    stake <= Math.min(g.balance, g.limit, g.loss - d.lost) &&
    d.profit < g.target
  );
}
export function reserve(p, match, peer, now) {
  const g = (p.ghost ??= ghost(p));
  g.lock = match.id;
  g.balance -= match.stake;
  g.day = day(g, now);
  g.day.peers.push(peer);
  g.day.count++;
}
export function release(p, match, net, now, reward) {
  const g = p.ghost;
  check(g.lock === match.id);
  delete g.lock;
  const bonus = reward ? 100 : 0;
  g.day.rewards += bonus;
  g.day.lost += Math.max(0, -net);
  g.day.profit += net;
  g.balance += match.stake + net + bonus;
  g.net += net;
  g.unread = (g.unread ?? 0) + 1;
  g.log.unshift({
    game: match.game,
    now,
    vs: match.challenger,
    net,
    bonus,
    stake: match.stake,
    balance: g.balance,
    won: match.ghostWon,
  });
  g.log.length = Math.min(100, g.log.length);
}

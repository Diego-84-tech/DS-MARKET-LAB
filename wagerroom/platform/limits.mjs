import { check } from "../engines/settlement.mjs";
import { record } from "../engines/wallet.mjs";
// Configured in virtual dollars. All amounts crossing the wallet boundary are cents.
export const tiers = [
  ["Public", 0, 0, [1, 5, 10, 20]],
  ["Bronze", 5000, 500, [5, 10, 25, 50, 100]],
  ["Silver", 10000, 1000, [10, 25, 50, 100, 250]],
  ["Gold", 25000, 2500, [25, 50, 100, 250, 500]],
  ["Platinum", 50000, 5000, [50, 100, 250, 500, 1000]],
  ["Diamond", 100000, 10000, [100, 500, 1000, 2500, 5000]],
  ["Black Diamond", 1000000, 100000, [500, 1000, 5000, 10000, 25000]],
  ["Billionaire", 1e9, 1e7, [100000, 500000, 1000000, 5000000, 10000000]],
].map(([name, minimum, dues, choices], id) => ({
  id,
  name,
  minimum: minimum * 100,
  dues: dues * 100,
  stakes: choices.map((n) => n * 100),
}));
export function membership(p, now) {
  return p.membership?.until > now ? p.membership : null;
}
export function allowed(p, now, id) {
  const tier = tiers[id];
  check(
    Number.isInteger(id) && tier && (id === 0 || membership(p, now)?.id === id),
    "Club access unavailable. Use the public table.",
  );
  return tier;
}
export function joinClub({ p, now, req }) {
  const tier = tiers[req.tier];
  check(
    Number.isInteger(req.tier) && tier?.dues && req.dues === tier.dues,
    "Check club dues",
  );
  check(!membership(p, now), "You already have an active membership.");
  check(p.cash >= tier.minimum, "Minimum balance required");
  record(
    p,
    "Club dues · " + tier.name,
    -tier.dues,
    now,
    "30 days · no automatic renewal",
  );
  p.membership = { id: tier.id, until: now + 30 * 86400000 };
}
export function canDouble(p, now, hand) {
  const tier = tiers[hand.tier];
  return (
    hand.status === "Tie" &&
    (tier.id === 0 || membership(p, now)?.id === tier.id) &&
    2 * hand.stake <= Math.min(p.cash, tier.stakes.at(-1))
  );
}

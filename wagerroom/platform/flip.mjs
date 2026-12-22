import { randomUUID } from "node:crypto";
import { dealFlip } from "../engines/cards.mjs";
import { quote, label } from "../public/platform/odds.mjs";
import { tiers, allowed, canDouble, joinClub, membership } from "./limits.mjs";
import { check } from "../engines/settlement.mjs";
import { record, pay } from "../engines/wallet.mjs";

function deal({ p, req, now }) {
  const prior = p.flip;
  check(!p.active && (!prior || prior.status), "Finish the current hand first");
  let doubled;
  if (req.double) {
    check(
      prior && prior.id === req.hand && canDouble(p, now, prior),
      "Double up unavailable",
    );
    doubled = prior.stake * 2;
  }
  const tier = allowed(p, now, doubled ? prior.tier : req.tier);
  p.flip = {
    ...dealFlip(),
    id: randomUUID(),
    number: (prior?.number ?? 0) + 1,
    tier: tier.id,
    doubled,
  };
}
function split({ p, req, now }) {
  const h = p.flip;
  check(
    h && h.id === req.hand && (h.status === "Tie" || (h.doubled && !h.status)),
    "No tie to split",
  );
  // All ties settle at reveal. Cancelling a double-up cannot credit a second refund.
  p.flip = { number: h.number, status: "Split" };
  deal({
    p,
    req: { tier: membership(p, now)?.id === h.tier ? h.tier : 0 },
    now,
  });
}
function wager({ p, req, now }) {
  const h = p.flip;
  check(
    !p.active && h && !h.status && h.id === req.hand,
    "This hand has already ended or changed.",
  );
  const tier = allowed(p, now, h.doubled ? h.tier : req.tier);
  const { stake, side } = req;
  check(
    h.doubled ? stake === h.doubled : tier.stakes.includes(stake),
    "Select a valid stake",
  );
  const odds = quote(h.player.rank, side, stake);
  check(odds.paid === req.payout, "Return changed. Check the odds again.");
  const diff = h.player.rank - h.echo.rank;
  const detail =
    label(h.player) +
    " " +
    side +
    " vs " +
    label(h.echo) +
    " · " +
    odds.wins +
    "/48 excluding ties";
  const name = "Flip the Card";
  record(p, name + " · " + side, -stake, now, detail);
  const winner = diff === 0 ? -1 : diff > 0 ? 0 : 1;
  const result = pay(
    p,
    {
      id: h.id,
      name,
      activity: name,
      stake,
      pick: side === "higher" ? 0 : 1,
      mult: odds.mult,
    },
    { winner, detail },
    now,
  );
  Object.assign(h, {
    tier: tier.id,
    side,
    stake,
    status: result.status,
    paid: result.paid,
  });
}
function read({ p, now }) {
  const h = p.flip;
  const member = membership(p, now);
  const hand =
    h && h.status !== "Split"
      ? {
          id: h.id,
          number: h.number,
          player: h.player,
          tier: h.tier,
          doubled: h.doubled,
          ...(h.status
            ? {
                echo: h.echo,
                status: h.status,
                side: h.side,
                stake: h.stake,
                paid: h.paid,
                canDouble: canDouble(p, now, h),
              }
            : {}),
        }
      : null;
  return { tiers, member, hand };
}
export default {
  id: "flip",
  read,
  actions: { flipDeal: deal, flipWager: wager, flipSplit: split, joinClub },
};

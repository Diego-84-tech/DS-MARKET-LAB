// Adapter for Market Lab's integer-cent binary settlement, without its trading agents.
import { wallet, settle } from "../../dist/engine.mjs";
import { economy } from "../settings.mjs";
export function record(player, label, amount, now, detail = "") {
  if (!Number.isSafeInteger(amount) || player.cash + amount < 0)
    throw Error("Insufficient balance");
  player.cash += amount;
  player.history.unshift({ label, amount, now, detail, balance: player.cash });
}
export function fund(p, stake, label, now) {
  if (!economy.stakes.includes(stake)) throw Error("Choose a listed stake");
  record(p, label, -stake, now);
}
export function pay(p, bet, result, now) {
  const w = wallet("virtual", null);
  w.position = {
    market: bet.id,
    side: "YES",
    quantity: Math.round(bet.stake * bet.mult),
    cost: bet.stake,
    closedPnl: 0,
  };
  const won = bet.pick === result.winner;
  const state = { events: [] };
  if (
    !settle(state, w, {
      market: bet.id,
      end: true,
      result: won ? "YES" : "NO",
      time: now,
    })
  )
    throw Error("Invalid settlement");
  const tie = result.winner === -1;
  const paid = tie ? bet.stake : state.events[0].net;
  const status = tie ? "Tie" : won ? "Won" : "Lost";
  record(p, bet.name + " · " + status, paid, now, result.detail);
  p.history[0].net = paid - bet.stake;
  p.history[0].activity =
    bet.activity ??
    (bet.source
      ? "Markets"
      : bet.game
        ? bet.name
        : bet.kind === "PVP"
          ? "PVP"
          : "Spectator");
  p.profit += paid - bet.stake;
  return { ...result, status, paid, stake: bet.stake };
}

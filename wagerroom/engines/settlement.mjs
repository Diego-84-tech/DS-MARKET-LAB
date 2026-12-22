import { deadlines } from "../settings.mjs";
import { pay, record } from "./wallet.mjs";
export function check(ok, message = "That action is unavailable") {
  if (!ok) throw Error(message);
}
export function close(db, r, winner, detail, now, abandoned = false) {
  check(!r.closed);
  r.closed = { winner, detail, abandoned };
  if (r.kind === "PVP") {
    if (!r.players[1]) {
      record(
        db.players[r.players[0]],
        "Unmatched · stake returned",
        r.stake,
        now,
      );
      return;
    }
    r.players.forEach((id, i) => {
      const p = db.players[id];
      if (abandoned) {
        p.profit -= r.stake;
        p.misses++;
        if (p.misses >= deadlines.warningLimit)
          p.block = now + deadlines.probation;
        record(p, r.name + " · forfeited", 0, now, detail);
      } else pay(p, { ...r, pick: i, mult: 2 }, r.closed, now);
    });
  }
  for (const [id, bet] of Object.entries(r.bets))
    pay(
      db.players[id],
      { ...bet, activity: r.kind === "Community" ? "Community" : "Spectator" },
      r.closed,
      now,
    );
}

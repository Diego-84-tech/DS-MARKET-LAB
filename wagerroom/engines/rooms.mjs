import { configure } from "../platform/contests.mjs";
import { count } from "../platform/polls.mjs";
import { economy, deadlines } from "../settings.mjs";
import { fund, record } from "./wallet.mjs";
export const templates = [
  "Quarter-mile foot race",
  "Pool · first to 3",
  "Best of 5",
];
import { check, close } from "./settlement.mjs";
export { check, close };
export function sweep(db, now, random) {
  for (const r of db.rooms) {
    if (r.closed || now < r.end) continue;
    if (r.poll) count(db, r, now);
    else if (r.kind === "Community")
      close(db, r, r.number > 50 ? 0 : 1, "Secret number was " + r.number, now);
    else if (!r.players[1]) close(db, r, -1, "No opponent joined", now);
    else {
      const pick = random() < 0.5 ? 0 : 1;
      close(
        db,
        r,
        pick,
        "Simulation · " + r.names[pick] + " wins for spectators only",
        now,
        true,
      );
    }
  }
}
export function rooms(db, id, p, req, now, uuid) {
  const { action, stake, pick } = req;
  if (action === "contribute") {
    check(
      Number.isInteger(req.number) && req.number >= 1 && req.number <= 100,
      "Enter 1 to 100",
    );
    check(!p.unlock || p.unlock <= now);
    p.unlock = now + deadlines.community;
    db.rooms.unshift({
      id: uuid(),
      kind: "Community",
      name: "Secret number · " + p.name,
      number: req.number,
      players: [id],
      names: ["51–100", "1–50"],
      end: p.unlock,
      bets: {},
    });
    record(p, "Community contribution", economy.contribution, now);
    return;
  }
  check(p.registered, "Register a player name in Profile first");
  if (action === "create") {
    const spec = configure(req);
    check(
      (spec || templates.includes(req.name)) &&
        deadlines.matchMinutes.includes(req.minutes),
    );
    check(
      !(p.block > now),
      "PVP creation temporarily paused after repeat forfeitures",
    );
    fund(p, stake, spec?.name ?? req.name, now);
    db.rooms.unshift({
      id: uuid(),
      kind: "PVP",
      name: spec?.name ?? req.name,
      tracker: spec?.tracker,
      private: !!req.private,
      minutes: req.minutes,
      players: [id],
      names: [p.name],
      end: now + deadlines.invite,
      stake,
      bets: {},
      votes: {},
    });
    return;
  }
  const r = db.rooms.find((r) => r.id === req.room);
  check(r && !r.closed && now < r.end, "Room closed");
  if (action === "join") {
    check(
      r.kind === "PVP" && r.players.length === 1 && !r.players.includes(id),
    );
    fund(p, r.stake, r.name, now);
    r.players.push(id);
    r.names.push(p.name);
    r.end = now + r.minutes * 60000;
    r.lock = now + Math.min(deadlines.spectator, r.minutes * 15000);
  } else if (action === "report") {
    check(
      !r.tracker &&
        r.kind === "PVP" &&
        r.players.includes(id) &&
        r.players.length === 2 &&
        [0, 1].includes(pick),
    );
    r.votes[id] = pick;
    r.lock = now;
    if (r.players.every((key) => r.votes[key] === pick))
      close(db, r, pick, "Confirmed · " + r.names[pick] + " won", now);
  } else if (action === "spectate") {
    check(
      !Object.hasOwn(r.ballots ?? {}, id) &&
        !r.players.includes(id) &&
        !r.bets[id] &&
        [0, 1].includes(pick),
    );
    check(
      r.kind === "Community" ? p.unlock > now : !r.private && now < r.lock,
      "Betting closed",
    );
    fund(p, stake, r.name, now);
    r.bets[id] = { id: r.id, name: r.name, stake, pick, mult: 2 };
  } else throw Error("Unknown action");
}
export function visible(db, id, p, invite, now) {
  return db.rooms
    .filter((r) =>
      r.kind === "Community"
        ? p.unlock > now
        : !r.private ||
          r.players.includes(id) ||
          (r.id === invite && r.players.length === 1),
    )
    .slice(0, 100)
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      private: r.private,
      name: r.name,
      names:
        r.kind === "PVP"
          ? r.players.map((key) => db.players[key].name)
          : r.names,
      codes:
        r.kind === "PVP"
          ? r.players.map((key) => db.players[key].publicId)
          : undefined,
      faces:
        r.kind === "PVP"
          ? r.players.map((key) => db.players[key].face)
          : undefined,
      stake: r.stake,
      end: r.end,
      lock: r.lock,
      closed: r.closed,
      mySeat: r.players.indexOf(id),
      reported: r.votes?.[id],
      ticket: r.bets[id],
      participants: Object.keys(r.bets).length,
      poll: r.poll,
      minimum: r.minimum,
      ballotCount: Object.keys(r.ballots ?? {}).length,
      voted: r.ballots?.[id],
      tracker: r.tracker && {
        ...r.tracker,
        proposals: undefined,
        mine: r.tracker.proposals[r.players.indexOf(id)],
        pending: r.tracker.proposals.some((v) => v !== null),
        conflict: r.tracker.proposals.every((v) => v !== null),
      },
    }));
}

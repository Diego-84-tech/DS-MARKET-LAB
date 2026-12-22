import { randomUUID, randomInt } from "node:crypto";
import { check } from "../engines/settlement.mjs";
import { record, pay } from "../engines/wallet.mjs";
import {
  identity,
  stats,
  roster,
  pick,
  npcTime,
} from "../engines/opponents.mjs";
import {
  ghost,
  settings,
  day,
  eligible,
  reserve,
  release,
} from "../engines/ghosts.mjs";
import { allowed } from "./limits.mjs";
const game = "Quick Draw";
const archive = (p) => p.runs?.[game] ?? [];
// Repeated identical low-latency submissions are a review signal, not proof.
function flagged(p) {
  const last = archive(p).slice(-5);
  return (
    last.length === 5 &&
    last[0] > 0 &&
    last[0] < 180 &&
    last.every((x) => x === last[0])
  );
}
function candidates(db, p) {
  return Object.values(db.players).filter(
    (x) =>
      x !== p &&
      x.registered &&
      !flagged(x) &&
      ghost(x).mode !== "Disabled" &&
      stats(archive(x)).count >= 5,
  );
}
function begin({ p, db, req, now }) {
  const { mode, stake, tier } = req;
  check(p.publicId && !p.duel && !p.active, "Finish your current round");
  check(
    ["practice", "npc", "self", "direct", "random", "live", "record"].includes(
      mode,
    ),
  );
  if (stake || mode === "random")
    check(
      !flagged(p),
      "Unusual timing pattern. Complete varied practice rounds before competing.",
    );
  const table = allowed(p, now, tier);
  check(
    stake === 0 ||
      (table.stakes.includes(stake) &&
        ["npc", "random", "live"].includes(mode)),
    "Choose a valid wager",
  );
  if (["live", "random"].includes(mode))
    check(p.registered, "Set a profile name first");
  const matches = (db.duels ??= []);
  let m = {
    id: randomUUID(),
    game,
    mode,
    stake,
    tier,
    challenger: p.name,
    seats: [p.publicId],
    answers: [],
    end: now + 30000,
  };
  if (mode === "live") {
    const waiting = matches.find(
      (x) =>
        x.mode === "live" &&
        !x.cue &&
        x.tier === tier &&
        x.stake === stake &&
        x.seats[0] !== p.publicId,
    );
    if (waiting) {
      allowed(player(db, waiting.seats[0]), now, tier);
      m = waiting;
      m.seats.push(p.publicId);
    }
  }
  if (mode === "npc") {
    const n = roster[req.index];
    check(Number.isInteger(req.index) && n);
    m.opponent = n;
    m.time = npcTime(n);
  }
  if (mode === "self" || mode === "direct" || mode === "record") {
    const other =
      mode === "self"
        ? p
        : candidates(db, p).find((x) => x.publicId === req.code);
    check(
      other && archive(other).some((x) => x > 0),
      "No eligible recording yet",
    );
    m.opponent = identity(other);
    m.time =
      mode === "record" ? stats(archive(other)).best : pick(archive(other));
  }
  if (mode === "random") {
    const pool = candidates(db, p).filter(
      (x) =>
        eligible(x, p.publicId, stake, tier, now) &&
        (!stake || stats(archive(x)).count >= 10),
    );
    check(
      pool.length,
      "No eligible ghost for this stake. Try another stake, practice or an NPC.",
    );
    const average = stats(archive(p)).avg;
    const similar = pool.filter(
      (x) => Math.abs(stats(archive(x)).avg - average) <= 75,
    );
    const other = pick(average && similar.length ? similar : pool);
    m.opponent = identity(other);
    m.time = pick(archive(other));
    m.owner = other.publicId;
    reserve(other, m, p.publicId, now);
  }
  if (stake) record(p, game + " · " + mode, -stake, now);
  if (mode !== "live" || m.seats.length === 2) {
    m.cue = now + randomInt(1700, 4701);
    m.token = randomUUID();
    m.end = m.cue + 8500;
  }
  if (m.seats.length === 1) matches.push(m);
  p.duel = m.id;
  delete p.duelResult;
}
const player = (db, code) =>
  Object.values(db.players).find((x) => x.publicId === code);
function finish(db, m, now) {
  const queued = !m.cue;
  const a = m.answers[0] ?? 0,
    b = m.mode === "live" ? (m.answers[1] ?? 0) : m.time;
  const compare = (x, y) =>
    x <= 0 ? (y <= 0 ? 0 : -1) : y <= 0 ? 1 : Math.sign(y - x);
  const diff = queued || m.mode === "practice" ? 0 : compare(a, b);
  for (const [i, code] of m.seats.entries()) {
    const p = player(db, code),
      ms = m.answers[i] ?? 0,
      other = i ? a : b,
      score = i ? -diff : diff;
    if (queued && m.stake)
      record(p, "Unmatched · stake returned", m.stake, now);
    if (!queued) {
      if (ms !== 0) {
        const runs = ((p.runs ??= {})[game] ??= []);
        runs.push(ms);
        if (runs.length > 50) runs.shift();
      }
      if (m.stake)
        pay(
          p,
          {
            id: m.id,
            name: game,
            activity: game,
            stake: m.stake,
            pick: 0,
            mult: 2,
          },
          {
            winner: score === 0 ? -1 : score > 0 ? 0 : 1,
            detail:
              m.mode +
              " · " +
              (ms > 0 ? ms + " ms" : ms ? "False start" : "Timeout"),
          },
          now,
        );
    }
    p.duelResult = {
      id: m.id,
      ms,
      other,
      mode: m.mode,
      name:
        m.opponent?.name ??
        (m.seats[1] ? player(db, m.seats[1 - i]).name : null),
      net: score * m.stake,
      status: queued
        ? "Queue closed"
        : m.mode === "practice"
          ? "Practice"
          : score > 0
            ? "Won"
            : score < 0
              ? "Lost"
              : "Tie",
    };
    delete p.duel;
  }
  if (m.owner) {
    m.ghostWon = -diff;
    release(player(db, m.owner), m, -diff * m.stake, now, !m.stake && a > 0);
  }
  db.duels.splice(db.duels.indexOf(m), 1);
}
function respond({ p, db, req, now }) {
  const m = db.duels?.find((x) => x.id === req.id && x.id === p.duel);
  check(m, "Round closed");
  const i = m.seats.indexOf(p.publicId);
  check(m.answers[i] == null, "Already submitted");
  if (req.cancel) check(!m.cue, "Already matched. Play the round.");
  if (!m.cue) {
    check(req.cancel);
    return finish(db, m, now);
  }
  const { ms } = req;
  check(
    ms === -1 ||
      (ms === 0 && now >= m.cue + 5000) ||
      (req.token === m.token &&
        Number.isInteger(ms) &&
        ms >= 100 &&
        ms <= 5000 &&
        now >= m.issued?.[i] + ms - 20 &&
        now <= m.issued[i] + ms + 1800),
    "Invalid reaction",
  );
  m.answers[i] = ms;
  if (m.seats.every((_, j) => m.answers[j] != null)) finish(db, m, now);
}
function read({ p, db, now }) {
  const m = db.duels?.find((x) => x.id === p.duel);
  const g = ghost(p);
  const board = candidates(db, p)
    .map((x) => ({ ...identity(x), ...stats(archive(x)) }))
    .sort((a, b) => a.best - b.best);
  return {
    roster,
    board: board.slice(0, 10),
    players: board.slice(10),
    stats: stats(archive(p)),
    flagged: flagged(p),
    result: p.duelResult,
    ghost: { ...g, lock: !!g.lock, day: { ...day(g, now), peers: undefined } },
    match: m && {
      id: m.id,
      mode: m.mode,
      stake: m.stake,
      end: m.end,
      queued: !m.cue,
      answered: m.answers[m.seats.indexOf(p.publicId)] != null,
      opponent:
        m.opponent ??
        (m.seats.length === 2
          ? identity(
              player(
                db,
                m.seats.find((x) => x !== p.publicId),
              ),
            )
          : null),
    },
  };
}
export default {
  id: "duels",
  read,
  actions: {
    duelStart: begin,
    duelTap: respond,
    ghostSettings: settings,
    ghostMove: settings,
    ghostSeen: settings,
  },
  tick({ db, now }) {
    for (const m of [...(db.duels ?? [])]) if (now >= m.end) finish(db, m, now);
  },
  holds({ db, p }) {
    const m = db.duels?.find((x) => x.id === p.duel);
    return m?.stake ? [{ name: game, stake: m.stake, end: m.end }] : [];
  },
};
// Issue the signal once per seat. A client cannot submit a valid time before it.
export function signal(db, p, id, now) {
  const m = db.duels?.find((x) => x.id === id && p?.duel === id);
  if (!m) return { closed: true };
  if (!m.cue) return { queued: true, delay: 750 };
  const i = m.seats.indexOf(p.publicId);
  if (m.answers[i] != null) return { delay: 600 };
  if (now < m.cue) return { delay: m.cue - now };
  m.issued ??= [];
  m.issued[i] ??= now;
  return { token: m.token };
}

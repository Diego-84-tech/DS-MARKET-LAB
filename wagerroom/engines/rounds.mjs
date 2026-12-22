import { games, available, rules } from "./registry.mjs";
import { fund, pay } from "./wallet.mjs";
import { check } from "./rooms.mjs";
import { randomUUID } from "node:crypto";

function ranked(db, g) {
  const rows = db.boards?.[g.id]?.[g.version] ?? [];
  const factor = g.public.ranking.direction === "higher" ? -1 : 1;
  return rows
    .slice()
    .sort((a, b) => factor * (a.score - b.score) || a.at - b.at)
    .slice(0, 10);
}
export function boards(db, p) {
  return Object.fromEntries(
    Object.values(games)
      .filter((g) => available(g) && g.public.ranking)
      .map((g) => [
        g.id,
        ranked(db, g).map(({ key, alias, score }) => ({
          key,
          alias,
          score,
          mine: key === p.boardKey,
        })),
      ]),
  );
}
function beats(g, a, b) {
  return g.public.ranking.direction === "higher" ? a > b : a < b;
}
export function publish(db, p, req, now) {
  const entry = p.shareable;
  check(
    entry && entry.id === req.round,
    "Only your latest eligible result can be posted",
  );
  const g = rules(entry);
  check(available(g) && g === games[entry.game] && g.public.ranking);
  p.boardKey ??= randomUUID();
  // A public alias is independent of the private session cookie and player name.
  const group = ((db.boards ??= {})[entry.game] ??= {});
  const rows = (group[entry.version] ??= []);
  const existing = rows.find((row) => row.key === p.boardKey);
  if (existing) {
    if (beats(g, entry.score, existing.score))
      Object.assign(existing, { score: entry.score, at: now });
  } else
    rows.push({
      key: p.boardKey,
      alias: "Player " + p.boardKey.slice(0, 6).toUpperCase(),
      score: entry.score,
      at: now,
    });
  group[entry.version] = ranked(db, g);
  delete p.shareable;
}
function state(q, g) {
  return (q.state ??= g.legacy(q));
}
export function publicRound(p) {
  const q = p.active;
  if (!q) return;
  const g = rules(q);
  return {
    ...g.view(state(q, g)),
    game: q.game,
    name: q.name,
    version: q.version ?? 1,
    id: q.id,
    end: q.end,
    stake: q.stake,
    practice: q.practice,
    target: q.target,
  };
}
function complete(p, q, outcome, now) {
  const g = rules(q);
  check(
    Number.isInteger(outcome?.winner) && typeof outcome.detail === "string",
    "Invalid game result",
  );
  if (q.game === "math" && Number.isFinite(outcome.score)) {
    const skills = (p.skills ??= {});
    skills.bestMath = Math.max(skills.bestMath ?? 0, outcome.score);
  }
  const result = q.practice
    ? { ...outcome, practice: true, paid: 0, stake: 0 }
    : pay(p, q, outcome, now);
  if (g.public.ranking && Number.isFinite(outcome.score)) {
    if (q.target) result.beaten = beats(g, outcome.score, q.target.score);
    if (
      outcome.score > 0 &&
      outcome.eligible !== false &&
      available(g) &&
      g === games[q.game]
    ) {
      p.shareable = {
        id: q.id,
        game: q.game,
        version: q.version ?? 1,
        score: outcome.score,
      };
      result.canShare = true;
    }
  }
  delete p.active;
  return {
    ...result,
    id: q.id,
    game: q.game,
    version: q.version ?? 1,
    target: q.target,
    options: g.public.options,
  };
}
export function begin(db, p, req, now, random) {
  const { game, pick, stake } = req;
  check(
    Object.hasOwn(games, game) && available(games[game]) && !p.active,
    "Game unavailable",
  );
  const g = games[game],
    practice = req.action === "practice";
  check(
    req.version === undefined || req.version === g.version,
    "Game updated. Refresh before playing.",
  );
  let target;
  if (practice) {
    check(g.public.ranking || g.public.practice);
    if (req.target) {
      check(g.public.ranking);
      const row = ranked(db, g).find((r) => r.key === req.target);
      check(
        row && row.score === req.score,
        "Score changed. Reopen the top 10.",
      );
      target = { score: row.score, alias: row.alias };
    }
  } else {
    check(
      !g.public.practiceOnly &&
        Number.isInteger(pick) &&
        g.public.options[pick],
    );
    fund(p, stake, g.public.name + " · " + g.public.options[pick], now);
  }
  delete p.last;
  const q = {
    id: randomUUID(),
    game,
    version: g.version,
    name: g.public.name,
    stake: practice ? 0 : stake,
    pick: practice ? 0 : pick,
    mult: practice ? 0 : g.public.returns[pick],
    practice,
    target,
  };
  const outcome = g.run(random, { now, practice, target });
  if (!g.input) return complete(p, q, outcome, now);
  check(
    outcome.state &&
      Number.isSafeInteger(outcome.duration) &&
      outcome.duration > 0,
  );
  p.active = { ...q, state: outcome.state, end: now + outcome.duration };
}
export function advance(p, req, now, random) {
  if (!p.active && p.last && p.last.id === req.round) {
    const last = p.last;
    delete p.last;
    return last;
  }
  const q = p.active;
  check(q && q.id === req.round, "Round unavailable");
  const g = rules(q),
    data = state(q, g);
  const finish = req.action === "finish" || now >= q.end;
  const outcome = finish
    ? g.finish(data, { now, expired: now >= q.end })
    : g.input(
        data,
        {
          type: req.action === "answer" ? "answer" : req.type,
          value: req.action === "answer" ? req.answer : req.value,
        },
        { now, random },
      );
  if (finish || outcome) return complete(p, q, outcome, now);
}

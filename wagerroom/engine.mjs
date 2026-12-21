import { economy, deadlines } from "./settings.mjs";
import { randomInt, randomUUID } from "node:crypto";
import { games, catalog } from "./engines/registry.mjs";
import { record, fund, pay } from "./engines/wallet.mjs";
import { check, rooms, sweep, visible, templates } from "./engines/rooms.mjs";
import pkg from "./package.json" with { type: "json" };
export const empty = () => ({ players: {}, rooms: [] });
export function tick(
  db,
  now = Date.now(),
  random = () => randomInt(1e9) / 1e9,
) {
  sweep(db, now, random);
  for (const p of Object.values(db.players)) {
    if (p.active && p.active.end + 2500 < now) {
      p.last = finish(p, p.active.answers, now);
    }
  }
}
function finish(p, answers, now) {
  const q = p.active;
  const result = pay(p, q, games[q.game].grade(q, answers), now);
  delete p.active;
  return result;
}
export function handle(
  db,
  id,
  req,
  now = Date.now(),
  random = () => randomInt(1e9) / 1e9,
) {
  tick(db, now, random);
  let p = db.players[id];
  if (!p) {
    p = db.players[id] = {
      name: "Guest",
      history: [],
      profit: 0,
      cash: 0,
      misses: 0,
      revision: 0,
    };
    record(p, "Welcome balance", economy.start, now);
  }
  let result;
  const { action, stake, pick, game } = req;
  if (action !== "state") {
    check(
      req.revision === p.revision,
      "Wallet changed. Refresh before trying again.",
    );
    p.revision++;
    if (action === "register") {
      check(
        !p.registered &&
          typeof req.name === "string" &&
          /^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(req.name),
        "Use 3–20 letters, numbers or underscores, starting with a letter",
      );
      check(
        !Object.values(db.players).some(
          (x) => x.name.toLowerCase() === req.name.toLowerCase(),
        ),
        "Name unavailable",
      );
      p.registered = true;
      p.name = req.name;
    } else if (action === "play") {
      check(Object.hasOwn(games, game) && !p.active);
      const g = games[game];
      check(Number.isInteger(pick) && g.options[pick]);
      const bet = {
        id: randomUUID(),
        game,
        name: g.name,
        stake,
        pick,
        mult: g.returns[pick],
      };
      fund(p, stake, g.name + " · " + g.options[pick], now);
      const outcome = g.run(random);
      if (g.grade)
        p.active = {
          ...bet,
          ...outcome,
          end: now + outcome.seconds * 1000,
          answers: [],
        };
      else result = pay(p, bet, outcome, now);
    } else if (action === "answer" || action === "finish") {
      if (!p.active && p.last) {
        result = p.last;
        delete p.last;
      } else {
        check(p.active && p.active.id === req.round);
        const q = p.active;
        if (action === "answer" && now <= q.end) {
          check(
            Number.isInteger(req.answer) &&
              req.answer >= 0 &&
              req.answer <= 999,
          );
          q.answers.push(req.answer);
        }
        if (
          action === "finish" ||
          now >= q.end ||
          q.answers.length === q.questions.length
        )
          result = finish(p, q.answers, now);
      }
    } else if (action === "daily") {
      check(!(p.daily > now), "Already collected");
      record(p, "Daily reward", economy.daily, now);
      p.daily = now + economy.dailyDelay;
    } else if (action === "refill") {
      check(
        p.cash === 0 &&
          !(p.refill > now) &&
          !p.active &&
          !db.rooms.some(
            (r) =>
              !r.closed &&
              (r.bets[id] || (r.players.includes(id) && r.kind === "PVP")),
          ),
      );
      record(p, "Emergency refill", economy.refill, now);
      p.refill = now + economy.refillDelay;
    } else rooms(db, id, p, req, now, randomUUID);
  }
  const q = p.active;
  return {
    version: pkg.version,
    now,
    catalog,
    templates,
    stakes: economy.stakes,
    economy,
    deadlines,
    result,
    player: {
      name: p.name,
      cash: p.cash,
      profit: p.profit,
      history: p.history.slice(0, 100),
      registered: p.registered,
      revision: p.revision,
      unlock: p.unlock,
      daily: p.daily,
      refill: p.refill,
      misses: p.misses,
    },
    active: q && {
      id: q.id,
      question: q.questions[q.answers.length][0],
      number: q.answers.length + 1,
      end: q.end,
      stake: q.stake,
    },
    rooms: visible(db, id, p, req.invite, now),
  };
}

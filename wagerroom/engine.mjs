import { signal } from "./platform/duels.mjs";
import platform from "./platform/index.mjs";
import {
  begin,
  advance,
  publicRound,
  boards,
  publish,
} from "./engines/rounds.mjs";
import { economy, deadlines } from "./settings.mjs";
import { randomInt, randomUUID } from "node:crypto";
import { currentCatalog } from "./engines/registry.mjs";
import { record } from "./engines/wallet.mjs";
import { check, rooms, sweep, visible, templates } from "./engines/rooms.mjs";
import pkg from "./package.json" with { type: "json" };
export const empty = () => ({ players: {}, rooms: [] });
export function tick(
  db,
  now = Date.now(),
  random = () => randomInt(1e9) / 1e9,
) {
  platform.tick(db, now);
  sweep(db, now, random);
  for (const p of Object.values(db.players)) {
    if (p.active && p.active.end + 2500 < now) {
      p.last = advance(
        p,
        { action: "finish", round: p.active.id },
        now,
        random,
      );
    }
  }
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
  if (req.action === "state" && req.signal)
    return signal(db, p, req.signal, now);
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
  const { action } = req;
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
          req.name.toLowerCase() !== "guest" &&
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
    } else if (action === "play" || action === "practice")
      result = begin(db, p, req, now, random);
    else if (["answer", "finish", "input"].includes(action))
      result = advance(p, req, now, random);
    else if (action === "publishScore") publish(db, p, req, now);
    else if (action === "withdrawScore") {
      for (const group of Object.values(db.boards ?? {}))
        for (const [version, rows] of Object.entries(group))
          group[version] = rows.filter((row) => row.key !== p.boardKey);
    } else if (action === "daily") {
      check(!(p.daily > now), "Already collected");
      record(p, "Daily reward", economy.daily, now);
      p.daily = now + economy.dailyDelay;
    } else if (action === "refill") {
      check(
        p.cash === 0 &&
          !p.ghost?.balance &&
          !p.ghost?.lock &&
          !(p.refill > now) &&
          !p.active &&
          !platform.holds({ db, id, p }).length,
      );
      record(p, "Emergency refill", economy.refill, now);
      p.refill = now + economy.refillDelay;
    } else if (!platform.dispatch({ db, id, p, req, now }))
      rooms(db, id, p, req, now, randomUUID);
  }

  return {
    version: pkg.version,
    platform: platform.read({ db, id, p, req, now }),
    holds: [
      ...platform.holds({ db, id, p }),
      ...(p.active?.stake
        ? [{ name: p.active.name, stake: p.active.stake, end: p.active.end }]
        : []),
    ],
    now,
    catalog: currentCatalog(),
    boards: boards(db, p),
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
    active: publicRound(p),
    rooms: visible(db, id, p, req.invite, now),
  };
}

import { economy, deadlines } from "../settings.mjs";
import { check, close } from "../engines/settlement.mjs";
import { record } from "../engines/wallet.mjs";
import { randomUUID } from "node:crypto";
const topics = [
  ["Which format would you watch?", "Head-to-head", "Tournament"],
  ["Which race would you pick?", "Quarter mile", "Full mile"],
  ["What matters more in a challenge?", "Speed", "Accuracy"],
  ["Which chart do you prefer?", "Line", "Candles"],
];
function create({ db, id, p, req, now }) {
  const topic = topics.find(([q]) => q === req.topic);
  check(topic && !(p.unlock > now), "Choose an available topic");
  p.unlock = now + deadlines.community;
  db.rooms.unshift({
    id: randomUUID(),
    kind: "Community",
    poll: true,
    name: topic[0],
    players: [id],
    names: topic.slice(1),
    end: p.unlock,
    bets: {},
    ballots: {},
    minimum: 3,
  });
  record(p, "Community contribution", economy.contribution, now);
}
function vote({ db, id, p, req, now }) {
  const r = db.rooms.find((r) => r.id === req.room);
  check(
    r?.poll &&
      p.unlock > now &&
      !r.closed &&
      now < r.end &&
      !r.players.includes(id) &&
      !r.bets[id] &&
      !Object.hasOwn(r.ballots, id) &&
      [0, 1].includes(req.pick),
    "You can vote or predict once, never both.",
  );
  r.ballots[id] = req.pick;
}
export function count(db, r, now) {
  const votes = Object.values(r.ballots),
    a = votes.filter((x) => x === 0).length,
    b = votes.length - a;
  const short = votes.length < r.minimum;
  const winner = short || a === b ? -1 : a > b ? 0 : 1;
  close(
    db,
    r,
    winner,
    (short
      ? "Too few votes · stakes returned"
      : a === b
        ? "Tie · stakes returned"
        : r.names[winner] + " won") +
      " · " +
      a +
      " to " +
      b,
    now,
  );
}
export default {
  id: "polls",
  actions: { createPoll: create, vote },
  read: () => topics,
};

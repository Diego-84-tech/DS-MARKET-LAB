import { check, close } from "../engines/settlement.mjs";
const trackers = [
  { id: "series", name: "Game by game", label: "Game winner", target: 3 },
  { id: "time", name: "Lowest time", label: "Time in seconds", lower: true },
  { id: "points", name: "Highest score", label: "Points", lower: false },
];
export function configure(req) {
  if (!req.tracker) return;
  const def = trackers.find((t) => t.id === req.tracker);
  check(def, "Choose a tracker");
  const title = typeof req.title === "string" && req.title.trim();
  check(
    typeof title === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9 .,'!?()-]{2,55}$/.test(title),
    "Use 3–56 characters and simple punctuation.",
  );
  return {
    name: title,
    tracker: { ...def, score: [0, 0], round: 1, proposals: [null, null] },
  };
}
function submit({ db, id, req, now }) {
  const r = db.rooms.find((r) => r.id === req.room);
  const seat = r?.players.indexOf(id),
    t = r?.tracker;
  check(
    t && !r.closed && seat >= 0 && r.players.length === 2 && now < r.end,
    "Match unavailable",
  );
  check(t.round === req.sequence, "Round changed. Refresh this match.");
  const value = req.values;
  if (t.target) check([0, 1].includes(value), "Select a winner");
  else
    check(
      Array.isArray(value) &&
        value.length === 2 &&
        value.every(
          (n) =>
            Number.isFinite(n) &&
            n >= 0 &&
            n <= 999999 &&
            Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6,
        ),
      "Enter both results with up to three decimal places",
    );
  r.lock = Math.min(r.lock, now);
  t.proposals[seat] = value;
  if (JSON.stringify(t.proposals[1 - seat]) !== JSON.stringify(value)) return;
  t.proposals = [null, null];
  t.round++;
  if (t.target) {
    t.score[value]++;
    if (t.score[value] < t.target) return;
    close(
      db,
      r,
      value,
      "Series · " + t.score.join(" – ") + " · " + r.names[value] + " won",
      now,
    );
  } else {
    t.score = value;
    const winner =
      value[0] === value[1] ? -1 : value[0] < value[1] === t.lower ? 0 : 1;
    close(
      db,
      r,
      winner,
      value.join(" / ") +
        " · " +
        (winner < 0 ? "Tie" : r.names[winner] + " won"),
      now,
    );
  }
}
export default {
  id: "contests",
  actions: { track: submit },
  read: () => trackers,
  holds: ({ db, id }) =>
    db.rooms
      .filter(
        (r) =>
          !r.closed &&
          (r.bets[id] || (r.kind === "PVP" && r.players.includes(id))),
      )
      .map((r) => ({
        name: r.name,
        stake: r.bets[id]?.stake ?? r.stake,
        end: r.end,
      })),
};

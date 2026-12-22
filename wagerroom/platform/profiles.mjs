import { stats } from "../engines/opponents.mjs";
import { ghost } from "../engines/ghosts.mjs";
import { randomBytes } from "node:crypto";
import { parts, price } from "../public/platform/parts.mjs";
import { record } from "../engines/wallet.mjs";
import { check } from "../engines/settlement.mjs";
function identity(db, p) {
  if (!p.publicId) {
    let id;
    do {
      id = "WR-" + randomBytes(5).toString("hex").toUpperCase();
    } while (Object.values(db.players).some((x) => x.publicId === id));
    p.publicId = id;
  }
  return p.publicId;
}
function save({ p, req, now }) {
  const face = {},
    items = [],
    labels = [];
  let cost = 0;
  for (const [key, list] of Object.entries(parts)) {
    const i = req.face?.[key];
    check(
      Number.isInteger(i) && i >= 0 && i < list.length,
      "Invalid avatar selection",
    );
    face[key] = i;
    const item = key + i;
    if (price(key, i) && !p.owned?.includes(item)) {
      cost += price(key, i);
      items.push(item);
      labels.push(list[i]);
    }
  }
  check(cost === req.cost, "Price changed. Review the selection.");
  if (cost) {
    record(p, "Avatar · " + labels.join(", "), -cost, now);
    (p.owned ??= []).push(...items);
  }
  p.face = face;
}
function summary(db, id, p) {
  const follow = { completed: 0, missed: 0, conflict: 0, waiting: 0 };
  const groups = {},
    formats = {};
  function add(group, outcome, table = groups) {
    const g = (table[group] ??= { wins: 0, losses: 0, draws: 0, forfeits: 0 });
    g[outcome]++;
  }
  for (const r of db.rooms) {
    if (!r.closed || r.players.length !== 2 || r.kind !== "PVP") continue;
    const seat = r.players.indexOf(id);
    if (seat < 0) continue;
    if (r.closed.abandoned) {
      const reported = (i) =>
        r.tracker
          ? r.tracker.proposals[i] != null
          : r.votes?.[r.players[i]] != null;
      follow[
        !reported(seat) ? "missed" : reported(1 - seat) ? "conflict" : "waiting"
      ]++;
      add("PVP", "forfeits");
    } else {
      follow.completed++;
      const outcome =
        r.closed.winner === -1
          ? "draws"
          : r.closed.winner === seat
            ? "wins"
            : "losses";
      add("PVP", outcome);
      add(r.tracker?.name ?? "Winner only", outcome, formats);
    }
  }
  let spent = 0,
    wagered = 0,
    returns = 0,
    gains = 0,
    complete = true;
  for (const h of p.history) {
    if (h.transfer) continue;
    if (h.amount < 0) {
      if (h.label.startsWith("Club dues · ")) continue;
      if (h.label.startsWith("Avatar · ")) spent -= h.amount;
      else wagered -= h.amount;
    }
    if (h.label === "Unmatched · stake returned") wagered -= h.amount;
    const suffix = h.label.match(/ · (Won|Lost|Tie)$/)?.[1];
    if (!suffix) continue;
    returns += h.amount;
    if (suffix === "Won") {
      // Older settlements did not persist net amounts. Never infer a multiplier.
      if (Number.isSafeInteger(h.net)) gains += h.net;
      else complete = false;
    }
    const group =
      h.activity ??
      (/^(Velocity|Momentum) · (Above|Below) /.test(h.label)
        ? "Markets"
        : ["Speed Math", "Midnight Drag Series", "10 Coin Flip"].find((name) =>
            h.label.startsWith(name + " · "),
          ));
    if (group && group !== "PVP")
      add(
        group,
        suffix === "Won" ? "wins" : suffix === "Lost" ? "losses" : "draws",
      );
  }
  return {
    code: identity(db, p),
    display: p.display,
    bio: p.bio,
    name: p.name,
    face: p.face,
    follow,
    groups,
    formats,
    cash: p.cash,
    spent,
    wagered,
    returns,
    profit: p.profit,
    gains: complete ? gains : null,
    losses: complete ? gains - p.profit : null,
    skills: p.skills,
    reaction:
      ghost(p).mode !== "Disabled" && p.runs?.["Quick Draw"]
        ? stats(p.runs["Quick Draw"])
        : null,
  };
}
function read({ db, id, p, req }) {
  for (const x of Object.values(db.players))
    if (x.registered && !x.publicId) identity(db, x);
  const own = summary(db, id, p);
  const query =
    typeof req.lookup === "string" ? req.lookup.trim().toUpperCase() : "";
  const found =
    query &&
    Object.entries(db.players).find(
      ([, x]) =>
        x.registered &&
        (x.name.toUpperCase() === query || x.publicId === query),
    );
  return {
    own,
    owned: p.owned ?? [],
    found: found ? summary(db, ...found) : null,
  };
}
export default {
  id: "profiles",
  read,
  actions: { saveAvatar: save, editProfile: edit },
};
function edit({ db, id, p, req }) {
  const { name, display = "", bio = "" } = req;
  check(
    typeof name === "string" &&
      /^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(name) &&
      name.toLowerCase() !== "guest",
    "Use 3–20 letters, numbers or underscores, starting with a letter.",
  );
  check(
    !Object.values(db.players).some(
      (x) => x !== p && x.name.toLowerCase() === name.toLowerCase(),
    ),
    "Name unavailable",
  );
  for (const [v, max] of [
    [display, 40],
    [bio, 140],
  ])
    check(
      typeof v === "string" && v.length <= max && !/[<>\x00-\x1f]/.test(v),
      "Check your name and bio.",
    );
  for (const room of db.rooms) {
    const seat = room.players.indexOf(id);
    if (room.kind === "PVP" && seat >= 0 && !room.closed)
      room.names[seat] = name;
  }
  p.name = name;
  p.registered = true;
  p.display = display.trim();
  p.bio = bio.trim();
}

import { portrait } from "./portrait.mjs";
const art = (
  n,
) => `<svg aria-hidden="true" class="art" viewBox="0 0 220 210"><defs>${[
  "#f7fffc #38ffad #07a46c #64ffd0",
  "#efeaff #a48eff #6550bf #ba9dff",
  "#414379 #17172e #050719 #27204d",
]
  .map(
    (cs, i) =>
      '<linearGradient x2="15%" y2="100%" id="g' +
      n +
      i +
      '">' +
      cs
        .split(" ")
        .map(
          (c, j) =>
            '<stop offset="' +
            [0, 0.45, 0.7, 1][j] +
            '" stop-color="' +
            c +
            '"/>',
        )
        .join("") +
      "</linearGradient>",
  )
  .join("")}</defs>
<g transform="rotate(-12 110 105)">${n ? `<path stroke="#aa8fff" stroke-width="7" d="M116 57V29"/><circle cx="116" cy="25" r="10" fill="url(#g11)"/><rect x="19" y="85" width="192" height="60" rx="19" fill="url(#g11)"/><rect x="36" y="48" width="158" height="132" rx="51" fill="#40328b"/><rect x="36" y="44" width="158" height="128" rx="51" fill="url(#g11)" stroke="#dfd4ff" stroke-width="2"/><rect x="46" y="64" width="134" height="88" rx="35" fill="url(#g12)" stroke="#b09eff" stroke-width="3"/><path d="M55 99Q60 74 82 74H143Q162 74 169 89Q93 85 55 119" fill="#eeeeff" opacity=".12"/><path d="M85 99V117M139 99V117" stroke="#7ffaff" stroke-width="15" stroke-linecap="round" style="filter:drop-shadow(0 0 7px cyan)"/><path d="M103 130Q111 136 120 130" stroke="#7ffaff" stroke-width="4" fill="none" stroke-linecap="round"/>` : `<path d="M120 7L42 119H94L67 202L178 83H121Z" fill="#50ffc1" opacity=".25"/>${[12, 8, 4, 0].map((t) => '<text x="14" y="' + (151 + t) + '" font-family="Arial" font-weight="1000" font-size="120" letter-spacing="-10" font-style="italic" stroke="' + (t ? "#024e3b" : "#baffda") + '" fill="' + (t ? "#03684f" : "url(#g00)") + '">VS</text>').join("")}`}</g></svg>`;
const banner = (n) =>
  `<article class="banner b${n}">${art(n)}<strong>${n ? "PVN" : "PVP"}</strong><div>${n ? "Player vs NPC" : "Player vs player"}</div><button data-go="${n ? "PVN" : "PVP"}">${n ? "Play an NPC" : "Play a person"} &nbsp;→</button></article>`;
import { shortcuts } from "../assets.mjs";
export const previews = [
  ["Color Sequence", "Memory duel · Prism", "▦", "#59dcba", "Color-Sequence"],
  ["Number Sequence", "Recall duel · Digit", "7", "#70afff", "Number-Sequence"],
];
const heading = (name, action = "") => "<h2>" + name + action + "</h2>";
const badge = (text, color = "#70afff") =>
  '<i aria-hidden="true" style="--h:' + color + '">' + text + "</i>";
function entry(title, detail, action, mark) {
  return (
    '<div class="entry">' +
    mark +
    '<div class="grow"><b>' +
    title +
    "</b><small>" +
    detail +
    "</small></div>" +
    action +
    "</div>"
  );
}
function group(content, fallback) {
  return (
    "<section>" +
    (content || '<p class="empty">' + fallback + "</p>") +
    "</section>"
  );
}
function roomCard(r, { timer, button, money }) {
  const waiting = r.names.length === 1;
  const names = r.names.map((n, i) =>
    button("player/" + (r.codes?.[i] ?? n), n, "player-link"),
  );
  const title = waiting ? names[0] + " • " + r.name : names.join(" vs ");
  const status = r.closed
    ? r.closed.detail
    : (waiting ? "" : r.name + " · ") +
      money(r.stake) +
      " each · " +
      timer(r.end);
  return entry(
    title,
    (r.private ? "Private · " : "") + status,
    button(
      "room/" + r.id,
      r.closed ? "Result" : r.mySeat >= 0 ? "Open" : waiting ? "Join" : "Watch",
    ),
    button(
      "player/" + (r.codes?.[0] ?? r.names[0]),
      portrait(r.faces?.[0]) +
        '<span class="sr-name">View ' +
        r.names[0] +
        "</span>",
      "player-link",
    ),
  );
}
export function selectRooms(rooms, tab = "explore", filter = "all") {
  return rooms
    .filter((r) => {
      if (r.kind !== "PVP") return false;
      if (tab === "mine") return r.mySeat >= 0 || !!r.ticket;
      if (tab === "invites")
        return r.private && !r.closed && r.names.length === 1;
      return (
        !r.private &&
        !r.closed &&
        (filter === "all" ||
          (filter === "open" ? r.names.length === 1 : r.names.length === 2))
      );
    })
    .sort((a, b) => Number(!!a.closed) - Number(!!b.closed));
}
export function lobby(ui) {
  const { s, button } = ui;
  const tiles = [...shortcuts];
  for (const [target, g] of Object.entries(s.catalog)) {
    if (g.shortcut) tiles.push({ ...g.shortcut, target });
    else if (g.hero)
      tiles.push({
        image: g.hero.image,
        title: g.hero.lines[0],
        order: 0,
        target,
      });
  }
  const jumps = tiles
    .sort((a, b) => a.order - b.order)
    .map((t) =>
      button(
        t.target,
        '<img alt="" src="' + t.image + '"><span>' + t.title + "</span>",
        "jump",
      ),
    )
    .join("");
  const rooms = selectRooms(s.rooms).slice(0, 3);
  return (
    '<div class="pair">' +
    banner(0) +
    banner(1) +
    "</div>" +
    heading("Jump in") +
    '<div class="tileset">' +
    jumps +
    "</div>" +
    heading("PVP rooms", button("PVP", "See all →", "link")) +
    group(
      rooms.map((r) => roomCard(r, ui)).join(""),
      "No public rooms yet. Create a challenge to get started.",
    )
  );
}
function feature(r, { button, timer }) {
  if (!r)
    return (
      '<div class="feature"><div class="caption">PLAYER VS PLAYER</div><strong>Start a matchup</strong><p>Open a public challenge or send a private invite.</p>' +
      button("create", "Create a challenge →") +
      "</div>"
    );
  const series = r.tracker?.target;
  const line = series ? r.tracker.score.join(" – ") : "VS";
  const side = (i) =>
    "<div>" +
    button(
      "player/" + (r.codes?.[i] ?? r.names[i]),
      portrait(r.faces?.[i]) + r.names[i],
      "player-link",
    ) +
    "</div>";
  return (
    '<div class="feature"><div class="caption">● LIVE · ' +
    (series ? "FIRST TO " + series + " · " : "") +
    timer(r.end) +
    "</div><strong>" +
    r.name +
    '</strong><div class="versus">' +
    side(0) +
    "<strong>" +
    line +
    "</strong>" +
    side(1) +
    "</div>" +
    button("room/" + r.id, r.mySeat >= 0 ? "Open match →" : "Watch match →") +
    "</div>"
  );
}
export function pvp(ui, tab, filter) {
  const { s, button } = ui;
  const tabs =
    '<div class="tabs">' +
    [
      ["explore", "Explore"],
      ["mine", "My matches"],
      ["invites", "Invites"],
    ]
      .map(([id, title]) =>
        button("tab/" + id, title, tab === id ? "current" : ""),
      )
      .join("") +
    "</div>";
  const rooms = selectRooms(s.rooms, tab, filter);
  const cards = (rs) => rs.map((r) => roomCard(r, ui)).join("");
  if (tab !== "explore")
    return (
      tabs +
      group(
        cards(rooms),
        tab === "mine"
          ? "Matches you enter or back will appear here."
          : "Your open private invitations appear here. To join a friend, open their invite link.",
      )
    );
  const live = rooms.filter((r) => r.names.length === 2);
  const open = rooms.filter((r) => r.names.length === 1);
  const filters =
    '<label class="filter">Show <select id="room-filter">' +
    [
      ["all", "All rooms"],
      ["open", "Open"],
      ["live", "Live"],
    ]
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (filter === k ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>";
  return (
    tabs +
    (filter === "open" ? "" : feature(live[0], ui)) +
    heading(filter === "live" ? "Live matches" : "Open challenges", filters) +
    (filter === "live"
      ? live.length
        ? ""
        : group("", "No live matches right now.")
      : group(cards(open), "No open challenges yet.")) +
    (live.length > 1
      ? (filter === "live" ? "" : heading("More live matches")) +
        group(cards(live.slice(1)))
      : "")
  );
}
export function pvn({ button, s }) {
  const state = s.platform?.flip;
  const h = state?.hand;
  const tier = state?.tiers[state.member?.id ?? 0];
  const range = tier
    ? tier.name +
      " · $" +
      (tier.stakes[0] / 100).toLocaleString() +
      "–$" +
      (tier.stakes.at(-1) / 100).toLocaleString()
    : "Public · $1–$20";
  return (
    '<p>Play against computer opponents with virtual stakes.</p><article class="banner b1 big">' +
    art(1) +
    '<div class="caption">FEATURED NPC</div><strong>Flip the Card</strong><div>Echo · ' +
    range +
    "</div>" +
    button(
      "table",
      h && (!h.status || h.status === "Tie") ? "Resume table →" : "Play now →",
    ) +
    "</article>" +
    group(
      entry(
        "Quick Draw",
        "Practice · NPC · ghost · live",
        button(
          "Quick Draw",
          s.platform?.duels?.match ? "Resume" : "Play",
          "primary",
        ),
        badge("✦", "#ffc06b"),
      ),
    ) +
    heading("Coming next") +
    group(
      previews
        .map(([name, detail, symbol, color], i) =>
          entry(
            name,
            detail,
            button("preview/" + i, "Preview"),
            badge(symbol, color),
          ),
        )
        .join(""),
    )
  );
}

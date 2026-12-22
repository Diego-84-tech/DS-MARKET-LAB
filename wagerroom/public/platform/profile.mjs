import { basic, parts, price } from "./parts.mjs";
import { portrait } from "./portrait.mjs";
const escapeText = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const percent = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "—");
const metric = (label, value) =>
  "<div><b>" + value + "</b><small>" + label + "</small></div>";
const bar = (label, value, total) =>
  '<div class="measure"><div class="line"><b>' +
  label +
  "</b><span>" +
  value +
  " / " +
  total +
  " · " +
  percent(value, total) +
  '</span></div><meter min="0" max="' +
  Math.max(total, 1) +
  '" value="' +
  value +
  '"></meter></div>';
const pair = (label, value) =>
  '<div class="line stat"><span>' + label + "</span><b>" + value + "</b></div>";
export const finder =
  '<form data-act="lookup" class="finder"><label>Find a player<input name="lookup" maxlength="20" placeholder="Username or player ID" required></label><button type="submit">Search</button></form>';
export function card(p, { button, money }, mine = false) {
  const f = p.follow,
    total = f.completed + f.missed + f.conflict + f.waiting;
  const g = p.groups.PVP ?? { wins: 0, losses: 0, draws: 0, forfeits: 0 };
  const groups = Object.entries(p.groups).sort(
    ([, a], [, b]) =>
      b.wins +
      b.losses +
      b.draws +
      b.forfeits -
      a.wins -
      a.losses -
      a.draws -
      a.forfeits,
  );
  const skills = p.skills ?? {};
  return `<div class="profile"><div class="identity">
${mine ? button("studio", portrait(p.face) + '<span aria-label="Edit portrait">✎</span>', "headshot") : portrait(p.face)}
<div class="person"><h2>${escapeText(p.display || p.name)}</h2>${p.display ? "<div>@" + p.name + "</div>" : ""}<small>Player ID · ${p.code}</small>
${p.bio ? "<p>" + escapeText(p.bio) + "</p>" : ""}
${mine ? '<div class="actions">' + button("edit", "Edit profile") + button("studio", p.face ? "Edit avatar" : "Create avatar", "primary") + "</div>" : ""}</div>
<div class="record"><h3>PVP record</h3><div class="metrics">${metric("Wins", g.wins) + metric("Losses", g.losses) + metric("Draws", g.draws) + metric("Forfeits", g.forfeits)}</div></div></div>
${p.reaction?.count ? '<div class="line stat"><span>Quick Draw · ' + p.reaction.best + " ms best · " + p.reaction.avg + " ms average</span>" + (!mine && p.reaction.count >= 5 ? button("challengeGhost/" + p.code, "Race ghost") : "") + "</div>" : ""}
<div class="reports"><section><h3>Follow-through</h3>
${total ? bar("Completed", f.completed, total) + pair("Missed a report", f.missed) + pair("Reported • opponent silent", f.waiting) + pair("Reports disagreed", f.conflict) + "<small>Only ended, matched competitions count. Both players forfeit unresolved matches. Simulations never count as player wins.</small>" : "<p>No completed or expired matchups yet.</p>"}
</section><section><h3>Results by activity</h3>
${groups.length ? '<div class="scores"><small>Activity</small><small>Won</small><small>Lost</small><small>Tied</small>' + groups.map(([name, r]) => "<b>" + escapeText(name) + "</b><span>" + r.wins + "</span><span>" + r.losses + "</span><span>" + r.draws + "</span>").join("") + "</div><small>Forfeits shown separately. Older wagers may lack activity labels.</small>" : "<p>Settled wagers and matches will appear here.</p>"}
${
  Object.keys(p.formats).length
    ? "<h4>PVP by format</h4>" +
      Object.entries(p.formats)
        .map(([k, r]) =>
          pair(k, r.wins + "W · " + r.losses + "L · " + r.draws + "D"),
        )
        .join("")
    : ""
}
${skills.bestMath != null ? bar("Best Speed Math", skills.bestMath, 100) : ""}
</section><section><h3>Virtual money</h3>${pair("Available", money(p.cash)) + pair("Wagered", money(p.wagered)) + pair("Returned incl. stakes", money(p.returns)) + (p.gains == null ? "" : pair("Won above stake", money(p.gains)) + pair("Lost incl. forfeits", money(p.losses))) + pair("Betting profit / loss", money(p.profit)) + pair("Avatar purchases", money(p.spent))}<small>${p.gains == null ? "Older wins lack a separate stake breakdown. " : ""}Wagered includes open stakes. Rewards and purchases are excluded from betting results.</small></section>
${mine ? "<section><h3>Player search</h3>" + finder + "<p>Once you choose a username, other players can see your profile and totals. Only you can view individual wagers in Wallet.</p>" + button("me", "View public profile") + "</section>" : ""}</div></div>`;
}
export function personal(ui) {
  const p = ui.s.platform.profiles.own;
  return (
    card(p, ui, true) +
    '<p class="guest-note">Guest profile on this browser · Clearing cookies or letting the 30-day session expire can remove access.</p>'
  );
}
export function editForm(ui) {
  const p = ui.s.platform.profiles.own;
  let phone = "";
  try {
    phone = localStorage.getItem(p.code + ":phone") ?? "";
  } catch {}
  return ui.form(
    "editProfile",
    `<label>Username<input name="name" autocomplete="off" value="${ui.s.player.registered ? p.name : ""}" minlength="3" maxlength="20" required placeholder="Choose a username"></label><label>Display name · optional<input name="display" value="${escapeText(p.display)}" maxlength="40" placeholder="Your public name"></label><label>Bio · optional<input name="bio" maxlength="140" placeholder="A little about you" value="${escapeText(p.bio)}"></label><label>Phone · optional, this device only<input type="tel" value="${escapeText(phone)}" id="local-phone" maxlength="32" placeholder="Your phone number"></label><small>Anyone using this browser profile can see the phone number. It stays off the server. Your name, bio and game totals are public.</small>`,
    "Save profile",
  );
}
export function studio(ui, draft, key) {
  const owned = ui.s.platform.profiles.owned;
  const costOf = (k, i) => (owned.includes(k + i) ? 0 : price(k, i));
  const total = Object.keys(parts).reduce(
    (sum, k) => sum + costOf(k, draft[k]),
    0,
  );
  return {
    total,
    html: `<div class="studio"><div class="mirror">${portrait(draft)}<b>${parts[key][draft[key]]}</b><small>Virtual balance · ${ui.money(ui.s.player.cash)}</small><small>${
      Object.keys(parts)
        .filter((k) => costOf(k, draft[k]))
        .map((k) => parts[k][draft[k]] + " " + ui.money(costOf(k, draft[k])))
        .join(" · ") || "Free and owned styles"
    }</small></div>
 <div class="wardrobe"><div class="categories">${Object.keys(parts)
   .map((k) => ui.button("part/" + k, k, key === k ? "chosen" : ""))
   .join("")}</div>
 <div class="styles">${parts[key].map((name, i) => ui.button("style/" + i, portrait({ ...draft, [key]: i }) + name + "<small>" + (costOf(key, i) ? ui.money(costOf(key, i)) : price(key, i) ? "Owned" : "Free") + "</small>", draft[key] === i ? "chosen" : "")).join("")}</div>
 </div></div><div class="checkout">${ui.button("resetFace", "Reset") + ui.button("wear", total ? "Buy & equip · " + ui.money(total) : "Save avatar", "primary")}</div>`,
  };
}
export function startFace(ui) {
  return { ...(ui.s.platform.profiles.own.face ?? basic) };
}

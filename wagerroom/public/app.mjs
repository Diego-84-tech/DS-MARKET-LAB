import { outcome } from "./results.mjs";
import { clubs, tables } from "./directory.mjs";
import { art, paths, shortcuts } from "./assets.mjs";
const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  phone = matchMedia("(max-width:760px)");
const money = (c) =>
  (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const button = (go, t = go, cls = "") =>
  `<button type="button" data-go="${go}" class="${cls}">${t}</button>`;
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const row = (title, sub, end = "", ico = "") =>
  `<div class="row">${ico}<div class="grow"><b>${title}</b><small>${sub}</small></div>${end}</div>`;
const list = (s) => '<div class="list">' + s + "</div>";
const warning =
  "If both competitors do not confirm the same winner by the deadline, both forfeit. A random simulation settles spectator bets only.";
const invite = new URL(location.href).searchParams.get("invite");
let s,
  page = invite ? "PVP" : "Home",
  busy = false,
  offset = 0,
  animation;
const now = () => Date.now() + offset;
function err(message) {
  const e = modal.open ? $(".error") : $("[role=alert]");
  e.textContent = message;
  e.hidden = false;
  setTimeout(() => {
    e.hidden = true;
  }, 5000);
}
async function request(action = "state", data = {}) {
  const res = await fetch("/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      revision: s?.player.revision,
      invite,
      ...data,
    }),
  });
  const reply = await res.json();
  if (!res.ok) throw Error(reply.error);
  s = reply;
  offset = s.now - Date.now();
}
function popup(title, content) {
  clearTimeout(animation);
  modal.innerHTML = `<div class="heading"><h2>${title}</h2>${button("close", "×")}</div><div class="stack">${content}<div class="error" role="status" hidden></div></div>`;
  if (!modal.open) {
    modal.classList.remove("racing");
    modal.showModal();
  }
  modal.scrollTop = 0;
}
function nav() {
  const items = phone.matches
    ? ["Home", "Markets", "PVP", "Casino", "More"]
    : ["Home", "Markets", "PVP", "Community", "Casino", "Clubs", "Wallet"];
  $("nav").innerHTML = items
    .map((k) =>
      button(
        k,
        icon(k) + k,
        k === page || (k === "More" && !items.includes(page))
          ? "active"
          : k === "Clubs"
            ? "gold"
            : "",
      ),
    )
    .join("");
}
phone.onchange = nav;
const action = (text) =>
  '<button type="submit" class="primary">' + text + "</button>";
const stake = () =>
  '<label>Virtual stake<select name="stake">' +
  s.stakes
    .map(
      (c) =>
        `<option value="${c}" ${c === s.stakes[Math.min(2, s.stakes.length - 1)] ? "selected" : ""}>${money(c)}</option>`,
    )
    .join("") +
  "</select></label>";
const view = (id) => button(id, "View room", "primary");
const timer = (end) => `<span data-time="${end}"></span>`;
function tick() {
  document.querySelectorAll("[data-time]").forEach((e) => {
    const sec = Math.max(0, Math.ceil((+e.dataset.time - now()) / 1000));
    e.textContent =
      Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  });
  if (s?.active && now() >= s.active.end && !busy)
    send("finish", { round: s.active.id });
}
const roomRows = (filter) =>
  s.rooms
    .filter(filter)
    .map((r) =>
      row(
        r.kind === "PVP" ? r.names.join(" vs ") : r.name,
        (r.kind === "PVP" ? r.name + " · " : "") +
          (r.closed
            ? r.closed.detail
            : r.names.length === 1
              ? "Open invite · " + timer(r.end)
              : timer(r.end)),
        view("room/" + r.id),
        icon(r.kind),
      ),
    )
    .join("");
function markets() {
  return list(
    roomRows((r) => !r.closed && r.kind === "PVP") +
      Object.keys(s.catalog)
        .map((k) =>
          row(
            s.catalog[k].name,
            s.catalog[k].type,
            view(k),
            icon(k === "math" ? "Markets" : "Casino"),
          ),
        )
        .join(""),
  );
}
function render() {
  const p = s.player;
  $(".cash").textContent = money(p.cash);
  $(".avatar").textContent = p.name[0].toUpperCase();
  nav();
  let extra = button("create", "＋ Create PVP"),
    body = "";
  if (page === "Home") {
    body = `<section class="hero"><img src="${art.race}" alt=""><span class="tag">Engine generated</span><h2>Midnight Drag<br>Series</h2><div class="muted">Quarter mile · Race on demand</div>${button("race", "View race", "primary")}</section>
 <h2>Jump in</h2><div class="tiles">${shortcuts.map(([img, target, t]) => button(target, `<img src="${art[img]}" alt="">${t}`, "tile")).join("")}</div><h2>Open rooms</h2>${markets()}`;
  } else if (page === "Markets") body = markets();
  else if (page === "PVP") {
    body =
      "<p>" +
      warning +
      "</p><h2>Competitions</h2>" +
      list(
        roomRows((r) => r.kind === "PVP") ||
          row(
            "No matches yet",
            "Create a public challenge or invite a friend.",
          ),
      );
  } else if (page === "Community") {
    extra = "";
    body =
      p.unlock > now()
        ? "<p>Access expires in " +
          timer(p.unlock) +
          ". Your own answer is off limits for betting.</p><h2>Secret numbers</h2>" +
          list(roomRows((r) => r.kind === "Community"))
        : `<form data-act="contribute" class="box"><h3>Give one, play many</h3><p>Pick a secret number to create a ${s.deadlines.community / 60000}-minute room. Other players predict which half it falls in. Earn ${money(s.economy.contribution)} and unlock this session.</p><label>Secret number<input required type="number" name="number" min="1" max="100" placeholder="1 to 100"></label>${action("Submit & enter")}</form>`;
  } else if (page === "Wallet") {
    extra = button("Profile");
    body = `<div class="box stack"><div class="line"><div>Available<div class="num good">${money(p.cash)}</div></div><div>Betting P&amp;L<div class="num">${money(p.profit)}</div></div></div><p>Virtual dollars only. Rewards are excluded from betting profit.</p>${p.daily > now() ? "Daily reward in " + timer(p.daily) : button("daily", "Claim daily " + money(s.economy.daily), "primary")}${!p.cash && !(p.refill > now()) ? button("refill", "Emergency " + money(s.economy.refill) + " refill") : ""}</div><h2>Activity</h2>${list(p.history.map((h) => row(h.label, new Date(h.now).toLocaleString() + " · Balance " + money(h.balance) + (h.detail ? "<br>" + h.detail : ""), '<strong class="' + (h.amount > 0 ? "good" : "") + '">' + money(h.amount) + "</strong>")).join(""))}`;
  } else if (page === "Profile") {
    extra = button("Wallet");
    body = `<div class="box stack"><h3>${p.name}</h3><p>Development profile linked to this browser for 30 days. Clearing cookies loses access. Virtual funds have no cash value.</p>${p.registered ? "PVP forfeitures · " + p.misses : registration()}</div>`;
  } else if (page === "Clubs") {
    extra = "";
    body =
      "<p>Preview · Memberships require both minimum wealth and monthly virtual dues. Enrollment is closed during development.</p><h2>Club directory</h2>" +
      list(
        clubs
          .map(([name, minimum, dues]) =>
            row(
              name,
              money(minimum * 100) + " minimum",
              money(dues * 100) + "/mo",
              icon("Clubs"),
            ),
          )
          .join(""),
      );
  } else if (page === "Casino") {
    extra = "";
    body =
      '<div class="hero"><img src="' +
      art.poker +
      '" alt=""><span class="tag">Table preview</span><h2>Texas Hold’em</h2><p>Tables in development</p></div><h2>Table directory</h2>' +
      list(
        tables
          .map(([name, buy, blinds]) =>
            row(name, "Blinds " + blinds, money(buy * 100) + " buy-in"),
          )
          .join(""),
      );
  }
  $("main").innerHTML =
    '<div class="heading"><h1>' +
    (page === "Home" ? "Lobby" : page) +
    "</h1>" +
    extra +
    "</div>" +
    body +
    "<footer>WagerRoom v" +
    s.version +
    " · Development · Virtual money only</footer>";
  tick();
}
function registration() {
  return (
    '<form data-act="register"><label>Player name<input name="name" maxlength="20" minlength="3" required placeholder="Choose a player name" autocomplete="off"></label>' +
    action("Register on this browser") +
    "</form>"
  );
}
function options(names, returns) {
  return names
    .map(
      (name, i) =>
        `<label><input type="radio" name="pick" value="${i}" required ${names.length === 1 ? "checked" : ""}>${name} ${returns ? " · " + returns[i] + "×" : ""}</label>`,
    )
    .join("");
}
function form(act, body, submit) {
  return `<form data-act="${act}">${body}${action(submit)}</form>`;
}
function create() {
  popup(
    "Create PVP",
    `<p>${warning} Unmatched offers expire after ${s.deadlines.invite / 60000} minutes and return your stake.</p>` +
      form(
        "create",
        `<label>Competition<select name="name">${s.templates.map((t) => "<option>" + t + "</option>").join("")}</select></label><label>Time to confirm after joining<select name="minutes">${s.deadlines.matchMinutes.map((t) => '<option value="' + t + '">' + t + " minutes</option>").join("")}</select></label>${stake()}<label class="row"><input type="checkbox" name="private">Private invite only</label>`,
        "Create & lock stake",
      ),
  );
}
function room(id) {
  const r = s.rooms.find((r) => r.id === id);
  if (!r) return err("Room unavailable");
  const pvp = r.kind === "PVP";
  let body = r.closed
    ? "<p>" + r.closed.detail + "</p>"
    : "<p>Time remaining · " + timer(r.end) + "</p>";
  if (pvp)
    body +=
      "<h3>" +
      r.names.join(" vs ") +
      " · " +
      money(r.stake) +
      " each</h3><p>" +
      warning +
      "</p>";
  if (!r.closed) {
    const ref = '<input type="hidden" name="room" value="' + r.id + '">';
    if (r.mySeat < 0 && !s.player.registered) body += registration();
    else if (pvp && r.names.length === 1)
      body +=
        r.mySeat === 0
          ? "<p>Waiting for an opponent. Unmatched stakes are returned.</p>" +
            button("share/" + id, "Copy invite link")
          : form("join", ref, "Join for " + money(r.stake));
    else if (r.mySeat >= 0)
      body += pvp
        ? (r.reported != null
            ? "<p>Reported " +
              r.names[r.reported] +
              ". Waiting for agreement.</p>"
            : "") + form("report", ref + options(r.names), "Confirm winner")
        : "<p>You created this room. Other players can bet here.</p>";
    else if (r.ticket)
      body +=
        "<p>Your pick · " +
        r.names[r.ticket.pick] +
        " · " +
        money(r.ticket.stake) +
        "</p>";
    else if (pvp && now() >= r.lock) body += "Spectator betting closed";
    else
      body +=
        (pvp
          ? "<p>Betting closes in " + timer(r.lock) + " or at first report.</p>"
          : "<p>Which range contains the hidden number?</p>") +
        form(
          "spectate",
          ref + options(r.names, [2, 2]) + stake(),
          "Place virtual bet",
        );
  }
  popup(r.name, body);
  tick();
}
function quiz() {
  const q = s.active;
  popup(
    "Speed Math",
    '<div class="line"><b>Question ' +
      q.number +
      " / 100</b>" +
      timer(q.end) +
      '</div><h2 class="center math">' +
      q.question +
      "</h2>" +
      form(
        "answer",
        '<input name="answer" required type="number" min="0" max="999" inputmode="numeric" aria-label="Answer" placeholder="Your answer">',
        "Submit answer",
      ) +
      button("finish", "Finish now"),
  );
  $("dialog input").focus();
}
let resume;
async function send(act, data = {}) {
  if (busy) return;
  busy = true;
  try {
    await request(act, data);
    if (!s.result?.lanes) render();
    if (s.active) quiz();
    else if (s.result)
      animation = outcome(s.result, { s, money, button, popup, modal, render });
    else if (act === "register" && resume) {
      const next = resume;
      resume = null;
      busy = false;
      go(next);
    } else if (
      act === "create" ||
      act === "join" ||
      act === "report" ||
      act === "spectate"
    ) {
      modal.close();
      const r =
        act === "create"
          ? s.rooms.find((r) => r.mySeat === 0 && !r.closed)
          : s.rooms.find((r) => r.id === data.room);
      if (r) {
        if (r.kind === "PVP") page = "PVP";
        render();
        room(r.id);
      }
    } else modal.close();
  } catch (e) {
    err(e.message);
    if (!s) $("main").innerHTML = button("retry", "Retry connection");
  } finally {
    busy = false;
  }
}
function go(k) {
  if (k === "retry") return send("state");
  if (!s || busy) return;
  if (s.active)
    return k === "finish" ? send("finish", { round: s.active.id }) : quiz();
  modal.close();
  resume = null;
  if (k === "close") {
    render();
    return;
  }
  if (k === "More")
    return popup(
      "More",
      ["Community", "Clubs", "Wallet", "Profile"]
        .map((n) => button(n))
        .join(""),
    );
  if (k === "create" || k.startsWith("room/")) {
    if (!s.player.registered) resume = k;
    if (k === "create")
      return resume ? popup("Register for PVP", registration()) : create();
    return room(k.slice(5));
  }
  if (k.startsWith("share/"))
    return navigator.clipboard
      .writeText(location.origin + "/?invite=" + k.slice(6))
      .then(() =>
        popup("Invite copied", "Share this link with the other player."),
      )
      .catch(() => err("Clipboard unavailable"));
  if (k === "daily" || k === "refill") return send(k);
  if (Object.hasOwn(s.catalog, k)) {
    const g = s.catalog[k];
    return popup(
      g.name,
      `<p>${g.type} · ${g.rules}</p>${g.stats ? g.stats.map((v, i) => "<small>" + g.options[i] + " · " + v + "</small>").join("") : ""}` +
        form(
          "play",
          `<input type="hidden" name="game" value="${k}">${options(g.options, g.returns)}${stake()}<small>Multiplier includes your stake. Virtual money only.</small>`,
          "Place bet & start",
        ),
    );
  }
  page = k;
  render();
  window.scrollTo(0, 0);
}
document.onclick = (e) => {
  const btn = e.target.closest("[data-go]");
  if (btn) go(btn.dataset.go);
};
document.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  for (const k of ["stake", "minutes", "answer", "pick", "number"])
    if (k in data) data[k] = Number(data[k]);
  if (s.active) data.round = s.active.id;
  send(e.target.dataset.act, data);
};
modal.oncancel = (e) => {
  if (s?.active) e.preventDefault();
};
modal.onclose = () => {
  if (!modal.open) {
    clearTimeout(animation);
    if (modal.classList.contains("racing")) render();
    modal.classList.remove("racing");
  }
};
setInterval(tick, 250);
setInterval(async () => {
  if (!s || busy || modal.open || s.active || document.hidden || $("main form"))
    return;
  busy = true;
  try {
    await request();
    render();
  } catch {
    err("Connection lost. Retrying…");
  } finally {
    busy = false;
  }
}, 8000);
await send("state");
if (invite && s?.rooms.some((r) => r.id === invite) && !s.active)
  go("room/" + invite);

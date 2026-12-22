import { portrait } from "./platform/portrait.mjs";
import {
  personal,
  card,
  editForm,
  studio,
  startFace,
} from "./platform/profile.mjs";
let draft,
  part = "Head",
  backRoom;
function showStudio() {
  popup("Avatar Studio", studio(ui(), draft, part).html);
}
import { overview, ticketForm, activity } from "./platform/markets.mjs";
import {
  picker,
  tracker,
  scoreboard,
  pollForm,
  poll,
} from "./platform/competition.mjs";
import { importPanel, inspectFile } from "./platform/sources.mjs";
let indexId = "velocity",
  chartMode = "line";
import views from "./generated/_views.mjs";
import { leaderboard, challenge } from "./boards.mjs";
import { outcome } from "./results.mjs";
import { table, routeFlip, clubsView } from "./platform/flip.mjs";
import { duelView, ghostView, routeDuel, bindDuel } from "./platform/duels.mjs";
import { tables } from "./directory.mjs";
import { lobby, pvp, pvn, previews } from "./platform/lobby.mjs";
let roomTab = "explore",
  roomFilter = "all";
import { art, paths } from "./assets.mjs";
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
  "Once matched, both competitors forfeit if they fail to agree on the required results by the deadline. A random simulation settles spectator bets only.";
const invite = new URL(location.href).searchParams.get("invite");
let s,
  page = invite ? "PVP" : "Home",
  busy = false,
  offset = 0,
  cleanup;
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
      chart: page === "Markets" ? indexId : undefined,
      ...data,
    }),
  });
  const reply = await res.json();
  if (!res.ok) throw Error(reply.error);
  s = reply;
  offset = s.now - Date.now();
}
function popup(title, content) {
  dispose();
  modal.innerHTML = `<div class="heading"><h2>${title}</h2>${button("close", "×")}</div><div class="stack">${content}<div class="error" role="status" hidden></div></div>`;
  if (!modal.open) {
    modal.showModal();
  }
  modal.scrollTop = 0;
}
function nav() {
  const items = phone.matches
    ? ["Home", "PVP", "PVN", "Markets", "More"]
    : [
        "Home",
        "PVP",
        "PVN",
        "Markets",
        "Community",
        "Casino",
        "Clubs",
        "Wallet",
      ];
  $("nav").innerHTML = items
    .map((k) =>
      button(
        k,
        icon(k) + k,
        k === page ||
          (["Flip the Card", "Quick Draw"].includes(page)
            ? k === "PVN"
            : k === "More" && !items.includes(page))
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
        r.kind === "PVP"
          ? r.names
              .map((name, i) =>
                button("player/" + r.codes[i], name, "player-link"),
              )
              .join(" vs ")
          : r.name,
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
            icon(s.catalog[k].icon || "Markets"),
          ),
        )
        .join(""),
  );
}
function render() {
  const p = s.player;
  $(".cash").textContent = money(p.cash);
  $(".avatar").innerHTML = portrait(s.platform.profiles.own.face);
  nav();
  let extra = button("create", "＋ Create PVP"),
    body = "";
  if (page === "Home") {
    body =
      (s.platform.duels.ghost.unread
        ? button(
            "My ghost",
            "While you were away · " +
              s.platform.duels.ghost.unread +
              (s.platform.duels.ghost.unread === 1
                ? " ghost match"
                : " ghost matches"),
            "full",
          )
        : "") + lobby(ui());
  } else if (page === "Markets") {
    body =
      '<div id="indices">' +
      overview(ui(), indexId, chartMode) +
      "</div>" +
      importPanel() +
      '<h2>Open rooms</h2><div id="roomlist">' +
      markets() +
      "</div>";
  } else if (page === "PVP") {
    extra = button("create", "＋ Create", "primary");
    body = pvp(ui(), roomTab, roomFilter);
  } else if (page === "PVN") {
    extra = icon("PVN");
    body = pvn(ui());
  } else if (page === "Community") {
    extra = "";
    body =
      p.unlock > now()
        ? "<p>Access expires in " +
          timer(p.unlock) +
          ". Your own answer is off limits for betting.</p><h2>Secret numbers</h2>" +
          list(
            roomRows((r) => r.kind === "Community" && !r.poll) ||
              row(
                "No number rooms",
                "Secret numbers from other players appear here.",
              ),
          ) +
          "<h2>Community votes</h2>" +
          list(
            roomRows((r) => r.poll) ||
              row(
                "No active votes",
                "A player can start a poll when entering Community.",
              ),
          )
        : `<form data-act="contribute" class="box"><h3>Give one, play many</h3><p>Pick a secret number to create a ${s.deadlines.community / 60000}-minute room. Other players predict which half it falls in. Earn ${money(s.economy.contribution)} and unlock this session.</p><label>Secret number<input required type="number" name="number" min="1" max="100" placeholder="1 to 100"></label>${action("Submit & enter")}</form>` +
          pollForm(ui());
  } else if (page === "Wallet") {
    extra = button("Profile");
    body =
      button(
        "My ghost",
        "Ghost wallet · " + money(s.platform.duels.ghost.balance),
        "full",
      ) +
      `<div class="box stack"><div class="line"><div>Available<div class="num good">${money(p.cash)}</div></div><div>Betting P&amp;L<div class="num">${money(p.profit)}</div></div></div><p>Virtual dollars only. Rewards are excluded from betting profit.</p>${p.daily > now() ? "Daily reward in " + timer(p.daily) : button("daily", "Claim daily " + money(s.economy.daily), "primary")}${!p.cash && !s.platform.duels.ghost.balance && !s.platform.duels.ghost.lock && !s.holds.length && !(p.refill > now()) ? button("refill", "Emergency " + money(s.economy.refill) + " refill") : ""}</div>${activity(ui())}<h2>Activity</h2>${list(p.history.map((h) => row(h.label, new Date(h.now).toLocaleString() + " · Balance " + money(h.balance) + (h.detail ? "<br>" + h.detail : ""), '<strong class="' + (h.amount > 0 ? "good" : "") + '">' + money(h.amount) + "</strong>")).join(""))}`;
  } else if (page === "Profile") {
    extra = button("Wallet");
    body =
      button(
        "My ghost",
        "My ghost · " +
          s.platform.duels.ghost.mode +
          " · " +
          money(s.platform.duels.ghost.balance),
        "full",
      ) + personal(ui());
  } else if (page === "My ghost") {
    extra = button("Profile");
    body = ghostView(ui());
  } else if (page === "Quick Draw") {
    extra = button("PVN", "Leave");
    body = duelView(ui());
  } else if (page === "Clubs") {
    extra = "";
    body = clubsView(ui());
  } else if (page === "Flip the Card") {
    extra = button("PVN", "Leave");
    body = table(ui());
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
  const rail = $(".tileset")?.scrollLeft ?? 0;
  $("main").classList.toggle("rooms", ["Home", "PVP", "PVN"].includes(page));
  $("main").innerHTML =
    '<div class="heading"><h1>' +
    (page === "Home"
      ? "Lobby"
      : ["PVP", "PVN"].includes(page)
        ? page + " rooms"
        : page) +
    "</h1>" +
    extra +
    "</div>" +
    body +
    "<footer>WagerRoom v" +
    s.version +
    " · Development · Virtual money only</footer>";
  if (page === "Quick Draw") {
    dispose();
    cleanup = bindDuel(ui(), send);
  }
  if ($(".tileset")) $(".tileset").scrollLeft = rail;
  tick();
}
function registration() {
  return (
    '<p>Choose your public username. Your avatar, record and virtual totals are visible to other players.</p><form data-act="register"><label>Player name<input name="name" maxlength="20" minlength="3" required placeholder="Choose a player name" autocomplete="off"></label>' +
    action("Save name & continue") +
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
        `${picker(s)}<label id="preset">Competition<select name="name">${s.templates.map((t) => "<option>" + t + "</option>").join("")}</select></label><label>Time to confirm after joining<select name="minutes">${s.deadlines.matchMinutes.map((t) => '<option value="' + t + '">' + t + " minutes</option>").join("")}</select></label>${stake()}<label class="row"><input type="checkbox" name="private">Private invite only</label>`,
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
      r.names
        .map((name, i) => button("player/" + r.codes[i], name, "player-link"))
        .join(" vs ") +
      " · " +
      money(r.stake) +
      " each</h3><p>" +
      warning +
      "</p>";
  body += scoreboard(r);
  if (!r.closed) {
    const ref = '<input type="hidden" name="room" value="' + r.id + '">';
    if (r.mySeat < 0 && !s.player.registered)
      body += button("setup/" + id, "Set up my profile", "primary");
    else if (pvp && r.names.length === 1)
      body +=
        r.mySeat === 0
          ? "<p>Waiting for an opponent. Unmatched stakes are returned.</p>" +
            button("share/" + id, "Copy invite link")
          : form("join", ref, "Join for " + money(r.stake));
    else if (r.tracker && r.mySeat >= 0) body += tracker(r, ref, ui());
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
    else if (r.poll) body += poll(r, ref, ui());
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
  if (!r.closed) body += button("refresh/" + r.id, "Refresh room");
  popup(r.name, body);
  tick();
}
function dispose() {
  const fn = cleanup;
  cleanup = null;
  if (typeof fn === "function") fn();
}
const ui = () => ({
  s,
  popup,
  button,
  modal,
  render,
  timer,
  form,
  money,
  stake,
  options,
  row,
  list,
  sendInput: (type, value) =>
    send("input", { round: s.active.id, type, value }),
});
function showActive() {
  dispose();
  cleanup = views[s.active.game].active(s.active, ui());
  tick();
}
let resume;
let pendingNavigation;
function releaseNavigation() {
  busy = false;
  const next = pendingNavigation;
  pendingNavigation = undefined;
  if (next) go(next);
}
async function send(act, data = {}) {
  if (busy) return;
  busy = true;
  const pending = act.startsWith("flip")
    ? [
        ...document.querySelectorAll(
          ".betbox button:not([data-go=PVN]),[data-go=table]",
        ),
      ]
    : [];
  for (const el of pending) el.disabled = true;
  if (pending.length) {
    const message = document.createElement("div");
    message.setAttribute("role", "status");
    message.className = "deal-pending";
    message.textContent = act === "flipDeal" ? "Dealing…" : "Settling hand…";
    $("main").prepend(message);
  }
  try {
    const phone = act === "editProfile" ? $("#local-phone")?.value : null;
    await request(["lookup", "refresh"].includes(act) ? "state" : act, data);
    if (phone != null) {
      try {
        const k = s.platform.profiles.own.code + ":phone";
        if (phone.trim()) localStorage.setItem(k, phone.trim());
        else localStorage.removeItem(k);
      } catch {
        render();
        return popup(
          "Profile saved",
          "<p>This browser could not save your phone number.</p>" +
            button("close", "Done"),
        );
      }
    }
    if (act === "duelStart" || act === "duelTap") window.scrollTo(0, 0);
    if (act === "lookup") {
      const profile = s.platform.profiles.found;
      const back = backRoom ? button("room/" + backRoom, "Back to room") : "";
      return popup(
        "Player profile",
        back +
          (profile
            ? card(profile, ui())
            : "<p>No player found. Try an exact username or player ID.</p>"),
      );
    }
    if (act.startsWith("flip")) {
      page = "Flip the Card";
      window.scrollTo(0, 0);
    }
    if (s.result) dispose();
    const view = views[s.result?.game];
    if (!view?.delayBalance) render();
    if (act === "flipWager" && s.platform.flip.hand.status !== "Tie") {
      const hand = s.platform.flip.hand.id;
      const next = setTimeout(() => {
        if (page === "Flip the Card" && s.platform.flip.hand?.id === hand)
          go("nextFlip");
      }, 2100);
      cleanup = () => clearTimeout(next);
    }
    if (s.active) showActive();
    else if (s.result) cleanup = outcome(s.result, view, ui());
    else if (act === "publishScore" || act === "withdrawScore")
      leaderboard(data.game, ui());
    else if (act === "register" && resume) {
      const next = resume;
      resume = null;
      busy = false;
      go(next);
    } else if (
      act === "create" ||
      ["track", "vote", "refresh"].includes(act) ||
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
        if (r.kind === "PVP") {
          page = "PVP";
          if (act === "create" || act === "join" || r.closed)
            roomTab =
              r.private && !r.closed && r.names.length === 1
                ? "invites"
                : "mine";
        }
        render();
        room(r.id);
      }
    } else if (act === "openPosition") {
      const ticket = s.platform.markets.tickets.find(
        (t) => t.source.id === data.symbol,
      );
      popup(
        "Prediction locked",
        "<b>" +
          ticket.name +
          "</b><p>" +
          money(ticket.stake) +
          " held · Closes in " +
          timer(ticket.end) +
          "</p>" +
          button("close", "Done", "primary"),
      );
    } else modal.close();
    if (act === "ghostSettings" || act === "ghostMove")
      $("main").insertAdjacentHTML(
        "afterbegin",
        '<p class="good" role="status">' +
          (act === "ghostMove" ? "Transfer complete" : "Settings saved") +
          "</p>",
      );
  } catch (e) {
    if (act.startsWith("duel") || act.startsWith("ghost")) {
      try {
        await request();
        render();
      } catch {
        if (page === "Quick Draw")
          $("main").innerHTML = button("retry", "Reconnect");
      }
    }
    if (act.startsWith("flip") && s) {
      try {
        await request();
        if (s.platform.flip.hand) page = "Flip the Card";
        else page = "PVN";
        render();
      } catch {}
    }
    if (act.startsWith("flip") && $(".next-hand"))
      $(".next-hand").innerHTML = button("nextFlip", "Retry deal");
    err(e.message);
    if (!s) $("main").innerHTML = button("retry", "Retry connection");
  } finally {
    for (const el of pending) el.disabled = false;
    $(".deal-pending")?.remove();
    releaseNavigation();
  }
}
function go(k) {
  if (
    busy &&
    s &&
    [
      "Quick Draw",
      "My ghost",
      "Home",
      "PVP",
      "PVN",
      "Markets",
      "Wallet",
      "Profile",
      "Casino",
      "Clubs",
      "Community",
      "More",
    ].includes(k)
  ) {
    pendingNavigation = k;
    return;
  }
  if (k === "retry") return send("state");
  if (!s || busy) return;
  if (s.active)
    return k === "finish"
      ? send("finish", { round: s.active.id })
      : showActive();
  dispose();
  if (
    ![
      "player",
      "wear",
      "part",
      "style",
      "resetFace",
      "post",
      "practice",
      "withdraw",
    ].includes(k.split("/")[0])
  )
    modal.close();
  resume = null;
  const [intent, id, key] = k.split("/");
  if (
    [
      "table",
      "choose",
      "amount",
      "tier",
      "club",
      "joinTier",
      "nextFlip",
      "split",
      "double",
      "betFlip",
    ].includes(intent)
  )
    return routeFlip(k, ui(), send, () => {
      page = "Flip the Card";
      render();
      window.scrollTo(0, 0);
    });
  if (intent === "challengeGhost") {
    page = "Quick Draw";
    routeDuel("qd/rival/" + id, ui(), send);
    window.scrollTo(0, 0);
    return;
  }
  if (intent === "qd")
    return id === "seen" ? send("ghostSeen") : routeDuel(k, ui(), send);
  if (intent === "player") {
    backRoom = $("dialog[open] [data-go^='refresh/']")?.dataset.go.split(
      "/",
    )[1];
    return send("lookup", { lookup: id });
  }
  if (k === "me")
    return popup("Public profile", card(s.platform.profiles.own, ui()));
  if (k === "edit") return popup("Edit profile", editForm(ui()));
  if (k === "studio") {
    draft = startFace(ui());
    part = "Head";
    return showStudio();
  }
  if (intent === "part") {
    part = id;
    return showStudio();
  }
  if (intent === "style") {
    draft[part] = Number(id);
    return showStudio();
  }
  if (k === "resetFace") {
    draft = startFace(ui());
    return showStudio();
  }
  if (k === "wear") {
    const cost = studio(ui(), draft, part).total;
    return send("saveAvatar", { cost, face: draft });
  }
  if (intent === "tab") {
    roomTab = id;
    render();
    return;
  }
  if (k === "PVP") {
    roomTab = "explore";
    roomFilter = "all";
  }
  if (intent === "preview") {
    const [name, detail, , , img] = previews[id];
    return popup(
      name,
      '<p>Design preview only. Sample balances and wagers are for illustration.</p><img class="game-preview" src="images/' +
        img +
        '.png" alt="' +
        name +
        " · " +
        detail +
        '">' +
        button("close", "Back to PVN"),
    );
  }
  if (intent === "refresh") return send("refresh", { room: id });
  if (intent === "predict") return ticketForm(ui(), id, key);
  if (intent === "chart") {
    chartMode = id;
    $("#indices").innerHTML = overview(ui(), indexId, chartMode);
    tick();
    return;
  }
  if (intent === "index" || k === "Markets") {
    if (intent === "index") indexId = id;
    page = "Markets";
    if (intent !== "index") window.scrollTo(0, 0);
    return send("state");
  }
  if (intent === "board") return leaderboard(id, ui());
  if (intent === "target") return challenge(id, key, ui());
  if (intent === "post") return send("publishScore", { round: id, game: key });
  if (intent === "withdraw") return send("withdrawScore", { game: id });
  if (intent === "practice") {
    const target = s.boards[id]?.find((e) => e.key === key);
    return send("practice", {
      game: id,
      version: s.catalog[id].version,
      target: key,
      score: target?.score,
    });
  }
  if (k === "close") {
    render();
    return;
  }
  if (k === "More")
    return popup(
      "More",
      ["Community", "Casino", "Clubs", "Wallet", "Profile"]
        .map((n) => button(n))
        .join(""),
    );

  if (intent === "setup") {
    resume = "room/" + id;
    return popup("My profile", registration());
  }
  if (k === "create" || k.startsWith("room/")) {
    if (!s.player.registered) resume = k;
    if (k === "create")
      return resume ? popup("My profile", registration()) : create();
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
    const training =
      (g.practice || g.ranking
        ? button("practice/" + k, "Practice · No stake", "primary")
        : "") +
      (g.ranking ? button("board/" + k, "Top 10 · Challenge a score") : "");
    if (views[k].offer)
      return views[k].offer(g, { ...ui(), training, options, stake });
    return popup(
      g.name,
      `<p>${g.type} · ${g.rules}</p>${g.stats ? g.stats.map((v, i) => "<small>" + g.options[i] + " · " + v + "</small>").join("") : ""}` +
        training +
        (g.practiceOnly
          ? ""
          : form(
              "play",
              `<input type="hidden" name="version" value="${g.version}"><input type="hidden" name="game" value="${k}">${options(g.options, g.returns)}${stake()}<small>Multiplier includes your stake. Virtual money only.</small>`,
              "Place bet & start",
            )),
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
document.onchange = ({ target }) => {
  if (target.id === "room-filter") {
    roomFilter = target.value;
    render();
    return;
  }
  if (target.dataset.import) return inspectFile(target);
  if (target.name === "tracker") {
    const custom = !!target.value;
    $("#match-title").hidden = !custom;
    $("#match-title input").disabled = !custom;
    $("#preset").hidden = custom;
    $("#preset select").disabled = custom;
  }
};
document.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  for (const k of ["stake", "minutes", "answer", "pick", "number", "version"])
    if (k in data) data[k] = Number(data[k]);
  if (data.sequence) {
    data.sequence = Number(data.sequence);
    data.values = data.pick ?? [Number(data.value0), Number(data.value1)];
  }
  if (e.target.dataset.act === "openPosition") data.latest = true;
  if (s.active) data.round = s.active.id;
  if (e.target.dataset.act === "ghostSettings") {
    for (const key of ["limit", "target", "loss"])
      data[key] = Number(data[key]) * 100;
    data.matches = Number(data.matchLimit);
    data.consent = data.consent === "on";
  }
  if (e.target.dataset.act === "ghostMove") {
    if (!e.submitter) return;
    data.amount = Number(data.amount) * 100 * Number(e.submitter.value);
  }
  if (e.target.dataset.act === "lookup") backRoom = null;
  send(e.target.dataset.act, data);
};
modal.oncancel = (e) => {
  if (s?.active) e.preventDefault();
};
modal.onclose = () => {
  if (!modal.open) {
    if (page !== "Quick Draw") dispose();
  }
};
let lastUpdate = Date.now();
setInterval(tick, 250);
setInterval(async () => {
  if (!s || busy || modal.open || s.active || document.hidden || $("main form"))
    return;
  if (page === "Flip the Card" || page === "Quick Draw") return;
  if (document.activeElement?.id === "room-filter") return;
  if (page !== "Markets" && Date.now() - lastUpdate < 7500) return;
  if (
    page === "Markets" &&
    s.platform.markets.points.at(-1)?.time + 5000 > now()
  )
    return;
  lastUpdate = Date.now();
  busy = true;
  try {
    await request();
    if (page === "Markets" && $("#indices") && !s.active) {
      $(".cash").textContent = money(s.player.cash);
      const expanded = $(".past")?.open;
      $("#indices").innerHTML = overview(ui(), indexId, chartMode);
      if (expanded && $(".past")) $(".past").open = true;
      $("#roomlist").innerHTML = markets();
    } else render();
  } catch {
    err("Connection lost. Retrying…");
  } finally {
    releaseNavigation();
  }
}, 1250);
await send("state");
if (invite && s?.rooms.some((r) => r.id === invite) && !s.active)
  go("room/" + invite);

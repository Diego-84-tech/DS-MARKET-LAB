import { opponentArt } from "./opponents.mjs";
let mode = "practice",
  npc = 0,
  stake = 500,
  club = 0,
  target;
const labels = {
  practice: "Practice",
  npc: "NPC duel",
  random: "Random ghost",
  live: "Live duel",
  self: "Race myself",
  direct: "Player ghost",
  record: "Beat a record",
};
const time = (n) => (n > 0 ? n + " ms" : n === -1 ? "False start" : "Timeout");
const stage = (person, title, sub, enabled = false) =>
  `<button type="button" class="range" id="draw-pad" ${enabled ? "" : "disabled"}>${person ? opponentArt(person) : '<span class="star">✭</span>'}<strong aria-live="polite">${title}</strong><span>${sub}</span></button>`;
export function duelView({ s, button, money }) {
  const {
    roster,
    match: m,
    result: r,
    stats,
    board,
    players,
    ghost,
  } = s.platform.duels;
  const { tiers, member } = s.platform.flip;
  if (m)
    return (
      '<div class="qd stack">' +
      stage(
        m.opponent,
        m.queued
          ? "Finding a rival…"
          : m.answered
            ? "Waiting for rival…"
            : "Get ready…",
        m.queued
          ? "Live queue · up to 30 seconds"
          : (m.opponent?.name ?? "Practice") + " · " + money(m.stake),
        !m.queued && !m.answered,
      ) +
      (m.queued
        ? button("qd/cancel", "Cancel & refund")
        : "<p>Wait for DRAW! Tap inside the scene. Early taps lose. Leaving a matched round risks a timeout.</p>") +
      "</div>"
    );
  if (!member || member.id !== club) club = 0;
  const tier = tiers[club];
  const free = ["practice", "direct", "self", "record"].includes(mode);
  if (
    !tier.stakes.includes(stake) &&
    !(stake === 0 && ["live", "random"].includes(mode))
  )
    stake = tier.stakes[0];
  const amount = free ? 0 : stake;
  const options = mode === "record" ? board : [...board, ...players];
  const selected = options.find((x) => x.code === target) ?? options[0];
  target = selected?.code;
  const picker = ["direct", "record"].includes(mode);
  const person =
    mode === "npc"
      ? roster[npc]
      : picker
        ? selected
        : mode === "self"
          ? s.platform.profiles.own
          : null;
  const needsName = ["live", "random"].includes(mode) && !s.player.registered;
  const blocked =
    (picker && !selected) ||
    (mode === "self" && !stats.count) ||
    amount > s.player.cash;
  const info = {
    practice: "Build your ghost with timed rounds. No wager.",
    npc:
      "Simulated opponent · " + roster[npc].min + "–" + roster[npc].max + " ms",
    random: amount
      ? "Matched with a funded competitive ghost."
      : "Free match against a passive ghost.",
    live: "Match another player at the same table and stake. Unmatched stakes return after 30 seconds.",
    self: "Replay a random attempt from your last 50 rounds.",
    direct: "Free replay against a player’s recorded attempt.",
    record: "Top 10 rivals · beat their fastest recorded time.",
  };
  const chip = (cmd, title, on) =>
    button("qd/" + cmd, title, on ? "chosen" : "");
  const results = r
    ? `<div class="qd-result" role="status"><b>${r.status} ${r.net ? money(r.net) : ""}</b> ${r.status === "Queue closed" ? "· No wager lost" : time(r.ms) + (r.name ? " · " + r.name + " " + time(r.other) : "")}</div>`
    : "";
  return `<div class="qd flip-wrap"><section class="stack">${stage(person, person?.name ?? labels[mode], info[mode])}${results}<div class="line"><small>Best <b>${stats.best ? time(stats.best) : "—"}</b></small><small>Avg <b>${stats.avg ? time(stats.avg) : "—"}</b></small><small>${stats.count} valid · ${stats.early} early</small></div></section>
 <section class="betbox stack"><div class="line"><b>Choose a duel</b>${button("My ghost", "My ghost" + (ghost.unread ? " · " + ghost.unread : ""))}</div>
 <div class="qd-picks">${Object.entries(labels)
   .map(([k, v]) => chip("mode/" + k, v, k === mode))
   .join("")}</div>
 ${mode === "npc" ? '<label>Opponent<select id="qd-npc">' + roster.map((n, i) => '<option value="' + i + '" ' + (npc === i ? "selected" : "") + ">" + n.name + " · " + n.min + "–" + n.max + " ms</option>").join("") + "</select></label>" : ""}
 ${picker ? (selected ? '<label>Opponent<select id="qd-target">' + options.map((x) => '<option value="' + x.code + '" ' + (x === selected ? "selected" : "") + ">" + x.name + " · Best " + x.best + " ms</option>").join("") + "</select></label>" : "<p>No eligible rivals yet. Named players need five valid rounds.</p>") : ""}
 ${free ? "" : `<div class="line">${tier.name} · Virtual wager ${member ? button("qd/club/" + (club ? 0 : member.id), "Use " + tiers[club ? 0 : member.id].name) : ""}</div><div class="qd-picks">${(mode === "npc" ? tier.stakes : [0, ...tier.stakes]).map((n) => chip("stake/" + n, n ? "$" + (n / 100).toLocaleString("en-US") : "Free", n === amount)).join("")}</div>`}
 ${needsName ? button("edit", "Set profile name", "primary") : blocked ? "<p>" + (amount > s.player.cash ? "Insufficient balance." : mode === "self" ? "Complete a practice round first." : "Choose another mode.") + "</p>" : button("qd/start", amount ? "Wager " + money(amount) + " & start" : "Start free duel", "primary")}
 <small>Ghost · ${ghost.mode}. ${ghost.mode === "Disabled" ? "Your runs stay private." : "Named profiles share recorded runs after 5 valid taps. Manage in My ghost."}</small>
 <small>Tap the scene on DRAW! Early taps and timeouts lose. ${amount ? "A win returns " + money(amount * 2) + ". Ties refund." : ""}</small>
 </section></div>`;
}
export function routeDuel(k, { s, render }, send) {
  const [, op, v] = k.split("/");
  if (op === "rival") {
    mode = "direct";
    target = v;
  }
  if (op === "cancel")
    return send("duelTap", { cancel: true, id: s.platform.duels.match.id });
  if (op === "start")
    return send("duelStart", {
      mode,
      tier: club,
      stake: ["npc", "random", "live"].includes(mode) ? stake : 0,
      index: npc,
      code: target,
    });
  if (op === "mode") {
    mode = v;
    if (["random", "live"].includes(mode)) stake = 0;
  }
  if (op === "stake") stake = +v;
  if (op === "club") club = +v;
  render();
}
export function bindDuel({ s, render }, send) {
  const m = s.platform.duels.match;
  if (!m) {
    const a = document.querySelector("#qd-npc"),
      b = document.querySelector("#qd-target");
    if (a)
      a.onchange = () => {
        npc = +a.value;
        render();
      };
    if (b)
      b.onchange = () => {
        target = b.value;
        render();
      };
    return;
  }
  const pad = document.querySelector("#draw-pad"),
    text = pad.querySelector("strong");
  let stopped = false,
    timer,
    frame,
    fired,
    token;
  function stop() {
    stopped = true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", blur);
    window.removeEventListener("blur", tap);
  }
  function tap() {
    if (stopped || m.queued || m.answered) return;
    const ms = fired ? Math.round(performance.now() - fired) : -1;
    stop();
    pad.disabled = true;
    text.textContent = "Settling…";
    send("duelTap", { id: m.id, token, ms: ms >= 100 && ms <= 5000 ? ms : -1 });
  }
  function blur() {
    if (document.hidden) tap();
  }
  pad.onpointerdown = (e) => {
    if (e.button === 0 && e.isPrimary) tap();
  };
  pad.onkeydown = (e) => {
    if ([" ", "Enter"].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) tap();
    }
  };
  pad.onclick = (e) => {
    if (e.detail === 0) tap();
  };
  document.addEventListener("visibilitychange", blur);
  window.addEventListener("blur", tap);
  async function poll() {
    if (stopped) return;
    try {
      const res = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "state", signal: m.id }),
      });
      const x = await res.json();
      if (stopped) return;
      if (!res.ok) throw Error();
      if (x.closed || (m.queued && !x.queued)) {
        stop();
        return send("state");
      }
      if (x.token && !m.answered) {
        token = x.token;
        frame = requestAnimationFrame(() => {
          if (stopped) return;
          pad.classList.add("draw-now");
          text.textContent = "DRAW!";
          fired = performance.now();
          timer = setTimeout(() => {
            stop();
            pad.disabled = true;
            text.textContent = "Time expired";
            send("duelTap", { id: m.id, token, ms: 0 });
          }, 5050);
        });
        return;
      }
      timer = setTimeout(poll, x.delay);
    } catch {
      if (stopped) return;
      text.textContent = "Reconnecting…";
      timer = setTimeout(poll, 700);
    }
  }
  poll();
  return stop;
}
export function ghostView({ s, button, money }) {
  const { ghost: g, stats } = s.platform.duels;
  const count = (n, label) =>
    n +
    " " +
    label +
    (n === 1 ? "" : label === "loss" || label === "match" ? "es" : "s");
  const recent = g.log.slice(0, g.unread ?? 0);
  const field = (label, key, v, max = 100000000) =>
    `<label>${label}<input type="number" name="${key}" min="1" max="${max}" value="${v}" required placeholder="Whole number"></label>`;
  return `<div class="qd flip-wrap"><section class="stack">
 <div class="box stack"><div class="line"><b>Ghost wallet</b><b class="good">${money(g.balance)}</b></div>
 <small>Offline wagering profit ${money(g.net)}</small>
 <small>Main wallet ${money(s.player.cash)} · No automatic refills</small>
 ${g.lock ? "<p>One duel in progress. Its stake is reserved.</p>" : ""}
 <form data-act="ghostMove" class="stack"><label>Virtual dollars<input name="amount" type="number" min="1" max="100000000" required placeholder="Amount"></label><div class="qd-picks"><button value="1" class="primary">Fund ghost</button><button value="-1">Withdraw</button></div></form></div>
 <section class="box stack"><h3>While you were away</h3>
 ${recent.length ? "<p>" + count(recent.length, "duel") + " · " + count(recent.filter((x) => x.won > 0).length, "win") + " · " + count(recent.filter((x) => x.won < 0).length, "loss") + " · " + money(recent.reduce((a, x) => a + x.net + x.bonus, 0)) + "</p>" + button("qd/seen", "Mark as read") : "<small>No new matches</small>"}
 <small>Today · ${count(g.day.count, "match")} · ${money(g.day.profit)} net · ${money(g.day.rewards)} rewards</small>
 ${g.log
   .slice(0, 10)
   .map(
     (x) =>
       '<div class="line"><span>' +
       x.game +
       " · " +
       x.vs +
       "<small>" +
       new Date(x.now).toLocaleDateString() +
       " · " +
       (x.won > 0 ? "Won" : x.won < 0 ? "Lost" : "Tie") +
       "</small></span><b>" +
       money(x.net + x.bonus) +
       "</b></div>",
   )
   .join("")}</section></section>
 <form class="betbox stack" data-act="ghostSettings"><div class="line"><b>Offline play</b>${button("Quick Draw", "Train")}</div>
 <small>${stats.count} valid attempts · ${stats.early} early · Last 50 rounds</small>
 <label>Participation<select name="mode">${["Disabled", "Passive", "Competitive"].map((x) => "<option " + (x === g.mode ? "selected" : "") + ">" + x + "</option>").join("")}</select></label>
 <small>Guest profiles depend on this browser cookie. Clearing it can remove access to your funds.</small>
 <small>Named players appear after 5 valid rounds. Passive earns $1 per completed random duel, up to $10 daily. Direct challenges are free. Disabled hides your ghost.</small>
 <small>Competitive needs 10 valid rounds. Random duels can win or lose the full stake. Only your ghost wallet is at risk. Existing matches still settle.</small>
 ${field("Maximum per wager ($)", "limit", g.limit / 100)}${field("Stop after daily losses ($)", "loss", g.loss / 100)}${field("Stop at daily profit ($)", "target", g.target / 100)}${field("Daily match limit", "matchLimit", g.matches, 100)}
 <small>Limits reset at midnight UTC. A final win may exceed the profit target.</small>
 <label class="row"><input type="checkbox" name="consent">I accept virtual losses for competitive play</label>
 ${!s.player.registered ? button("edit", "Set profile name") : ""}
 <button class="primary">Save settings</button></form></div>`;
}

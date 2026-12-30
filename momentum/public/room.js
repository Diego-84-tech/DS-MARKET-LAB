const el = (id) => document.getElementById(id),
  show = (id, v) => (el(id).textContent = v),
  money = (v) => "$" + (v / 100).toFixed(2),
  fmt = (v) => (v / 100).toFixed(2);
function chart(id, values, width, tip = values.length - 1) {
  const low = Math.min(...values) - 1,
    high = Math.max(...values) + 1;
  const pts = values.map((v, i) => [
    ((i === values.length - 1 ? tip : i) * 500) / width,
    146 - (140 * (v - low)) / (high - low),
  ]);
  el(id).innerHTML =
    '<svg viewBox="0 0 500 155" preserveAspectRatio="none" role="img" aria-label="' +
    (id === "curve"
      ? "Settled balance"
      : id === "pressure"
        ? "Above contract price"
        : "Index price") +
    '">' +
    [25, 75, 125]
      .map((y) => '<path stroke="#29383f" d="M0 ' + y + 'h500"/>')
      .join("") +
    '<path stroke="#90aab9" stroke-dasharray="4 5" d="M0 ' +
    pts[0][1] +
    'h500"/><polygon fill="#23da9919" points="0,155 ' +
    pts.join(" ") +
    " " +
    pts.at(-1)[0] +
    ',155"/><polyline points="' +
    pts.join(" ") +
    '" stroke="#46ecaa" stroke-width="2.5" fill="none"/><circle cx="' +
    pts.at(-1)[0] +
    '" cy="' +
    pts.at(-1)[1] +
    '" r="4" fill="white"/></svg>';
}
const table = (cols, rows) =>
  rows.length
    ? "<table><thead><tr>" +
      cols.map((c) => "<th>" + c + "</th>").join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          (row) =>
            "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
        )
        .join("") +
      "</tbody></table>"
    : "<p>Waiting for a trade…</p>";
let snapshot,
  selected = 0,
  busy = false;
const endpoint = "/.netlify/functions/room";
const position = (p) =>
  [p.above && p.above + " Above", p.below && p.below + " Below"]
    .filter(Boolean)
    .join(" / ") || (p.cash ? "Flat" : "Out until reset");
const rates = [...el("rates").querySelectorAll("button")];
const clock = (ms) => {
  const n = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
};
let received = 0,
  tip = 0,
  previous = 0,
  lastDisplay = "";
function paint(now) {
  const s = snapshot;
  if (!s) return;
  const elapsed = s.running ? Math.max(0, now - received) : 0;
  const marketTime = (s.simulated % 900000) + elapsed * s.speed;
  show("clock", s.legacy ? "Finishing previous market" : "15-minute market");
  show(
    "remaining",
    "Market · " + clock((900000 - marketTime) / s.speed) + " left",
  );
  const end = s.line.length - 1;
  if (!s.running) tip = end;
  else {
    const lag = 1 + (1.5 * s.speed) / 5;
    const desired = Math.min(end, Math.max(0, marketTime / 5000 - lag));
    tip = Math.min(end, Math.max(tip, desired));
  }
  const key = [s.number, s.market, tip].join(":");
  if (key === lastDisplay) return;
  lastDisplay = key;
  const i = Math.floor(tip),
    values = s.line.slice(0, i + 1);
  if (tip > i) values.push(s.line[i] + (s.line[i + 1] - s.line[i]) * (tip - i));
  chart("graph", values, 180, tip);
  if (s.quotes) {
    const points = s.quotes.slice(0, i + 1);
    if (tip > i)
      points.push(s.quotes[i] + (s.quotes[i + 1] - s.quotes[i]) * (tip - i));
    chart("pressure", points, 180, tip);
  }
}
function frame(now) {
  if (!document.hidden && now - previous > 32) {
    previous = now;
    paint(now);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function draw(s) {
  if (snapshot !== s) {
    received = performance.now();
    if (
      s.number !== snapshot?.number ||
      s.market !== snapshot?.market ||
      !s.running
    )
      tip = Math.max(0, s.line.length - 2);
  }

  snapshot = s;
  el("inspect").hidden = s.running;
  show("state", s.running ? "● Running" : "Stopped");
  show("status", "Run #" + s.number);
  show("pace", s.speed + "× · " + clock(900000 / s.speed) + " per market");
  for (const b of rates)
    b.setAttribute("aria-pressed", String(+b.dataset.speed === s.speed));
  paint(performance.now());
  show("price", fmt(s.line.at(-1)));
  show("open", "Open " + fmt(s.line[0]));

  show("quote", "Above " + s.cents + "¢ · Below " + (100 - s.cents) + "¢");
  show("volume", s.trades + " trades");
  el("tape").innerHTML = table(
    ["Order", "Side", "Qty", "Price"],
    s.recent.map((t) => [
      t.sell ? "Sell" : "Buy",
      t.up ? "Above" : "Below",
      t.qty,
      t.price + "¢",
    ]),
  );
  el("rank").innerHTML = s.players
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => b.balance - a.balance)
    .map(
      (p) =>
        '<button data-i="' +
        p.i +
        '" class="' +
        (selected === p.i ? "active" : "") +
        '"><span>' +
        p.name +
        "<small>" +
        (money(p.cash) + " cash") +
        "</small></span><span>" +
        position(p) +
        "</span><span>" +
        money(p.balance) +
        "</span></button>",
    )
    .join("");
  const p = s.players[selected];
  show(
    "player",
    p.name + " · " + money(p.cash) + " cash · " + p.runs + " runs studied",
  );
  if (el("reports").dataset.number !== String(s.number)) {
    el("reports").dataset.number = s.number;
    el("reports").innerHTML =
      Array.from(
        { length: s.number - 1 },
        (_, i) =>
          '<a href="' +
          endpoint +
          "?report=" +
          (s.number - i - 1) +
          '">Run #' +
          (s.number - i - 1) +
          " · JSON</a>",
      ).join("") || "First run in progress";
  }
}
el("rank").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) {
    selected = +b.dataset.i;
    draw(snapshot);
  }
};
async function update(action) {
  if (busy) {
    if (action) setTimeout(() => update(action), 150);
    return;
  }
  let options = { cache: "no-store" };
  if (action) {
    if (
      action === "reset" &&
      !confirm("Save current results and start the next run with $100 each?")
    )
      return;
    let key =
      localStorage.getItem("momentum-owner") ||
      prompt("Enter your private test control code");
    if (!key) return;
    if (/^[a-z]{4}$/i.test(key.trim())) key = key.trim().toUpperCase();
    options = {
      method: "POST",
      body: action,
      headers: { Authorization: "Bearer " + key.trim() },
    };
  }
  busy = true;
  if (action)
    for (const b of [...rates, ...el("controls").children]) b.disabled = true;
  try {
    const res = await fetch(endpoint, {
      ...options,
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 403) {
      localStorage.removeItem("momentum-owner");
      alert("Control code rejected. Try again.");
      return;
    }
    if (!res.ok) throw Error();
    draw(await res.json());
    if (action)
      localStorage.setItem(
        "momentum-owner",
        options.headers.Authorization.slice(7),
      );
    show("warning", "");
  } catch {
    show("warning", "Unable to verify room state. Reconnecting…");
  } finally {
    busy = false;
    for (const b of rates) b.disabled = !snapshot || snapshot.legacy;
    el("start").disabled = !snapshot || snapshot.running;
    el("stop").disabled = !snapshot?.running;
    el("reset").disabled = !snapshot;
  }
}
for (const b of el("controls").children) b.onclick = () => update(b.id);
for (const b of rates) b.onclick = () => update("speed:" + b.dataset.speed);
await update();
setInterval(() => {
  if (!document.hidden) update();
}, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) update();
});

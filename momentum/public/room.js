const el = (id) => document.getElementById(id),
  show = (id, v) => (el(id).textContent = v),
  money = (v) => "$" + (v / 100).toFixed(2),
  fmt = (v) => (v / 100).toFixed(2);
function chart(id, values, width) {
  const low = Math.min(...values) - 1,
    high = Math.max(...values) + 1;
  const pts = values.map((v, i) => [
    (i * 500) / width,
    146 - (140 * (v - low)) / (high - low),
  ]);
  el(id).innerHTML =
    '<svg viewBox="0 0 500 155" preserveAspectRatio="none" role="img" aria-label="' +
    (id === "curve" ? "Settled balance" : "Index price") +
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
  p.position
    ? Math.abs(p.position) + (p.position > 0 ? " Above" : " Below")
    : "Flat";
function draw(s) {
  snapshot = s;
  el("inspect").hidden = s.running;
  show("state", s.running ? "● Running" : "Stopped");
  show("status", "Run #" + s.number + " · Market " + s.market + "/200");
  const seconds = Math.ceil((1800000 - s.elapsed) / 1000);
  show(
    "clock",
    Math.floor(seconds / 60) +
      ":" +
      String(seconds % 60).padStart(2, "0") +
      " left",
  );
  show("price", fmt(s.line.at(-1)));
  show("open", "Open " + fmt(s.line[0]));
  chart("graph", s.line, 180);
  show("quote", "Above " + s.cents + "¢ · Below " + (100 - s.cents) + "¢");
  show("volume", s.trades + " trades");
  el("tape").innerHTML = table(
    ["Player", "Side", "Qty", "Price"],
    s.recent.map((t) => [
      s.players[t.player].name,
      t.up ? "Above" : "Below",
      t.qty,
      (t.up ? t.cents : 100 - t.cents) + "¢",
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
        p.style +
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
    p.name +
      " · " +
      money(p.cash) +
      " cash · " +
      p.memory.reduce((n, h) => n + h.n, 0) +
      " strategy results saved",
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
    const key =
      localStorage.getItem("momentum-owner") ||
      prompt("Enter your private test control code");
    if (!key) return;
    options = {
      method: "POST",
      body: action,
      headers: { Authorization: "Bearer " + key.trim() },
    };
  }
  busy = true;
  if (action) for (const b of el("controls").children) b.disabled = true;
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
    el("start").disabled = !snapshot || snapshot.running;
    el("stop").disabled = !snapshot?.running;
    el("reset").disabled = !snapshot;
  }
}
for (const b of el("controls").children) b.onclick = () => update(b.id);
await update();
setInterval(() => {
  if (!document.hidden) update();
}, 3000);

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
const list = await (await fetch("runs.json")).json();
el("runs").innerHTML = list
  .map(({ n }) => '<option value="' + n + '">Run #' + n + "</option>")
  .join("");
let r,
  limit,
  mode = "clock",
  offset = 0,
  selected = 0,
  last = "",
  events = [];
const name = (i) => r.players[i].name;
let request = 0;
function current() {
  return String((list.findLast((a) => a.start <= Date.now()) || list[0]).n);
}
async function load(follow = false) {
  const id = ++request;
  if (follow === true) el("runs").value = current();

  const path = "run-" + el("runs").value + ".json";
  const data = await (await fetch(path)).json();
  if (id !== request) return;
  r = data;
  el("json").href = path;
  limit = r.markets.length * 180;
  el("seek").max = limit;
  events = r.markets.flatMap((m, i) =>
    m.trades.map((t) => ({ ...t, market: i + 1, time: i * 180 + t.tick })),
  );
  mode = follow === true ? "clock" : "paused";
  offset = limit;
  last = "";
  render();
}
function render() {
  const frame = Math.min(
    limit,
    Math.max(
      0,
      Math.floor(
        mode === "clock"
          ? (Date.now() - r.start) / 50
          : mode === "play"
            ? (Date.now() - offset) / 50
            : offset,
      ),
    ),
  );
  const done = frame === limit,
    k = Math.floor(frame / 180),
    m = r.markets[Math.min(k, r.markets.length - 1)],
    t = done ? 180 : frame % 180;
  const visible = events.filter((e) => e.time <= frame),
    key = [k, selected, visible.length].join();
  el("seek").value = frame;
  show("play", done ? "Replay" : mode === "paused" ? "Play" : "Pause");
  show(
    "status",
    done ? "Run complete" : "Market " + (k + 1) + " / " + r.markets.length,
  );
  show(
    "clock",
    (mode === "clock" ? "Scheduled" : "Replay") +
      " · " +
      Math.floor(frame / 1200) +
      ":" +
      String(Math.floor(frame / 20) % 60).padStart(2, "0") +
      " elapsed",
  );
  show("open", "Opened at " + fmt(m.line[0]));
  show("price", fmt(m.line[t]));
  const diff = m.line[t] - m.line[0];
  show("delta", (diff >= 0 ? "+" : "") + fmt(diff));
  el("delta").className = diff < 0 ? "neg" : "";
  chart("graph", m.line.slice(0, t + 1), 180);
  const trade = {
    cents: Math.round(50 + 49 * Math.tanh(diff / (18 * Math.sqrt(181 - t)))),
  };
  show(
    "quote",
    trade
      ? "Above " + trade.cents + "¢ · Below " + (100 - trade.cents) + "¢"
      : "Awaiting first trade",
  );
  show("volume", visible.length + " trades");
  if (last === key) return;
  last = key;
  const cash = r.markets[k - 1]?.cash || Array(10).fill(10000),
    order = cash.map((_, i) => i).sort((i, j) => cash[j] - cash[i]);
  const leaders = order
    .filter((i) => cash[i] === cash[order[0]])
    .map(name)
    .join(", ");
  show(
    "ranknote",
    done
      ? "Winner · " + leaders
      : "After " + k + " settled markets · select a player",
  );
  el("rank").innerHTML = order
    .map(
      (i, j) =>
        '<button data-i="' +
        i +
        '" class="' +
        (selected === i ? "active" : "") +
        '"><small>' +
        (j + 1) +
        "</small><span>" +
        name(i) +
        "<small>" +
        r.styles[r.players[i].style] +
        "</small></span><span>" +
        money(cash[i]) +
        '<small class="' +
        (cash[i] < 10000 ? "neg" : "") +
        '">' +
        (cash[i] / 100 - 100).toFixed(2) +
        "%</small></span></button>",
    )
    .join("");
  el("tape").innerHTML =
    table(
      ["Market", "Player", "Side¹", "Qty"],
      visible
        .slice(-5)
        .reverse()
        .map((e) => [
          e.market,
          name(e.player),
          e.up ? "Above " + e.cents + "¢" : "Below " + (100 - e.cents) + "¢",
          e.qty,
        ]),
    ) + "<small>¹ Buying one side first closes any opposite position.</small>";
  const i = selected,
    p = r.players[i],
    history = r.markets.slice(0, k),
    changes = history.map((a) => a.change[i]);
  show("person", name(i) + " · " + p.id + " · " + money(cash[i]));
  show(
    "stats",
    r.styles[p.style] +
      " · " +
      changes.filter((x) => x > 0).length +
      " wins / " +
      changes.filter((x) => x < 0).length +
      " losses · Best " +
      money(Math.max(0, ...changes)) +
      " · Worst " +
      money(Math.min(0, ...changes)) +
      (done ? " · Next strategy: " + r.styles[r.next[i].style] : ""),
  );
  chart("curve", [10000, ...history.map((a) => a.cash[i])], Math.max(1, k));
  el("ledger").innerHTML = table(
    ["Market", "Time", "Action", "Qty", "Price"],
    visible
      .filter((e) => e.player === i)
      .reverse()
      .flatMap((e) => {
        const up = e.up,
          sold = e.sold,
          price = up ? e.cents : 100 - e.cents;
        return [
          ["Sell " + (up ? "Below" : "Above"), sold, 100 - price],
          ["Buy " + (up ? "Above" : "Below"), e.qty - sold, price],
        ]
          .filter((a) => a[1])
          .map(([action, q, c]) => [
            e.market,
            Math.floor(e.tick / 12) +
              ":" +
              String((e.tick * 5) % 60).padStart(2, "0"),
            action,
            q,
            c + "¢",
          ]);
      }),
  );
  show(
    "summary",
    (done ? "Winner · " + leaders + " · " : "") +
      k +
      " markets settled · " +
      cash.filter((v) => !v).length +
      " eliminated · " +
      visible.length +
      " trades. " +
      (done
        ? "Final balances shown above."
        : "Downloads include final results."),
  );
}
el("rank").onclick = (e) => {
  const btn = e.target.closest("button");
  if (btn) {
    selected = Number(btn.dataset.i);
    render();
    el("history").scrollIntoView({ behavior: "smooth" });
  }
};
el("seek").oninput = () => {
  mode = "paused";
  offset = +el("seek").value;
  render();
};
el("end").onclick = () => {
  mode = "paused";
  offset = limit;
  render();
};
el("now").onclick = () => {
  load(true);
};
el("play").onclick = () => {
  const frame = +el("seek").value;
  if (frame === limit || mode === "paused") {
    mode = "play";
    offset = Date.now() - (frame === limit ? 0 : frame * 50);
  } else {
    mode = "paused";
    offset = frame;
  }
  render();
};
el("csv").onclick = () => {
  const cash = r.markets.at(-1).cash;
  el("csv").href =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      [
        "Fictional simulation,Player,Strategy,USD,Next strategy",
        ...r.players.map((p, i) =>
          [
            p.id,
            p.name,
            r.styles[p.style],
            fmt(cash[i]),
            r.styles[r.next[i].style],
          ].join(","),
        ),
      ].join("\n"),
    );
};
el("runs").onchange = load;
await load(true);
setInterval(() => {
  if (mode === "clock" && current() !== el("runs").value) load(true);
  else render();
}, 250);

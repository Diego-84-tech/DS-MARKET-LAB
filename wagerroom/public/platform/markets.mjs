import { fmt, chart } from "./charts.mjs";
export function overview({ s, button }, selected, mode) {
  const { items, tickets, points, history } = s.platform.markets;
  const source = items.find((x) => x.id === selected) ?? items[0];
  if (!source) return "<p>No open indices.</p>";
  const ticket = tickets.find((t) => t.source.id === source.id);
  const delta = points.length ? source.price - points[0].value : 0;
  const selection = items
    .map((x) =>
      button(
        "index/" + x.id,
        x.name + " · " + x.duration / 60000 + "m",
        source.id === x.id ? "selected" : "",
      ),
    )
    .join("");
  const ticketList = history.length
    ? '<details class="past"><summary>Settled predictions</summary>' +
      history
        .map(
          (h) =>
            "<p>" +
            h.name +
            " → " +
            fmt(h.close) +
            " · " +
            h.status +
            " · " +
            (h.paid / 100).toFixed(2) +
            " returned</p>",
        )
        .join("") +
      "</details>"
    : "";
  return `<section class="box market"><div class="line wrap"><span class="tag">Simulated indices</span><div class="selectors">${selection}</div></div>
 <div class="line wrap prices"><div><small>${source.name} index</small><b class="num">${fmt(source.price)}</b> <b class="${delta < 0 ? "negative" : "good"}">${delta >= 0 ? "+" : ""}${fmt(delta)}</b></div>
 <div class="selectors">${["line", "candles"].map((m) => button("chart/" + m, m === "line" ? "Line" : "Candles", mode === m ? "selected" : "")).join("")}</div></div>
 ${chart(points, mode, ticket?.entry)}
 <div class="line"><small>10 min history · ${mode === "line" ? "5s ticks" : "30s candles"}</small><small>As of ${new Date(s.now).toLocaleTimeString()}</small></div>
 ${ticket ? `<div class="position"><b>${ticket.name} · $${fmt(ticket.stake)} held</b><small>Closes in <span data-time="${ticket.end}"></span> · Gold line marks entry</small></div>` : `<p>Where will the index finish ${source.duration / 60000} min after the entry tick?</p><div class="choices">${button("predict/" + source.id + "/0", "↑ Above · 2×", "primary")}${button("predict/" + source.id + "/1", "↓ Below · 2×", "down")}</div>`}
 <small>Virtual stakes only. Prices are simulated independently of player choices. A tie returns the stake.</small>${ticketList}</section>`;
}
export function ticketForm({ s, form, stake, popup }, id, pick) {
  const m = s.platform.markets.items.find((x) => x.id === id);
  popup(
    m.name + " · " + (pick === "0" ? "Above" : "Below"),
    "<p>The latest server tick at submission sets your entry. The result uses the tick exactly " +
      m.duration / 60000 +
      ' min later.</p><div class="num">' +
      fmt(m.price) +
      "</div><small>Last seen price · updates every 5 seconds and may change before acceptance.</small>" +
      form(
        "openPosition",
        '<input type="hidden" name="symbol" value="' +
          id +
          '"><input type="hidden" name="pick" value="' +
          pick +
          '">' +
          stake() +
          "<small>2× total return if correct. A tie returns the stake.</small>",
        "Accept latest price & place bet",
      ),
  );
}
export function activity({ s, list, row, timer, money }) {
  const total = s.holds.reduce((sum, x) => sum + x.stake, 0);
  return (
    "<h2>In play · " +
    money(total) +
    "</h2>" +
    list(
      s.holds
        .map((x) => row(x.name, "Closes in " + timer(x.end), money(x.stake)))
        .join("") ||
        row(
          "No open stakes",
          "Your pending positions and competitions will appear here.",
        ),
    )
  );
}

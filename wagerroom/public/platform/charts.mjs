export const fmt = (value) => (value / 100).toFixed(2);
export function candles(points, width = 30000) {
  const bars = [];
  for (const { time, value } of points) {
    const start = Math.floor(time / width) * width;
    let b = bars.at(-1);
    if (!b || b.time !== start) {
      b = { time: start, open: value, high: value, low: value, close: value };
      bars.push(b);
    }
    b.high = Math.max(value, b.high);
    b.low = Math.min(value, b.low);
    b.close = value;
  }
  return bars;
}
export function chart(points, mode, target) {
  if (!points.length) return "<p>Waiting for price history…</p>";
  const prices = points.map((x) => x.value);
  if (target != null) prices.push(target);
  const lo = Math.min(...prices),
    hi = Math.max(...prices);
  const y = (n) => 180 - ((n - lo) / Math.max(1, hi - lo)) * 154;
  const end = points.at(-1).value;
  const line = points
    .map(({ value }, i) =>
      [10 + (610 * i) / Math.max(1, points.length - 1), y(value)].join(","),
    )
    .join(" ");
  const marks =
    mode === "candles"
      ? candles(points)
          .map((b, i, bars) => {
            const x = 12 + (606 * i) / (bars.length - 1 || 1);
            const color = b.close >= b.open ? "#29e98a" : "#ff8292";
            return `<path d="M${x} ${y(b.high)} V${y(b.low)}" stroke="${color}" stroke-width="2"/><rect x="${x - 8}" y="${y(Math.max(b.open, b.close))}" width="16" height="${Math.max(2, Math.abs(y(b.close) - y(b.open)))}" fill="${color}"/>`;
          })
          .join("")
      : `<polygon fill="url(#wash)" points="10,200 ${line} 620,200"/><polyline points="${line}" stroke="#32ec95" stroke-width="3" stroke-linejoin="round" fill="none"/><circle cx="620" cy="${y(end)}" r="5" fill="white"/>`;
  return `<svg class="priceplot" viewBox="0 0 632 204" role="img" aria-label="Ten minutes of simulated prices. Low ${fmt(lo)}, high ${fmt(hi)}, latest ${fmt(end)}"><defs><linearGradient id="wash" x2="0%" y2="100%"><stop stop-color="#13f088" stop-opacity=".28"/><stop offset="1" stop-color="#13f088" stop-opacity="0"/></linearGradient></defs>${[26, 64, 103, 142, 180].map((n) => '<path d="M0 ' + n + ' H632" stroke="#2a353d"/>').join("")}${marks}${target == null ? "" : '<path d="M0 ' + y(target) + ' H632" stroke="#ffce74" stroke-dasharray="7 5" stroke-width="2"/>'}</svg>`;
}

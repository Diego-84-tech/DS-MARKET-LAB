import { createHmac } from "node:crypto";
// A time-addressed synthetic series. The same private seed and timestamp
// reproduce the same price after downtime, regardless of traffic or positions.
export const step = 5000;
const span = 96;
export function series(secret, source, at, count = 1) {
  const end = Math.floor(at / step),
    start = end - count + 1;
  const noise = (t) =>
    (createHmac("sha256", secret)
      .update(source.id + ":" + t)
      .digest()
      .readUInt32BE(0) %
      (2 * source.range + 1)) -
    source.range;
  let sum = 0;
  const buffer = [],
    points = [];
  for (let t = start - span + 1; t <= end; t++) {
    const next = noise(t);
    sum += next;
    buffer.push(next);
    if (buffer.length > span) sum -= buffer.shift();
    if (t >= start) points.push({ time: t * step, value: source.center + sum });
  }
  return points;
}
export const feeds = { synthetic: series };

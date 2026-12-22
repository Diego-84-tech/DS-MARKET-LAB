import { randomInt } from "node:crypto";
import { basic } from "../public/platform/parts.mjs";

// Identity and artwork stay independent of the result selected for a match.
export const roster = [
  ["Greenhorn", 450, 650, 1, 1, 0],
  ["Deputy", 350, 450, 2, 3, 3],
  ["Outlaw", 280, 380, 3, 4, 2],
  ["Gunslinger", 225, 325, 0, 2, 1],
  ["Legend", 175, 275, 4, 1, 4],
  ["Phantom", 130, 230, 2, 0, 0],
].map(([name, min, max, Head, Hair, Beard], i) => ({
  name,
  min,
  max,
  face: {
    ...basic,
    Head,
    Hair,
    Beard,
    Skin: (i + 1) % 5,
    Color: (i + 2) % 5,
    Eyes: i % 5,
  },
}));
export const identity = (p) => ({
  name: p.name,
  face: p.face,
  code: p.publicId,
});
export const pick = (rows) => rows[randomInt(rows.length)];
export const npcTime = (n) => randomInt(n.min, n.max + 1);
export function stats(samples = []) {
  const valid = samples.filter((x) => x > 0);
  return {
    count: valid.length,
    early: samples.filter((x) => x === -1).length,
    best: valid.length ? Math.min(...valid) : null,
    avg: valid.length
      ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length)
      : null,
  };
}

import { simulate } from "./legacy.mjs";
import { randomInt } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
const dir = process.argv[2];
mkdirSync(dir, { recursive: true });
let agents,
  start = Date.now(),
  runs = [];
for (let n = 1; n <= Number(process.argv[3] || 1); n++) {
  const r = simulate(randomInt(2 ** 32), start, agents, n);
  agents = r.next;
  writeFileSync(dir + "/run-" + n + ".json", JSON.stringify(r), { flag: "wx" });
  runs.push({ n, start, count: r.markets.length, cash: r.markets.at(-1).cash });
  start += 9000 * r.markets.length;
}
writeFileSync(dir + "/runs.json", JSON.stringify(runs));

import { getStore } from "@netlify/blobs";
import {
  advance,
  reset,
  initial,
  control,
  duration,
  progress,
  snapshot,
} from "./session.mjs";
import { start, seed } from "./deployment.mjs";
const key = "room";
export function store() {
  return getStore({ name: "momentum-overnight", consistency: "strong" });
}
export async function update(action, detail = false) {
  const db = store();
  for (let retry = 0; retry < 5; retry++) {
    const old = await db.getWithMetadata(key, { type: "json" });
    const s = old?.data ?? initial(start, seed),
      now = Date.now();
    if (!old || (action && action !== "tick") || progress(s, now) >= duration) {
      const save = async (report) => {
        const path = "report-" + report.number + "-" + crypto.randomUUID();
        await db.setJSON(path, report);
        s.reports ??= {};
        s.reports[report.number] = path;
      };
      await advance(s, now, save);
      if (action === "reset") await reset(s, now, save);
      control(s, action, now);
      const saved = await db.setJSON(
        key,
        s,
        old ? { onlyIfMatch: old.etag } : { onlyIfNew: true },
      );
      if (!saved.modified) continue;
    }
    return action === "tick" ? null : snapshot(s, now, detail);
  }
  throw Error("Retry update");
}

import { getStore } from "@netlify/blobs";
import { empty } from "./engine.mjs";
export async function store(fn) {
  const bucket = getStore({ name: "wagerroom-dev", consistency: "strong" });
  for (let i = 0; i < 5; i++) {
    const prior = await bucket.getWithMetadata("world", { type: "json" });
    const db = prior?.data || empty(),
      before = JSON.stringify(db);
    const result = fn(db);
    if (JSON.stringify(db) === before) return result;
    const write = await bucket.setJSON(
      "world",
      db,
      prior ? { onlyIfMatch: prior.etag } : { onlyIfNew: true },
    );
    if (write.modified) return result;
  }
  throw Error("Busy. Please refresh.");
}

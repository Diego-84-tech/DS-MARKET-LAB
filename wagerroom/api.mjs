import { randomUUID } from "node:crypto";
import { handle } from "./engine.mjs";
export async function api(req, store) {
  const options = { headers: { "Cache-Control": "no-store" } };
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const key = req.headers
    .get("cookie")
    ?.match(/(?:^|; )wr=([0-9a-f-]{36})(?:;|$)/)?.[1];
  const id = key || randomUUID();
  if (!key)
    options.headers["Set-Cookie"] =
      "wr=" +
      id +
      "; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000" +
      (req.url.startsWith("https:") ? "; Secure" : "");
  try {
    const data = await req.json();
    const out = await store((db) => handle(db, id, data));
    return Response.json(out, options);
  } catch (e) {
    return Response.json({ error: e.message }, { ...options, status: 400 });
  }
}

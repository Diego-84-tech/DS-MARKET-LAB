import { speedActions } from "../session.mjs";
import { update, store } from "../store.mjs";
import { code } from "../deployment.mjs";
export default async (req) => {
  const headers = { "Cache-Control": "no-store" };
  const report = new URL(req.url).searchParams.get("report");
  if (req.method === "GET" && report && /^[1-9]\d{0,5}$/.test(report)) {
    const db = store();
    const s = await db.get("room", { type: "json" });
    const path = s?.reports?.[report];
    const body = path ? await db.get(path) : null;
    return new Response(body, {
      status: body ? 200 : 404,
      headers: {
        ...headers,
        "Content-Type": "application/json",
        "Content-Disposition":
          'attachment; filename="momentum-' + report + '.json"',
      },
    });
  }
  let action;
  if (req.method !== "GET") {
    if (
      req.method !== "POST" ||
      req.headers.get("authorization") !== "Bearer " + code
    )
      return new Response(null, { status: 403 });
    action = await req.text();
    if (!["start", "stop", "reset", ...speedActions].includes(action))
      return new Response(null, { status: 400 });
  }
  const detail =
    req.method === "GET" && new URL(req.url).searchParams.has("paused");
  const result = await update(action, detail);
  if (detail && !result.running)
    headers["Content-Disposition"] =
      'attachment; filename="stopped-run-' + result.number + '.json"';
  return Response.json(result, { headers });
};

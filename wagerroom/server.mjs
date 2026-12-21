import { createServer } from "node:http";
import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  existsSync,
} from "node:fs";
import { extname } from "node:path";
import { api } from "./api.mjs";
import { empty, tick } from "./engine.mjs";
const file = process.env.WR_TEST_FILE || ".runtime/world.json";
mkdirSync(".runtime", { recursive: true });
function store(fn) {
  const original = existsSync(file) ? readFileSync(file, "utf8") : "";
  const db = original ? JSON.parse(original) : empty();
  const result = fn(db);
  const next = JSON.stringify(db);
  if (next !== original) {
    writeFileSync(file + ".next", next, { mode: 0o600 });
    renameSync(file + ".next", file);
  }
  return result;
}
setInterval(() => store(tick), 5000).unref();
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/game") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 8192) throw Error();
      }
      const r = await api(
        new Request(url, { method: req.method, headers: req.headers, body }),
        store,
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
      return;
    }
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    if (!/^\/[a-z0-9_./-]+$/i.test(path) || path.includes("..")) throw Error();
    const data = readFileSync("public" + path);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".css": "text/css",
        ".mjs": "text/javascript",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".webmanifest": "application/manifest+json",
      }[extname(path)] || "text/plain",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(process.env.PORT || 4179, "127.0.0.1");

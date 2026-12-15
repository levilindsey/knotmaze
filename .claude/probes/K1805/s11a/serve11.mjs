// K1805 s11a (serve11.mjs): K1456 S1c's serve_multi.mjs plus a request log, so a load's network list includes what
// its workers fetched (the page's resource timing does not see a worker's imports or a wasm a worker loads).
//   node serve11.mjs <port> <root> <log.jsonl> tag=<dir under root> ...   ->  http://localhost:<port>/<tag>/
// Each request appends {t: Date.now(), path, bytes, status} to <log.jsonl>; cold11.mjs records t0wall/t1wall per load.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { appendFileSync } from "node:fs";
import { join, extname, normalize } from "node:path";

const [, , portS, root, log, ...maps] = process.argv;
const M = Object.fromEntries(maps.map((s) => { const i = s.indexOf("="); return [s.slice(0, i), join(root, s.slice(i + 1))]; }));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".wasm": "application/wasm", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".txt": "text/plain", ".webp": "image/webp", ".map": "application/json" };
const note = (path, bytes, status) => { try { appendFileSync(log, JSON.stringify({ t: Date.now(), path, bytes, status }) + "\n"); } catch { } };
createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  try {
    const parts = u.pathname.split("/").filter(Boolean);
    const dir = M[parts[0]];
    if (!dir) { res.writeHead(404); res.end("no build " + parts[0]); note(u.pathname, 0, 404); return; }
    let f = normalize(join(dir, ...parts.slice(1).map(decodeURIComponent)));
    if (!f.startsWith(dir)) { res.writeHead(403); res.end(); note(u.pathname, 0, 403); return; }
    if (u.pathname.endsWith("/") || (await stat(f).catch(() => null))?.isDirectory()) f = join(f, "index.html");
    const body = await readFile(f);
    res.writeHead(200, { "Content-Type": TYPES[extname(f)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(body);
    note(u.pathname, body.length, 200);
  } catch { res.writeHead(404); res.end(); note(u.pathname, 0, 404); }
}).listen(+portS, "127.0.0.1", () => console.log(`serving ${Object.keys(M).join(",")} on ${portS}`));

// K1456 S1c: serve several preview builds from one port, each under its own path (the app's Vite base is "./"):
//   node serve_multi.mjs <port> <root> tag=<dir under root> ...   ->  http://localhost:<port>/<tag>/
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";

const [, , portS, root, ...maps] = process.argv;
const M = Object.fromEntries(maps.map((s) => { const i = s.indexOf("="); return [s.slice(0, i), join(root, s.slice(i + 1))]; }));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".wasm": "application/wasm", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".txt": "text/plain", ".webp": "image/webp", ".map": "application/json" };
createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://x");
    const parts = u.pathname.split("/").filter(Boolean);
    const dir = M[parts[0]];
    if (!dir) { res.writeHead(404); res.end("no build " + parts[0]); return; }
    let f = normalize(join(dir, ...parts.slice(1).map(decodeURIComponent)));
    if (!f.startsWith(dir)) { res.writeHead(403); res.end(); return; }
    if (u.pathname.endsWith("/") || (await stat(f).catch(() => null))?.isDirectory()) f = join(f, "index.html");
    const body = await readFile(f);
    res.writeHead(200, { "Content-Type": TYPES[extname(f)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(+portS, "127.0.0.1", () => console.log(`serving ${Object.keys(M).join(",")} on ${portS}`));

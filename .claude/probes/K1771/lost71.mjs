// K1771 s1: who loses the warm-up's WebGL context? Records every getContext on an HTMLCanvasElement (in the document
// or not, size, stack) and every WEBGL_lose_context.loseContext() call (stack), loads the page to its first gf pass,
// and maps the top stack frames through the build's source maps (a sourcemapped build: sm_build.ps1).
//   node lost71.mjs <url> <buildDir> <profileDir> <out.json>
import puppeteer from "puppeteer-core"; import fs from "node:fs"; import path from "node:path";
import { SourceMapConsumer } from "source-map-js";
const [url, buildDir, profileDir, outFile] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 1.5 }, protocolTimeout: 300000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"] });
const out = { url, ctx: [], lose: [], lost: [] };
try {
  const [page] = await browser.pages();
  await page.evaluateOnNewDocument(() => {
    const R = (globalThis.__k71 = { ctx: [], lose: [], lost: [] });
    const g0 = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) {
      const c = g0.call(this, t, o);
      if (c && !this.__k71) { this.__k71 = 1; R.ctx.push({ t: performance.now(), type: t, inDoc: this.isConnected, w: this.width, h: this.height, stack: new Error().stack });
        this.addEventListener("webglcontextlost", () => R.lost.push({ t: performance.now(), inDoc: this.isConnected, w: this.width, h: this.height })); }
      return c;
    };
    for (const C of [globalThis.WebGLRenderingContext, globalThis.WebGL2RenderingContext]) {
      if (!C) continue; const e0 = C.prototype.getExtension;
      C.prototype.getExtension = function (n) {
        const x = e0.call(this, n);
        if (x && n === "WEBGL_lose_context" && !x.__k71) { x.__k71 = 1; const l0 = x.loseContext.bind(x);
          x.loseContext = () => { R.lose.push({ t: performance.now(), canvas: this.canvas?.constructor?.name, stack: new Error().stack }); return l0(); }; }
        return x;
      };
    }
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) { const n = await page.evaluate(() => globalThis.__knotGf?.stats?.passes ?? 0).catch(() => 0); if (n > 0) break; await new Promise((r) => setTimeout(r, 250)); }
  // the compile worker (gf_app.ts startCompileWorker): poll its state up to 50 s after the first pass
  out.cw = [];
  for (let i = 0; i < 50; i++) {
    const c = await page.evaluate(() => { const s = globalThis.__knotGf?.stats; return s ? { t: performance.now(), worker: s.compileWorker, warmed: s.compileWarmed, ready: s.compileReady, issued: s.compileIssued, startAt: s.compileStartAt } : null; }).catch(() => null);
    if (c) out.cw.push(c); if (c && c.worker !== "compiling") break; await new Promise((r) => setTimeout(r, 1000));
  }
  Object.assign(out, await page.evaluate(() => globalThis.__k71));
} finally { await browser.close(); }
// map "at fn (http://host/x/assets/chunk.js:L:C)" frames through <buildDir>/assets/chunk.js.map
const maps = new Map();
const mapFrame = (fr) => {
  const m = /\/assets\/([^/:]+\.js):(\d+):(\d+)/.exec(fr); if (!m) return fr.trim();
  const mp = path.join(buildDir, "assets", m[1] + ".map");
  if (!maps.has(mp)) maps.set(mp, fs.existsSync(mp) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(mp, "utf8"))) : null);
  const c = maps.get(mp); if (!c) return `${m[1]}:${m[2]}:${m[3]}`;
  const o = c.originalPositionFor({ line: +m[2], column: +m[3] - 1 });
  return `${(o.source ?? "?").replace(/^.*node_modules\//, "nm/").replace(/^(\.\.\/)+/, "")}:${o.line} ${o.name ?? ""}`;
};
for (const r of [...out.ctx, ...out.lose]) r.frames = (r.stack ?? "").split("\n").slice(1, 7).map(mapFrame);
for (const r of [...out.ctx, ...out.lose]) delete r.stack;
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`contexts ${out.ctx.length}, loseContext calls ${out.lose.length}, lost events ${out.lost.length}`);
for (const r of out.ctx) console.log(`  ctx ${r.type} inDoc ${r.inDoc} ${r.w}x${r.h} @${r.t.toFixed(0)}: ${r.frames.slice(0, 3).join(" < ")}`);
for (const r of out.lose) console.log(`  lose (${r.canvas}) @${r.t.toFixed(0)}: ${r.frames.slice(0, 4).join(" < ")}`);
const cl = out.cw.at(-1), cf = out.cw[0]; if (cl) console.log(`  compile worker: ${cf.worker} warmed ${cf.warmed} at ${(cf.t / 1000).toFixed(1)} s -> ${cl.worker} warmed ${cl.warmed} at ${(cl.t / 1000).toFixed(1)} s (sources from ${(cl.startAt / 1000).toFixed(1)} s)`);
for (const r of out.lost) console.log(`  lost inDoc ${r.inDoc} ${r.w}x${r.h} @${r.t.toFixed(0)}`);

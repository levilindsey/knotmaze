// K1657 s2: K1604 s12's gwms12.mjs plus a PATCH hook (env PATCH = a JSON [find, replace] list applied to look shaders, as cap40pin's)
// K1604 s12 (s11's gwms11.mjs + stats.inhRows: where each build's inherited rows were baked, tables = the build worker, main = install): main's gap-table cost per build (__knotGf.stats.gwMs: GfGapTable.values plus, on the port,
// gfInheritGw's bake and pack) and the table build (tablesMs), on one warmed profile, for SEC seconds after gf's
// first pass. rest_gpu.mjs's launch. Run under the perf lock (run12b.ps1).
//   node gwms12.mjs <profileDir> <out.json> <url>   env SEC (default 12)
import puppeteer from "puppeteer-core";
import { writeFileSync, readFileSync } from "node:fs";
const [, , profileDir, outFile, url] = process.argv;
const SEC = +(process.env.SEC ?? 12);
const PT = process.env.PATCH ? JSON.parse(readFileSync(process.env.PATCH, "utf8")) : [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  let lost = 0;
  await page.exposeFunction("__k11lost", () => { lost++; });
  await page.evaluateOnNewDocument(() => { addEventListener("webglcontextlost", () => window.__k11lost(), true); });
  await page.evaluateOnNewDocument((PT) => {
    window.__patchHits = 0; if (!PT.length) return;
    const P = WebGL2RenderingContext.prototype; const ss = P.shaderSource;
    P.shaderSource = function (sh, src) { if (src.includes("lkGap")) for (const [a, b] of PT) { const n = src.split(a).length - 1; window.__patchHits += n; src = src.split(a).join(b); } return ss.call(this, sh, src); };
  }, PT);
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  const n0 = await page.evaluate(() => ({ gw: globalThis.__knotGf.stats.gwMs.length, tb: globalThis.__knotGf.stats.tablesMs.length }));
  const tl = []; const tE = Date.now() + SEC * 1000;
  while (Date.now() < tE) { await sleep(2000); tl.push(await page.evaluate(() => { const st = globalThis.__knotGf.stats; return [st.compileIssued, st.compileReady, st.compileWorker, st.compileWarmed, st.passes]; })); }
  const r = await page.evaluate((n0) => {
    const st = globalThis.__knotGf.stats; const p = window.__knotPerf ? window.__knotPerf() : null;
    const s = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const q = (f) => +b[Math.min(b.length - 1, Math.floor(f * b.length))].toFixed(2); return { n: b.length, p50: q(0.5), p90: q(0.9), max: +b[b.length - 1].toFixed(2) }; };
    return { gwMs: s(st.gwMs.slice(n0.gw)), gwMsAll: s(st.gwMs), tablesMs: s(st.tablesMs.slice(n0.tb)), passes: st.passes, compileIssued: st.compileIssued, compileReady: st.compileReady, compileWorker: st.compileWorker, compileWarmed: st.compileWarmed, compileFirstMs: st.compileFirstMs, inhRows: st.inhRows ?? null, switchedMs: st.switchedMs, fallback: st.fallback, perf: p ? { state: p.state, asleep: p.asleep } : null };
  }, n0);
  r.timeline = tl; r.patchHits = await page.evaluate(() => window.__patchHits); r.patch = process.env.PATCH ?? ""; r.contextLost = lost; r.url = url; r.SEC = SEC;
  writeFileSync(outFile, JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r));
} finally { await browser.close(); }



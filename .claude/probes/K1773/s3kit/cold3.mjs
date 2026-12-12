// K1773 s3: one cold load on a fresh profile (K1456 s6's cold1.mjs with ONLYFIRST): when gf's first pass lands
// (__knotGf.stats.passes > 0, the first full picture), plus the collision module's milestones on main and in every
// worker (__knotCollision: fetch+compile ms, when it was ready, when the first collision call ran and on which
// implementation), converted to page ms (origin + ms - the page's timeOrigin). A build without the module reports
// none. Headed, real time, off-screen. Run through run3.ps1 -What cold under the perf lock.
//   node cold3.mjs <url> <freshProfileDir> <out.json> [capSecs=400]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "400"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, first: -1, lost: 0, errors: [], collision: null };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const L = (globalThis.__lost = []);
    const g0 = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) {
      if (!this.__lh) { this.__lh = 1; this.addEventListener("webglcontextlost", () => L.push({ t: performance.now(), inDoc: this.isConnected })); }
      return g0.call(this, t, o);
    };
  });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => ({ now: performance.now(), passes: globalThis.__knotGf?.stats?.passes ?? -1, fallback: globalThis.__knotGf?.stats?.fallback }));
    if (s.passes > 0) { res.first = s.now / 1000; break; }
    if (s.fallback) { res.fallback = s.fallback; break; }
    if (Date.now() - t0 > cap) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  // The first step's start, on both builds: when __knotPerf().substeps (cumulative live stepping, either host) first
  // reads above 0, polled every 50 ms after the first picture (a cold load's first picture comes before any step).
  res.firstStep = -1;
  if (res.first > 0) {
    for (;;) {
      const s = await p.evaluate(() => ({ now: performance.now(), sub: globalThis.__knotPerf?.()?.substeps ?? -1 }));
      if (s.sub > 0) { res.firstStep = s.now / 1000; break; }
      if (Date.now() - t0 > cap) break;
      await new Promise((r) => setTimeout(r, 50));
    }
  }
  const pageOrigin = await p.evaluate(() => performance.timeOrigin);
  const conv = (c) => {
    if (!c) return null;
    const at = (ms) => (ms >= 0 ? +((c.origin + ms - pageOrigin) / 1000).toFixed(3) : -1);
    return { impl: c.impl, firstCallImpl: c.firstCallImpl, compileMs: c.compileMs, error: c.error ?? "", loadStartS: at(c.loadStartMs), readyS: at(c.readyMs), firstCallS: at(c.firstCallMs), raw: c };
  };
  const main = await p.evaluate(() => globalThis.__knotCollision ?? null).catch(() => null);
  const workers = [];
  for (const w of p.workers()) { try { const c = await w.evaluate(() => globalThis.__knotCollision ?? null); if (c) workers.push({ url: w.url().split("/").pop(), ...conv(c) }); } catch {} }
  res.collision = { main: conv(main), workers };
  res.lost = await p.evaluate(() => globalThis.__lost.filter((x) => x.inDoc).length);
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const fmt = (c) => (c ? `${c.impl}/${c.firstCallImpl} compile ${c.compileMs} ms start ${c.loadStartS} ready ${c.readyS} first call ${c.firstCallS} s${c.error ? ` err ${c.error}` : ""}` : "none");
console.log(`first ${res.first.toFixed(2)} s  step ${res.firstStep.toFixed(2)} s  lost(inDoc) ${res.lost}  errors ${res.errors.length}  main: ${fmt(res.collision?.main)}  workers: ${res.collision?.workers.map((w) => `${w.url.replace(/-[\w-]{8}\.js$/, "")} ${fmt(w)}`).join("; ") || "none"}`);

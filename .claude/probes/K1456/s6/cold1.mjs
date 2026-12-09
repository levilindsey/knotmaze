// K1456 S6: one cold rp=gf load on a fresh profile (real time, headed, off-screen): when gf's first pass lands
// (__knotGf.stats.passes > 0), the compile counters, every webglcontextlost on a canvas in the document, and the
// fallback; then it waits for every program (compileWorker done, compileReady = compileIssued) unless ONLYFIRST=1.
//   node cold1.mjs <url> <freshProfileDir> <out.json> [capSecs=400]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "400"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, first: -1, all: -1, lost: [], samples: [], errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((cpar) => {
    if (cpar) globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), cpar: +cpar };
    const L = (globalThis.__lost = []);
    const g0 = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) {
      if (!this.__lh) { this.__lh = 1; this.addEventListener("webglcontextlost", () => L.push({ t: performance.now(), inDoc: this.isConnected, w: this.width, h: this.height })); }
      return g0.call(this, t, o);
    };
  }, process.env.CPAR ?? "");
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  const snap = () => p.evaluate(() => {
    const G = globalThis.__knotGf; const s = G?.stats;
    return { now: performance.now(), passes: s?.passes ?? -1, issued: s?.compileIssued, ready: s?.compileReady, worker: s?.compileWorker,
      warmed: s?.compileWarmed, switched: s?.switchedMs, fallback: s?.fallback, lost: globalThis.__lost.length };
  });
  let last = null;
  for (;;) {
    const s = await snap(); last = s;
    if (res.samples.length === 0 || s.passes !== res.samples.at(-1).passes && res.samples.at(-1).passes <= 0 || s.ready !== res.samples.at(-1).ready || s.worker !== res.samples.at(-1).worker) res.samples.push(s);
    if (res.first < 0 && s.passes > 0) res.first = s.now / 1000;
    const done = s.worker !== "compiling" && s.worker !== "" && s.issued > 0 && s.ready === s.issued;
    if (res.first >= 0 && (process.env.ONLYFIRST === "1" || done)) { if (done) res.all = s.now / 1000; break; }
    if (s.fallback) break;
    if (Date.now() - t0 > cap) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  res.final = last;
  res.lost = await p.evaluate(() => globalThis.__lost);
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
console.log(`first ${res.first.toFixed(1)} s  all ${res.all.toFixed(1)} s  lost ${res.lost.length} (inDoc ${res.lost.filter((x) => x.inDoc).length})  fallback "${res.final?.fallback ?? ""}"  issued ${res.final?.issued} ready ${res.final?.ready} worker ${res.final?.worker}  errors ${res.errors.length}`);

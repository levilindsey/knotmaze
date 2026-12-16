// K1805 s11b (cold11b.mjs): s11a's cold11.mjs plus TRACE=<trace.json> (Chrome tracing from before the navigation to the end
// condition: the renderer, GPU and browser processes; categories below) and a console.timeStamp('k11b-t0') at document start
// (its performance.now() in res.k.ts0) so the trace's clock maps onto the page's.
// From s11a: One load of a link on a profile the caller names
// (fresh = cold; the same one again = the second visit). From navigation (page performance.now()): gf's first pass,
// the first FULL picture (`full`: compileLog.quick.full when WebGL's quick tier showed, else the first pass), the
// loader gone; the backend chosen and why (__knotGfBackend / Why / Note at the end, the record under auto); and the
// start's costs: navigation timing (DCL, load), each page resource (start, end, bytes), the main thread's long tasks
// (PerformanceObserver longtask: count and total before `full`), gf's program log (each program's ask and done),
// __knotLoaderT0, and the wall clock at navigation (t0wall) so serve11.mjs's request log can be cut per load.
//   node cold11.mjs <url> <profileDir> <out.json> [capSecs=150]
// env: PRE=<ms> wait after launch before navigating; WAITRV=1 end 1 s after the reveal ends (else 1 s after `full`);
//   FLAGS="<extra chrome args, space separated>"; SHOT=<png> screenshot at the end (HOLD=<ms> before it);
//   STAY=<ms> keep the page open that long after the end condition (a returning player's first visit ran on);
//   NOGPU=1 takes navigator.gpu away before any script runs (task 5: Chrome 158 keeps it under both WebGPU switches).
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , url, prof, out, capArg = "150"] = process.argv;
const cap = +capArg * 1000;
const extra = (process.env.FLAGS ?? "").split(" ").filter(Boolean);
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...extra],
});
const res = { url, flags: extra, errors: [], warns: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error") res.errors.push(("console: " + t).slice(0, 300));
    else if (/K1805/.test(t)) res.warns.push(t.slice(0, 400));
  });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  if (process.env.NOGPU === "1") { res.nogpu = true; await p.evaluateOnNewDocument(() => { Object.defineProperty(Navigator.prototype, "gpu", { get: () => undefined, configurable: true }); }); }
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, lost: 0, rvOn: -1, rvOff: -1, lt: [], ts0: performance.now() });
    try { console.timeStamp("k11b-t0"); } catch { }
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch { }
    let n = 0;
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      if (K.pass1 > 0 && K.rvOff < 0 && (n++ & 1) === 0) {
        const rv = G?.compileLog?.rv;
        if (rv && K.rvOn < 0) K.rvOn = now();
        else if (rv === false && K.rvOn >= 0) K.rvOff = now();
      }
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
  });
  if (process.env.PRE) { res.pre = +process.env.PRE; await new Promise((r) => setTimeout(r, +process.env.PRE)); }
  const TR = process.env.TRACE;
  if (TR) await p.tracing.start({ path: TR, categories: ['toplevel', 'gpu', 'gpu.dawn', 'disabled-by-default-gpu.dawn', 'webgpu', 'disabled-by-default-webgpu', 'gpu.service', 'disabled-by-default-gpu.service', 'gpu.angle', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'v8.execute', 'loading', 'blink.user_timing', 'ipc', 'mojom', 'disabled-by-default-gpu.decoder', 'gpu.capture', 'shader', 'disk_cache', 'net', 'base', 'browser', 'navigation', 'renderer.scheduler', 'cc'] });
  const t0 = Date.now();
  res.t0wall = t0;
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => {
      const q = globalThis.__knotGf?.compileLog?.quick;
      return { pass1: globalThis.__k.pass1, rvOff: globalThis.__k.rvOff, now: performance.now(), fb: globalThis.__knotGf?.stats?.fallback, qs: q?.shown ?? -1, qf: q?.full ?? -1 };
    });
    const full = s.qs >= 0 ? s.qf : s.pass1;
    if (s.pass1 > 0 && full > 0 && s.now - full > 1000 && (!process.env.WAITRV || (s.rvOff > 0 && s.now - s.rvOff > 1000))) break;
    if (s.fb && !res.fallback) res.fallback = s.fb;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (process.env.STAY) await new Promise((r) => setTimeout(r, +process.env.STAY));
  if (TR) await p.tracing.stop();
  Object.assign(res, await p.evaluate(() => {
    const G = globalThis.__knotGf;
    const st = G?.stats ?? {};
    const cl = G?.compileLog ?? {};
    const q = cl.quick ?? null;
    const nav = performance.getEntriesByType("navigation")[0];
    const r1 = (x) => Math.round(x);
    let rec = null; try { rec = localStorage.getItem("knotmaze.gfWgpu"); } catch { }
    const W = globalThis.__knotGfWg ?? null;
    return { k: globalThis.__k, wg: W ? { adapterAt: W.adapterAt, deviceAt: W.deviceAt, firstDrawAt: W.firstDrawAt, firstCompAt: W.firstCompAt, fail: W.fail ?? null, format: W.format ?? null, misses: W.misses ?? [], jobs: (W.jobs ?? []).map((j) => ({ kind: j.kind, at: j.at, translatedAt: j.translatedAt, readyAt: j.readyAt, from: j.from })) } : null,
      backend: globalThis.__knotGfBackend ?? null, why: globalThis.__knotGfBackendWhy ?? null, note: globalThis.__knotGfBackendNote ?? null,
      remembered: globalThis.__knotGfWgRemembered ?? null, record: rec, quick: q,
      gf: { worker: st.compileWorker, passes: st.passes, composites: st.composites, fallback: st.fallback },
      prog: (cl.pass ?? []).map((e) => [e.set, e.kind, r1(e.at), r1(e.done)]),
      loaderT0: globalThis.__knotLoaderT0 ?? -1,
      nav: nav ? { rs: r1(nav.responseStart), re: r1(nav.responseEnd), di: r1(nav.domInteractive), dcl: r1(nav.domContentLoadedEventEnd), load: r1(nav.loadEventEnd) } : null,
      resources: performance.getEntriesByType("resource").map((e) => [e.name.replace(/^.*\/assets\//, "").replace(/^https?:\/\/[^/]+/, ""), r1(e.startTime), r1(e.responseEnd), e.transferSize, e.initiatorType]),
      stamp: document.title, ua: navigator.userAgent, gpu: !!navigator.gpu };
  }));
  res.full = res.quick && res.quick.shown >= 0 ? res.quick.full : (res.k?.pass1 ?? -1);
  const lt = res.k?.lt ?? [];
  const before = lt.filter(([s]) => res.full < 0 || s < res.full);
  res.ltN = before.length; res.ltMs = before.reduce((a, [, d]) => a + d, 0);
  if (process.env.SHOT) {
    if (process.env.HOLD) await new Promise((r) => setTimeout(r, +process.env.HOLD));
    await p.screenshot({ path: process.env.SHOT });
  }
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
res.t1wall = Date.now();
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const K = res.k ?? {};
const W = res.wg;
const wgs = W ? ` | wg adapter ${s(W.adapterAt)} device ${s(W.deviceAt)} draw1 ${s(W.firstDrawAt)} comp1 ${s(W.firstCompAt)} fmt ${W.format}${W.fail ? " FAIL " + String(W.fail).slice(0, 100) : ""}` : "";
console.log(`full ${s(res.full)} pass1 ${s(K.pass1)} quick ${s(res.quick?.shown)} shown ${s(K.shown)} dcl ${s(res.nav?.dcl)} lt ${res.ltN}/${res.ltMs}ms backend ${res.backend} why "${String(res.why ?? "").slice(0, 80)}" rec ${res.record ? "yes" : "no"} lost ${K.lost ?? "-"}${wgs}` +
  `${res.fallback ? " fb " + res.fallback : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 100) : ""}`);

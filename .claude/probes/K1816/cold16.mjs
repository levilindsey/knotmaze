// K1816 s-cold: K1773 s3's cold3.mjs plus a per-phase timeline, to say in WHICH phase one build's cold first
// picture is later. One load on a fresh profile, headed, real time, off-screen. All times are seconds on the page's
// clock (performance.timeOrigin of the page; worker clocks converted through their own timeOrigin):
//   nav      responseEnd / domInteractive / DOMContentLoaded / load (navigation timing)
//   res      each script / wasm resource's responseEnd (main and worker resource timing)
//   hooks    when main first assigned __knotPerf (probe hooks: main.ts evaluated that far), __knotWarmup, __knotGf
//   workers  each Worker's construction (name) and its first message of each type / compile-worker program
//   warm     the K307 warm-up's wave 1 submit/done and its gate (__knotWarmup())
//   gl       main's own linkProgram calls (count, first, last) and when each program reported complete
//   gfc      gf's compile worker: each program's { idx, done, ms } message (its link, off main)
//   host     the physics worker host's gate (spawn, hello, init, ready, heard, accept)
//   coll     the collision module in each worker (fetch start, ready, first call)
//   first    gf's first pass (__knotGf.stats.passes > 0); step = the first live substep
//   long     main's long tasks over 200 ms (start, ms)
//   node cold16.mjs <url> <freshProfileDir> <out.json> [capSecs=400]
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "400"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, first: -1, firstStep: -1, lost: 0, errors: [] };
const r3 = (ms) => (ms >= 0 ? +(ms / 1000).toFixed(3) : -1);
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
    const T = (globalThis.__k16 = { hooks: {}, workers: [], gl: { links: 0, firstLink: -1, lastLink: -1, done: [] }, long: [] });
    for (const k of ["__knotPerf", "__knotWarmup", "__knotGf"]) {
      let v;
      Object.defineProperty(window, k, { configurable: true, enumerable: true, get() { return v; }, set(x) { if (!(k in T.hooks)) T.hooks[k] = performance.now(); v = x; } });
    }
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        const rec = { name: o?.name ?? "", url: String(u).split("/").pop(), at: performance.now(), types: {}, msgs: [] };
        T.workers.push(rec);
        this.addEventListener("message", (e) => {
          const d = e.data, t = performance.now();
          if (d && typeof d === "object" && (typeof d.idx === "number" || d.all || d.error)) {
            if (rec.msgs.length < 64) rec.msgs.push({ t, idx: d.idx, done: d.done, ms: d.ms, all: d.all, error: d.error });
          } else {
            const k = d && typeof d === "object" && typeof d.type === "string" ? d.type : typeof d;
            if (!(k in rec.types)) rec.types[k] = t;
          }
        });
      }
    };
    const P = WebGL2RenderingContext.prototype, lp = P.linkProgram, gp = P.getProgramParameter;
    const seen = new WeakSet();
    P.linkProgram = function (pr) { const t = performance.now(); T.gl.links++; if (T.gl.firstLink < 0) T.gl.firstLink = t; T.gl.lastLink = t; return lp.call(this, pr); };
    P.getProgramParameter = function (pr, pn) {
      const v = gp.call(this, pr, pn);
      if ((pn === 0x91b1 || pn === 0x8b82) && v && pr && !seen.has(pr)) { seen.add(pr); if (T.gl.done.length < 200) T.gl.done.push(performance.now()); }
      return v;
    };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 200 && T.long.length < 200) T.long.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch {}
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
  // Everything main knows, read at the first picture.
  const m = await p.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    const res = {};
    for (const e of performance.getEntriesByType("resource")) {
      const k = e.name.split("/").pop().split("?")[0];
      if (/\.(js|wasm)$/.test(k)) res[k.replace(/-[\w-]{8}(\.\w+)$/, "$1")] = [e.startTime, e.responseEnd];
    }
    let warm = null;
    try { const r = globalThis.__knotWarmup?.(); if (r) warm = { parallel: r.parallel, gateOpenAt: r.gateOpenAt, wave1: r.wave1 && { n: r.wave1.names.length, submitAt: r.wave1.submitAt, doneAt: r.wave1.doneAt, timedOut: r.wave1.timedOut }, firstPollMs: r.firstPollMs, polls: r.polls, pollMsMax: r.pollMsMax, failures: r.failures.length }; } catch {}
    const gs = {};
    const st = globalThis.__knotGf?.stats ?? {};
    for (const [k, v] of Object.entries(st)) if (v === null || ["number", "string", "boolean"].includes(typeof v)) gs[k] = v;
    let host = {};
    try { const h = globalThis.__knotPerf?.()?.host; if (h) for (const [k, v] of Object.entries(h)) if (v === null || ["number", "string", "boolean"].includes(typeof v)) host[k] = v; } catch {}
    return { origin: performance.timeOrigin, nav: n && { responseEnd: n.responseEnd, domInteractive: n.domInteractive, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd }, res, warm, gf: gs, host, k16: globalThis.__k16 };
  });
  res.main = m;
  // The first live substep (K1773 s3's rule: polled every 50 ms after the first picture).
  if (res.first > 0) {
    for (;;) {
      const s = await p.evaluate(() => ({ now: performance.now(), sub: globalThis.__knotPerf?.()?.substeps ?? -1 }));
      if (s.sub > 0) { res.firstStep = s.now / 1000; break; }
      if (Date.now() - t0 > cap) break;
      await new Promise((r) => setTimeout(r, 50));
    }
  }
  const workers = [];
  for (const w of p.workers()) {
    try {
      const c = await w.evaluate(() => ({
        origin: performance.timeOrigin,
        coll: globalThis.__knotCollision ?? null,
        res: performance.getEntriesByType("resource").filter((e) => /\.(js|wasm)$/.test(e.name.split("?")[0])).map((e) => [e.name.split("/").pop().replace(/-[\w-]{8}(\.\w+)$/, "$1"), e.startTime, e.responseEnd]),
      }));
      const d = c.origin - m.origin;
      const at = (ms) => (ms >= 0 ? r3(ms + d) : -1);
      workers.push({ url: w.url().split("/").pop().replace(/-[\w-]{8}(\.\w+)$/, "$1"), originS: r3(d),
        coll: c.coll && { impl: c.coll.impl, firstCallImpl: c.coll.firstCallImpl, compileMs: c.coll.compileMs, error: c.coll.error, loadStartS: at(c.coll.loadStartMs), readyS: at(c.coll.readyMs), firstCallS: at(c.coll.firstCallMs) },
        res: c.res.map(([k, s, e]) => [k, at(s), at(e)]) });
    } catch {}
  }
  res.workers = workers;
  res.lost = await p.evaluate(() => globalThis.__lost.filter((x) => x.inDoc).length);
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
// One line: the phases in page seconds.
const m = res.main ?? {};
const k = m.k16 ?? { hooks: {}, workers: [], gl: { done: [] }, long: [] };
const gfc = k.workers.find((w) => w.name === "knot-gf-compile");
const phys = k.workers.find((w) => /physics/.test(w.url));
const coll = (res.workers ?? []).find((w) => w.coll)?.coll;
const h = m.host ?? {};
const longS = (k.long ?? []).reduce((s, [, d]) => s + d, 0);
const parts = [
  `first ${res.first.toFixed(2)}`, `step ${res.firstStep.toFixed(2)}`,
  `dcl ${r3(m.nav?.dcl ?? -1)}`, `perfHook ${r3(k.hooks.__knotPerf ?? -1)}`, `gfHook ${r3(k.hooks.__knotGf ?? -1)}`,
  `physW ${r3(phys?.at ?? -1)} ready ${r3(h.readyAt ?? -1)} accept ${r3(h.acceptAt ?? -1)}`,
  `wasm ${coll ? coll.readyS : "-"}`,
  `warm1 ${r3(m.warm?.wave1?.submitAt ?? -1)}-${r3(m.warm?.wave1?.doneAt ?? -1)} gate ${r3(m.warm?.gateOpenAt ?? -1)}`,
  `gfc ${r3(gfc?.at ?? -1)} [${(gfc?.msgs ?? []).filter((x) => typeof x.idx === "number").map((x) => `${x.idx}:${r3(x.t)}`).join(" ")}]`,
  `long ${(longS / 1000).toFixed(1)}s/${(k.long ?? []).length}`, `lost ${res.lost}`, `err ${res.errors.length}`,
];
console.log(parts.join("  "));

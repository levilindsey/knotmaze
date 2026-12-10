// K1456 S11: S9's t9.mjs plus the where-the-time-goes record of one cold rp=gf load: page timeOrigin, nav and
// script resource timings, long tasks, the gf app's creation (__knotGf appears), stats.compileStartAt, each compile
// worker link's start and end (needs a build whose worker stamps its messages: .prb, S11's probe patch), the app's
// own link count over time (stats.compileReady) and gf's first pass. Prints one breakdown line.
//   node t11.mjs <url> <freshProfileDir> <out.json> [capSecs=300]
// env: CPAR=<n> sets __knotGfOpts.cpar; WAITALL=1 waits for every program linked; NOGF=1 waits for the shown maze.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "300"] = process.argv;
const cap = +capArg * 1000;
const nogf = process.env.NOGF === "1";
const cpar = process.env.CPAR ? +process.env.CPAR : null;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, cpar, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((cp) => {
    if (cp != null) globalThis.__knotGfOpts = Object.assign(globalThis.__knotGfOpts ?? {}, { cpar: cp });
    if (location.search.includes("k11nowarm")) globalThis.__k11NoWarm = true;
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, gfAt: -1, lt: [], rdy: [], wk: { created: -1, srcAt: -1, n: 0, orders: [], done: [] } });
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([Math.round(e.startTime), Math.round(e.duration)]); })
        .observe({ type: "longtask", buffered: true });
    } catch { /* none */ }
    // every main-thread link: [t, fragment chars, vertex chars] (the worker's own contexts are not seen here)
    K.links = [];
    for (const P of [globalThis.WebGL2RenderingContext?.prototype, globalThis.WebGLRenderingContext?.prototype]) {
      if (!P) continue;
      const l0 = P.linkProgram;
      P.linkProgram = function (prog) {
        let fs = 0, vs = 0;
        try { for (const sh of this.getAttachedShaders(prog) ?? []) { const n = (this.getShaderSource(sh) ?? "").length; if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER) fs = n; else vs = n; } } catch { /* none */ }
        K.links.push([Math.round(now()), fs, vs]);
        return l0.call(this, prog);
      };
    }
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        this.__cw = o?.name === "knot-gf-compile";
        if (this.__cw) {
          K.wk.created = now();
          this.addEventListener("message", (e) => K.wk.done.push({ t: now(), idx: e.data?.idx, all: !!e.data?.all, error: e.data?.error, prb: e.data?.prb }));
        }
      }
      postMessage(m, ...r) {
        if (this.__cw) {
          if (m?.sources) { K.wk.srcAt = now(); K.wk.n = m.sources.length; K.wk.par = m.par; K.wk.order0 = m.order; K.wk.first = m.first; K.wk.lens = m.sources.map(([, f]) => f.length); }
          else if (m?.order) K.wk.orders.push({ t: now(), order: m.order });
        }
        return super.postMessage(m, ...r);
      }
    };
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      if (K.gfAt < 0 && G) K.gfAt = now();
      const rd = G?.stats?.compileReady;
      if (rd != null && rd !== K.rdyLast) { K.rdyLast = rd; K.rdy.push([Math.round(now()), rd]); }
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
  }, cpar);
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => ({ pass1: globalThis.__k.pass1, shown: globalThis.__k.shown, now: performance.now(), fb: globalThis.__knotGf?.stats?.fallback, all: (globalThis.__k.wk.done.find((d) => d.all) ?? { t: -1 }).t }));
    if (!nogf && s.pass1 > 0 && s.now - s.pass1 > 1000 && (process.env.WAITALL !== "1" || s.all > 0)) break;
    if (nogf && s.shown > 0 && s.now - s.shown > 1500) break;
    if (s.fb && !res.fallback) res.fallback = s.fb;
    if (res.fallback && s.shown > 0 && s.now - s.shown > 1500) break;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  Object.assign(res, await p.evaluate(() => {
    const K = globalThis.__k; const G = globalThis.__knotGf?.stats;
    const nav = performance.getEntriesByType("navigation")[0];
    const rs = performance.getEntriesByType("resource").filter((r) => /\.js/.test(r.name))
      .map((r) => [r.name.split("/").pop().slice(0, 40), Math.round(r.startTime), Math.round(r.responseEnd)]);
    return {
      T0: performance.timeOrigin, rs, csa: G?.compileStartAt,
      nav: nav ? { rEnd: Math.round(nav.responseEnd), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) } : null,
      k: K, gf: G ? { worker: G.compileWorker, issued: G.compileIssued, ready: G.compileReady, passes: G.passes, start: G.compileStart } : null,
    };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const K = res.k ?? { wk: { done: [] }, lt: [] };
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const rel = (a) => (a == null ? -1 : a - res.T0);
const links = K.wk.done.filter((d) => typeof d.idx === "number");
const pr = links.slice(0, 4).map((d) => `${d.idx}(${((K.wk.lens ?? [])[d.idx] / 1000).toFixed(0)}k) ${s(rel(d.prb?.s))}-${s(rel(d.prb?.e))}`).join(" ");
const p0 = links[0]?.prb;
const ltPre = K.lt.filter(([a]) => a < K.wk.created).reduce((x, [, d]) => x + d, 0);
console.log(`dcl ${s(res.nav?.dcl)} gfApp ${s(K.gfAt)} csa ${s(res.csa)} worker ${s(K.wk.created)} mod ${s(rel(p0?.mod))} recv ${s(rel(p0?.recv))} first [${K.wk.first}] par ${K.wk.par}` +
  ` | ${pr} | rdy ${K.rdy.slice(0, 5).map(([t, n]) => `${n}@${s(t)}`).join(" ")} | pass1 ${s(K.pass1)} shown ${s(K.shown)} lt<wk ${ltPre}ms` +
  `${res.fallback ? " fb " + res.fallback : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 80) : ""}`);

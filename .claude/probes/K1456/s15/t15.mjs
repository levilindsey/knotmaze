// K1456 S15: S11's t11.mjs plus what S15 changes and measures on one cold (or warm) load:
// - the boot: when main posted { boot } to the compile worker, the worker's report at adoption (stats.compileBoot);
// - each worker link's start and end (.prb, stamped by S15's worker; master's worker has none: its first link
//   starts on the sources message, srcAt), when main HEARD the first programs, gf's first pass and the shown maze;
// - polling cost before the first picture: every main-thread COMPLETION_STATUS_KHR read (count, ms; the same hook
//   on both builds; today's warm-up reads it too) and S15's own stats.pollMs / polls;
// - the warm-up's wave 1 (__knotWarmup: submitAt, doneAt) and the long tasks, for K1757;
// - stats.compileRouteAt (K1759) and waitFrames.
//   node t15.mjs <url> <freshProfileDir> <out.json> [capSecs=300]
// env: CPAR=<n> sets __knotGfOpts.cpar; WAITALL=1 waits for every program linked; NOGF=1 waits for the shown maze;
//      THR=<n> sets CDP CPU throttling (n > 1) before navigation.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "300"] = process.argv;
const cap = +capArg * 1000;
const nogf = process.env.NOGF === "1";
const cpar = process.env.CPAR ? +process.env.CPAR : null;
const thr = process.env.THR ? +process.env.THR : 1;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, cpar, thr, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  if (thr > 1) await (await p.createCDPSession()).send("Emulation.setCPUThrottlingRate", { rate: thr });
  await p.evaluateOnNewDocument((cp, ng) => {
    if (cp != null) globalThis.__knotGfOpts = Object.assign(globalThis.__knotGfOpts ?? {}, { cpar: cp });
    if (location.search.includes("k11nowarm")) globalThis.__k11NoWarm = true;
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, gfAt: -1, lt: [], rdy: [], cs: { n: 0, ms: 0 },
      wk: { created: -1, bootPost: -1, srcAt: -1, n: 0, orders: [], done: [] } });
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
      // the polling cost: every COMPLETION_STATUS_KHR read before the first picture (gf's pass1, or shown)
      const g0 = P.getProgramParameter;
      P.getProgramParameter = function (prog, pn) {
        if (pn !== 0x91b1 || K.pass1 >= 0 || (ng && K.shown >= 0)) return g0.call(this, prog, pn);
        const a = now();
        const r = g0.call(this, prog, pn);
        K.cs.n++; K.cs.ms += now() - a;
        return r;
      };
    }
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        this.__cw = o?.name === "knot-gf-compile";
        if (this.__cw) {
          if (K.wk.created < 0) K.wk.created = now();
          this.addEventListener("message", (e) => K.wk.done.push({ t: now(), idx: e.data?.idx, all: !!e.data?.all, error: e.data?.error, prb: e.data?.prb, boot: e.data?.boot }));
        }
      }
      postMessage(m, ...r) {
        if (this.__cw) {
          if (m?.boot) K.wk.bootPost = now();
          else if (m?.sources) { K.wk.srcAt = now(); K.wk.n = m.sources.length; K.wk.par = m.par; K.wk.order0 = m.order; K.wk.first = m.first; K.wk.lens = m.sources.map(([, f]) => f.length); }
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
  }, cpar, nogf);
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => ({ pass1: globalThis.__k.pass1, shown: globalThis.__k.shown, now: performance.now(), fb: globalThis.__knotGf?.stats?.fallback, all: (globalThis.__k.wk.done.find((d) => d.all) ?? { t: -1 }).t, route: globalThis.__knotGf?.stats?.compileRouteAt ?? -1 }));
    // WAITALL=1 waits for the worker's "all"; WAITALL=route for stats.compileRouteAt (K1759, the route's programs).
    const wa = process.env.WAITALL;
    if (!nogf && s.pass1 > 0 && s.now - s.pass1 > 1000 && (wa === "route" ? s.route > 0 : wa !== "1" || s.all > 0)) break;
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
    let wu = null;
    try { const w = globalThis.__knotWarmup?.(); if (w) wu = { w1s: w.wave1?.submitAt ?? -1, w1d: w.wave1?.doneAt ?? -1, w1to: !!w.wave1?.timedOut, gate: w.gateOpenAt ?? -1, par: w.parallel, late: w.lateEnabled }; } catch { /* none */ }
    return {
      T0: performance.timeOrigin, rs, csa: G?.compileStartAt, wu,
      nav: nav ? { rEnd: Math.round(nav.responseEnd), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) } : null,
      k: K, gf: G ? { worker: G.compileWorker, issued: G.compileIssued, ready: G.compileReady, passes: G.passes, start: G.compileStart,
        bootAt: G.compileBootAt ?? null, boot: G.compileBoot ?? null, route: G.compileRouteAt ?? null, pollMs: G.pollMs ?? null, polls: G.polls ?? null,
        wf: G.waitFrames ?? null, sw: G.switchedMs ?? null } : null,
    };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const K = res.k ?? { wk: { done: [] }, lt: [], cs: { n: 0, ms: 0 } };
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const rel = (a) => (a == null ? -1 : a - res.T0);
const links = K.wk.done.filter((d) => typeof d.idx === "number");
const first = K.wk.first ?? [];
const fl = links.filter((d) => first.includes(d.idx));
const l0 = links.reduce((m, d) => (d.prb?.s != null ? Math.min(m, rel(d.prb.s)) : m), Infinity);
const fe = fl.reduce((m, d) => (d.prb?.e != null ? Math.max(m, rel(d.prb.e)) : m), -1);
const heard = fl.length >= first.length && first.length ? fl.reduce((m, d) => Math.max(m, d.t), -1) : -1;
const end = nogf ? K.shown : K.pass1;
const ltPre = K.lt.filter(([a]) => end < 0 || a < end);
const ltSum = ltPre.reduce((x, [, d]) => x + d, 0);
const ltMax = ltPre.reduce((x, [, d]) => Math.max(x, d), 0);
const g = res.gf ?? {};
const bo = g.boot;
const wu = res.wu;
console.log(`wk ${s(K.wk.created)} bpost ${s(K.wk.bootPost)} src ${s(K.wk.srcAt)} l0 ${s(Number.isFinite(l0) ? l0 : -1)} fe ${s(fe)} heard ${s(heard)}` +
  ` pass1 ${s(K.pass1)} shown ${s(K.shown)} route ${s(g.route)} all ${s((K.wk.done.find((d) => d.all) ?? { t: -1 }).t)}` +
  ` | cs ${K.cs.n}/${K.cs.ms.toFixed(1)}ms poll ${g.polls ?? "-"}/${g.pollMs != null ? g.pollMs.toFixed(1) : "-"}ms wf ${g.wf ?? "-"}` +
  ` | w1 ${s(wu?.w1s)}-${s(wu?.w1d)}${wu?.w1to ? " TO" : ""} lt ${ltSum}/${ltMax}ms` +
  ` | boot ${bo ? `${bo.n}p linked ${bo.linked} miss ${bo.miss} same ${bo.same}${bo.err ? " err " + bo.err : ""}` : "-"}` +
  `${res.fallback ? " fb " + res.fallback : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 80) : ""}`);

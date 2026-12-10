// K1738 s1 step 1: one cold rp=gf load on a fresh profile (real time, headed, off-screen). Times from navigation
// start (performance.now) of: the gf compile worker's creation (knot-gf-compile), its sources' post (the worker's
// first link starts as they arrive), each program it reports linked, every link the page itself issues on a main-
// thread WebGL2 context (today's renderer's warm-up programs and gf's own cache-hit links, told apart by whether
// the fragment source is one the worker got), __knotGf's appearance (the gf app created), gf's first pass
// (stats.passes > 0, polled every 20 ms), the load's show (the loader hidden), and whether a gf build or
// compile worker exists at all (a load without rp=gf must create none).
//   node t1.mjs <url> <freshProfileDir> <out.json> [capSecs=300]
// ONLYFIRST=1 (default) stops at the first gf pass + 1 s; NOGF=1 waits for the first frame of the shown maze
// (the loader hidden) instead, for a load without rp=gf.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "300"] = process.argv;
const cap = +capArg * 1000;
const nogf = process.env.NOGF === "1";
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const res = { url, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { load: -1, app: -1, pass1: -1, shown: -1, live: -1, workers: [], wk: { created: -1, srcAt: -1, n: 0, orders: [], done: [] }, page: [] });
    addEventListener("load", () => { K.load = now(); });
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        K.workers.push({ t: now(), name: o?.name ?? String(u).slice(-40) });
        this.__cw = o?.name === "knot-gf-compile";
        if (this.__cw) { K.wk.created = now(); this.addEventListener("message", (e) => K.wk.done.push({ t: now(), idx: e.data?.idx, all: !!e.data?.all, error: e.data?.error })); }
      }
      postMessage(m, ...r) {
        if (this.__cw) {
          if (m?.sources) { K.wk.srcAt = now(); K.wk.n = m.sources.length; K.wk.par = m.par; K.wk.order0 = m.order; globalThis.__kSrc = m.sources.map(([, f]) => f); }
          else if (m?.order) K.wk.orders.push({ t: now(), order: m.order });
        }
        return super.postMessage(m, ...r);
      }
    };
    const P = WebGL2RenderingContext.prototype;
    const src = new WeakMap(), rec = new WeakMap(), att = new WeakMap();
    const fsOf = new Map();
    const o = { ss: P.shaderSource, as: P.attachShader, lp: P.linkProgram, gpp: P.getProgramParameter };
    P.shaderSource = function (s, x) { src.set(s, x); return o.ss.call(this, s, x); };
    P.attachShader = function (pr, s) { (att.get(pr) ?? att.set(pr, []).get(pr)).push(s); return o.as.call(this, pr, s); };
    // K1744: each link's program name (pixi's SHADER_NAME define, either stage) and every status read that blocked
    // the page for 30 ms or more (K.blk), plus every rAF gap of 150 ms or more (K.gaps)
    K.blk = []; K.gaps = [];
    P.linkProgram = function (pr) {
      const all = (att.get(pr) ?? []).map((s) => src.get(s) ?? "");
      const fs = all.filter((x) => !/gl_Position/.test(x)).sort((a, c) => c.length - a.length)[0] ?? "";
      const nm = all.map((x) => /#define[ \t]+SHADER_NAME[ \t]+(\S+)/.exec(x)?.[1]).find(Boolean) ?? "";
      if (K.page.length < 300) { const r = { issue: now(), ready: -1, fs: fs.length, nm }; rec.set(pr, r); K.page.push(r); fsOf.set(r, fs); }
      return o.lp.call(this, pr);
    };
    P.getProgramParameter = function (pr, n) {
      const t0 = now();
      const v = o.gpp.call(this, pr, n);
      const t1 = now();
      const r = rec.get(pr);
      if (t1 - t0 >= 30 && K.blk.length < 100) K.blk.push({ t: t0, ms: Math.round(t1 - t0), nm: r?.nm ?? "?", fs: r?.fs ?? -1, q: n });
      if (r && v === true && r.ready < 0 && (n === 0x91b1 || n === this.LINK_STATUS)) r.ready = t1;
      return v;
    };
    let lastRaf = -1;
    const raf = (t) => { if (lastRaf >= 0 && t - lastRaf >= 150 && K.gaps.length < 300) K.gaps.push({ t: lastRaf, gap: Math.round(t - lastRaf) }); lastRaf = t; requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    globalThis.__kTag = () => { const S = globalThis.__kSrc ?? []; for (const r of K.page) r.widx = S.indexOf(fsOf.get(r)); };
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.app < 0 && G) K.app = now();
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      // the load's show: the trefoil (#knot-loading) faded out after it was up, and the frame loop out of "loading"
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
      let st = null; try { st = globalThis.__knotPerf?.().state; } catch { /* none yet */ }
      if (st === "loading") K.wasLoading = 1;
      if (K.live < 0 && K.wasLoading && st && st !== "loading") K.live = now();
    }, 20);
  });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const s = await p.evaluate(() => ({ pass1: globalThis.__k.pass1, shown: globalThis.__k.shown, now: performance.now(), fb: globalThis.__knotGf?.stats?.fallback }));
    if (!nogf && s.pass1 > 0 && s.now - s.pass1 > 1000) break;
    if (nogf && s.shown > 0 && s.now - s.shown > 1500) break;
    // a fallback: wait for today's renderer's first picture (the loader gone) + 1.5 s
    if (s.fb && !res.fallback) res.fallback = s.fb;
    if (res.fallback && s.shown > 0 && s.now - s.shown > 1500) break;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  Object.assign(res, await p.evaluate(() => {
    globalThis.__kTag();
    const K = globalThis.__k; const G = globalThis.__knotGf?.stats;
    let warm = null; try { warm = globalThis.__knotWarmup?.(); } catch { /* none */ }
    const rt = performance.getEntriesByType("resource").filter((e) => /gf_app|gf_compile_worker|index-/.test(e.name)).map((e) => ({ n: e.name.split("/").pop(), s: Math.round(e.startTime), e: Math.round(e.responseEnd) }));
    return { rt, k: K, gf: G ? { worker: G.compileWorker, issued: G.compileIssued, ready: G.compileReady, passes: G.passes, start: G.compileStart, startAt: G.compileStartAt, earlyOk: G.compileEarlyOk } : null, warm: warm ? JSON.stringify(warm).slice(0, 2000) : null,
      w1: warm?.wave1 ?? null, w2: warm?.wave2 ?? null, wpar: warm?.parallel, wlate: warm?.lateEnabled };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const K = res.k ?? { page: [], wk: { done: [] }, workers: [] };
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const today = K.page.filter((r) => r.widx < 0 && r.fs > 2000);
const gfp = K.page.filter((r) => r.widx >= 0);
const links = K.wk.done.filter((d) => typeof d.idx === "number");
console.log(`worker ${s(K.wk.created)} src ${s(K.wk.srcAt)} order0 [${(K.wk.order0 ?? []).slice(0, 4)}] links ${links.slice(0, 3).map((d) => `${d.idx}@${s(d.t)}`).join(" ")}` +
  ` | today ${today.length} issued ${s(Math.min(...today.map((r) => r.issue)))}-${s(Math.max(...today.map((r) => r.issue)))} ready ${s(Math.min(...today.map((r) => r.ready)))}-${s(Math.max(...today.map((r) => r.ready)))}` +
  ` | gfapp ${s(K.app)} pagegf ${gfp.slice(0, 2).map((r) => `${r.widx}:${s(r.issue)}-${s(r.ready)}`).join(" ")} pass1 ${s(K.pass1)} shown ${s(K.shown)} live ${s(K.live)} load ${s(K.load)}` +
  ` | rt ${(res.rt ?? []).map((r) => `${r.n.slice(0, 8)}:${s(r.s)}-${s(r.e)}`).join(",")} | workers ${K.workers.filter((w) => /^knot/.test(w.name)).map((w) => `${w.name}@${s(w.t)}`).join(",")} start ${res.gf?.start ?? "-"} earlyOk ${res.gf?.earlyOk ?? "-"} fb ${res.fallback ?? ""} err ${res.errors.length}`);
// K1744: a second line: every non-gf page link by name (issue-ready), the worker's links, the longest blocking status
// reads, the frame gaps, and the warm-up's wave 1 (names, submit, done)
const named = K.page.filter((r) => r.widx < 0).map((r) => `${r.nm || "fs" + r.fs}:${s(r.issue)}-${s(r.ready)}`).join(" ");
const blk = [...(K.blk ?? [])].sort((a, c) => c.ms - a.ms).slice(0, 5).map((x) => `${x.nm}@${s(x.t)}+${x.ms}ms`).join(" ");
const gaps = K.gaps ?? [];
const w1 = res.w1;
console.log(`  pages ${named} | wk ${links.map((d) => `${d.idx}@${s(d.t)}`).join(" ")} | blk ${blk} | gaps ${gaps.length} sum ${s(gaps.reduce((a, g) => a + g.gap, 0))} top ${[...gaps].sort((a, c) => c.gap - a.gap).slice(0, 3).map((g) => `${s(g.t)}+${g.gap}`).join(" ")}` +
  ` | w1 ${w1 ? `${w1.names.join(",")} sub ${s(w1.submitAt)} done ${s(w1.doneAt)} to ${w1.timedOut}` : "-"} par ${res.wpar} late ${res.wlate}`);

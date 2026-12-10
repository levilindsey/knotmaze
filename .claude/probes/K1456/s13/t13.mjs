// K1456 S13: S9's t9.mjs plus the warm return's breakdown (second line: OffscreenCanvas contexts, links, long status
// reads, long frames between gf's first pass and the show).
// K1456 S9: S7's t7.mjs, plus env WAITALL=1 (wait until the worker reports every program linked, print `all`).
// K1456 S7 (from K1744 s1's t2.mjs): one cold rp=gf load on a fresh profile (real time, headed, off-screen). Times
// from navigation start of: the compile worker's creation, its sources' post (order, par), each program it reports
// linked, gf's first pass (stats.passes > 0, polled every 20 ms) and the load's show (the loader hidden).
//   node t7.mjs <url> <freshProfileDir> <out.json> [capSecs=300]
// env: CPAR=<n> sets __knotGfOpts.cpar before the page runs; SRCDIR=<dir> writes the worker's fragment sources there
// (<i>.frag) and order.json; NOGF=1 waits for the shown maze instead of gf's first pass.
import puppeteer from "puppeteer-core";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , url, prof, out, capArg = "300"] = process.argv;
const cap = +capArg * 1000;
const nogf = process.env.NOGF === "1";
const cpar = process.env.CPAR ? +process.env.CPAR : null;
const srcDir = process.env.SRCDIR || "";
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
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, wk: { created: -1, srcAt: -1, n: 0, orders: [], done: [] } });
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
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
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
    // K1456 S13: where the warm return's time goes: OffscreenCanvas contexts made (time, ms), links on them and on
    // the page's canvas (time, ms), long status reads, and every animation frame's time.
    const X = (globalThis.__x = { gc: [], ol: [], ml: [], lp: [], fr: [] });
    const OC = globalThis.OffscreenCanvas;
    if (OC) { const g0 = OC.prototype.getContext; OC.prototype.getContext = function (...a) { const t = now(); const r = g0.apply(this, a); X.gc.push([t, now() - t, String(a[0])]); return r; }; }
    const W2 = globalThis.WebGL2RenderingContext;
    if (W2) {
      const l0 = W2.prototype.linkProgram;
      W2.prototype.linkProgram = function (pr) { const t = now(); const r = l0.call(this, pr); ((OC && this.canvas instanceof OC) ? X.ol : X.ml).push([t, now() - t]); return r; };
      const q0 = W2.prototype.getProgramParameter;
      W2.prototype.getProgramParameter = function (pr, k) { const t = now(); const r = q0.call(this, pr, k); const d = now() - t; if (d > 4) X.lp.push([t, d, (OC && this.canvas instanceof OC) ? "off" : "page"]); return r; };
    }
    const raf = () => { if (X.fr.length < 4000) X.fr.push(now()); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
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
  if (srcDir) {
    const S = await p.evaluate(() => ({ src: globalThis.__kSrc ?? [], order: globalThis.__k.wk.order0 ?? [] }));
    mkdirSync(srcDir, { recursive: true });
    S.src.forEach((f, i) => writeFileSync(join(srcDir, `${i}.frag`), f));
    writeFileSync(join(srcDir, "order.json"), JSON.stringify({ order: S.order, lens: S.src.map((f) => f.length) }));
  }
  Object.assign(res, await p.evaluate(() => {
    const K = globalThis.__k; const G = globalThis.__knotGf?.stats;
    return { x: globalThis.__x, k: K, gf: G ? { worker: G.compileWorker, issued: G.compileIssued, ready: G.compileReady, passes: G.passes, start: G.compileStart } : null };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const K = res.k ?? { wk: { done: [] } };
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const links = K.wk.done.filter((d) => typeof d.idx === "number");
console.log(`worker ${s(K.wk.created)} src ${s(K.wk.srcAt)} par ${K.wk.par} order0 [${(K.wk.order0 ?? []).slice(0, 6)}] | links ${links.slice(0, 6).map((d) => `${d.idx}@${s(d.t)}`).join(" ")}` +
  ` | pass1 ${s(K.pass1)} all ${s((K.wk.done.find((d) => d.all) ?? { t: -1 }).t)} shown ${s(K.shown)}${res.fallback ? " fb " + res.fallback : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 80) : ""}`);
{
  const X = res.x ?? { gc: [], ol: [], ml: [], lp: [], fr: [] }; const a = K.pass1 > 0 ? K.pass1 - 300 : 0; const z = K.shown > 0 ? K.shown + 300 : 1e9;
  const f = (v) => (v / 1000).toFixed(3); const inW = (e) => e[0] >= a && e[0] <= z;
  const gaps = []; for (let i = 1; i < X.fr.length; i++) { const d = X.fr[i] - X.fr[i - 1]; if (X.fr[i] >= a && X.fr[i - 1] <= z && d > 34) gaps.push(`${f(X.fr[i - 1])}+${d.toFixed(0)}`); }
  const ol = X.ol; const ml = X.ml.filter(inW);
  console.log(`  ctx ${X.gc.map((g) => `${f(g[0])}/${g[1].toFixed(0)}ms`).join(" ")} | off links ${ol.length} ${ol.length ? f(ol[0][0]) + ".." + f(ol[ol.length - 1][0]) + " sum " + ol.reduce((s, e) => s + e[1], 0).toFixed(0) + "ms" : ""}` +
    ` | page links in window ${ml.length} sum ${ml.reduce((s, e) => s + e[1], 0).toFixed(0)}ms | long reads ${X.lp.filter(inW).map((e) => `${f(e[0])}/${e[1].toFixed(0)}${e[2]}`).join(" ")} | gaps ${gaps.join(" ")}`);
}
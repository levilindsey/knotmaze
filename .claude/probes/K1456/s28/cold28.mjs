// K1456 S28 (cold28.mjs): cold27.mjs plus env PRE=<ms> (a wait between the launch and the navigation).
// K1456 S27 (cold27.mjs): cold24.mjs plus each first-set program's worker link (`full0 <done s>/<own s>` ...) in the line.
// K1456 S24 (cold24.mjs): cold22.mjs with the trace kept until the full look (the quick tier's swap, else the first
// pass) plus 1 s, not the first pass; same arguments and env (TRACE, CPU, WAITALL, OPTS, XARGS, AFFINITY).
// K1456 S21: one cold load (fresh profile) of a link, recording the compile timeline: every main-context link (fragment
// length, Pixi's SHADER_NAME, time), every status read that blocked main >= 5 ms, long tasks, the compile worker's
// sources / first / par and each of its link messages, gf's own queue (__knotGf.compileLog), first pass, loader gone,
// and optionally a Chrome trace (env TRACE=<path>: gpu.angle + toplevel on every thread) and cpu21.ps1 samples
// (env CPU=<csv>). Waits for gf's first pass, then (env WAITALL=1) for the worker's `all`, capped.
//   node cold21.mjs <url> <freshProfileDir> <out.json> [capSecs=150]
// K1456 S22 (cold22.mjs, S21's cold21 plus the quick tier): also waits for the swap (compileLog.quick.full) when the
// quick tier drew, and prints first picture (pass1), quick shown, full look (quick.full, else pass1), loader gone,
// the first picture's full programs linked (the worker's `first`, `pre` excluded), last link, quick link ms / warm.
// env OPTS=<json>: __knotGfOpts before load (cquick, qhold, ...).
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const [, , url, prof, out, capArg = "150"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    // XARGS: Chrome args split on spaces, or on "|" when it has one (so a --js-flags value can hold spaces)
    ...(process.env.XARGS ? process.env.XARGS.split(process.env.XARGS.includes("|") ? "|" : " ") : [])],
});
const res = { url, errors: [] };
let smp = null; const stop = process.env.CPU ? process.env.CPU + ".stop" : null;
if (process.env.CPU) smp = spawn("pwsh", ["-NoProfile", "-File", join(here, "..", "s21", "cpu21.ps1"), "-BrowserPid", String(b.process().pid), "-Out", process.env.CPU, "-Stop", stop, "-Ms", "200"], { stdio: "ignore" });
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error") res.errors.push(("console: " + m.text()).slice(0, 300)); });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  if (process.env.OPTS) await p.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = JSON.parse(o); }, process.env.OPTS);
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, gfAt: -1, lt: [], links: [], waits: [], lost: 0, wk: { created: -1, srcAt: -1, n: 0, done: [] } });
    K.origin = now(); try { performance.mark("s21-origin"); } catch { /* none */ }
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch { /* none */ }
    const progs = new WeakMap();
    for (const P of [globalThis.WebGL2RenderingContext?.prototype, globalThis.WebGLRenderingContext?.prototype]) {
      if (!P) continue;
      const l0 = P.linkProgram, gp = P.getProgramParameter, gs = P.getShaderParameter;
      P.linkProgram = function (prog) {
        let fs = 0, name = "";
        try { for (const sh of this.getAttachedShaders(prog) ?? []) { const src = this.getShaderSource(sh) ?? ""; if (gs.call(this, sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER) { fs = src.length; name = (src.match(/#define SHADER_NAME (\S+)/) ?? [])[1] ?? ""; } } } catch { /* none */ }
        const e = { t: Math.round(now()), fs, name, c: this.canvas?.id || (this.canvas instanceof HTMLCanvasElement ? "canvas" : "off") };
        K.links.push(e); progs.set(prog, e);
        return l0.call(this, prog);
      };
      P.getProgramParameter = function (prog, pn) {
        const t = now(); const v = gp.call(this, prog, pn); const d = now() - t;
        if (d >= 5) K.waits.push({ t: Math.round(t), d: Math.round(d), what: pn === 0x91b1 ? "completion" : pn === this.LINK_STATUS ? "link" : String(pn), fs: progs.get(prog)?.fs ?? -1 });
        return v;
      };
      P.getShaderParameter = function (sh, pn) {
        const t = now(); const v = gs.call(this, sh, pn); const d = now() - t;
        if (d >= 5) K.waits.push({ t: Math.round(t), d: Math.round(d), what: "shader" + pn });
        return v;
      };
    }
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        this.__cw = o?.name === "knot-gf-compile";
        (K.workers ??= []).push({ name: o?.name ?? String(u).slice(-40), t: Math.round(now()) });
        if (this.__cw) {
          K.wk.created = now();
          this.addEventListener("message", (e) => K.wk.done.push({ t: Math.round(now()), idx: e.data?.idx, ms: e.data?.ms == null ? undefined : Math.round(e.data.ms), all: !!e.data?.all, error: e.data?.error }));
        }
      }
      postMessage(m, ...r) {
        if (this.__cw) {
          if (m?.sources) { K.wk.srcAt = Math.round(now()); K.wk.n = m.sources.length; K.wk.par = m.par; K.wk.fpar = m.fpar; K.wk.order0 = m.order; K.wk.first = m.first; K.wk.pre = m.pre; K.wk.qi = m.sources.findIndex(([, f]) => f.includes("void layersQ(")); K.wk.lens = m.sources.map(([, f]) => f.length); globalThis.__s21first = (m.first ?? []).filter((i) => i !== K.wk.qi).map((i) => m.sources[i]); }
          else if (m?.order) (K.wk.orders ??= []).push({ t: Math.round(now()), order: m.order });
        }
        return super.postMessage(m, ...r);
      }
    };
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      if (K.gfAt < 0 && G) K.gfAt = now();
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
  });
  if (process.env.TRACE) await p.tracing.start({ path: process.env.TRACE, categories: ["gpu.angle", "gpu", "toplevel", "blink.user_timing", "__metadata", "devtools.timeline"] });
  // env AFFINITY=<hex mask>: hold this browser's GPU process to those logical processors (step 1c: 0x5005 = two
  // cores on each CCD, so the first set's three FXC runs cannot all share one L3)
  if (process.env.AFFINITY) {
    const { spawnSync } = await import("node:child_process");
    const ps = `$g = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.ParentProcessId -eq ${b.process().pid} -and $_.CommandLine -match '--type=gpu-process' } | Select-Object -First 1; (Get-Process -Id $g.ProcessId).ProcessorAffinity = [IntPtr]${process.env.AFFINITY}; "gpu $($g.ProcessId) affinity $((Get-Process -Id $g.ProcessId).ProcessorAffinity)"`;
    res.affinity = spawnSync("pwsh", ["-NoProfile", "-Command", ps], { encoding: "utf8" }).stdout.trim();
  }
  // env PRE=<ms>: wait that long after the launch (and the AFFINITY call) before navigating, so a fresh browser's own startup work is done first (S28 step 1: is the in-load slowdown the launch's, not the page's?)
  if (process.env.PRE) { res.pre = +process.env.PRE; await new Promise((r) => setTimeout(r, +process.env.PRE)); }
  const t0 = Date.now();
  res.t0Epoch = t0;
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  let tracing = !!process.env.TRACE;
  for (;;) {
    const s = await p.evaluate(() => {
      const q = globalThis.__knotGf?.compileLog?.quick;
      const W = globalThis.__k.wk; const f = (W.first ?? []).filter((i) => i !== W.qi);
      return { pass1: globalThis.__k.pass1, now: performance.now(), all: (globalThis.__k.wk.done.find((d) => d.all || d.error) ?? { t: -1 }).t, fb: globalThis.__knotGf?.stats?.fallback,
        swapWait: !!q && q.shown >= 0 && q.full < 0 && !globalThis.__knotGfOpts?.qhold,
        firstDone: f.length > 0 && f.every((i) => W.done.some((d) => d.idx === i)) };
    });
    if (tracing && s.pass1 > 0 && s.now - s.pass1 > 1000 && !s.swapWait) { await p.tracing.stop(); tracing = false; }
    // WAITALL=1: the worker's `all` and the swap; WAITALL=2: the swap and the worker's first set only
    const wa = process.env.WAITALL;
    const waited = wa === "1" ? s.all > 0 && !s.swapWait : wa === "2" ? s.firstDone && !s.swapWait : true;
    if (s.pass1 > 0 && s.now - s.pass1 > 1000 && waited) break;
    if (s.fb && !res.fallback) res.fallback = s.fb;
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (tracing) await p.tracing.stop();
  // env DUMPSRC=<dir>: the first set's sources as par21 reads them (full0 = C, full1 = A, full2 = B, K1456 S9)
  if (process.env.DUMPSRC) {
    const fs1 = await p.evaluate(() => globalThis.__s21first ?? []);
    const { mkdirSync } = await import("node:fs");
    mkdirSync(process.env.DUMPSRC, { recursive: true });
    if (fs1[0]) writeFileSync(join(process.env.DUMPSRC, "vs.glsl"), fs1[0][0]);
    ["lookrev_c.frag", "lookrev_a.frag", "lookrev_b.frag"].forEach((n, i) => { if (fs1[i]) writeFileSync(join(process.env.DUMPSRC, n), fs1[i][1]); });
  }
  Object.assign(res, await p.evaluate(() => {
    const K = globalThis.__k; const G = globalThis.__knotGf;
    const st = G?.stats ?? {};
    return { T0: performance.timeOrigin, k: K, log: G?.compileLog ?? G?.pass?.compileLog ?? null,
      gf: { worker: st.compileWorker, warmed: st.compileWarmed, routeAt: st.compileRouteAt, startAt: st.compileStartAt, start: st.compileStart, passes: st.passes, fallback: st.fallback, keys: Object.keys(st).slice(0, 80) } };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
if (stop) { writeFileSync(stop, "1"); await new Promise((r) => smp.on("exit", r)); try { rmSync(stop); } catch {} }
await b.close();
writeFileSync(out, JSON.stringify(res, null, 1));
const K = res.k ?? { wk: { done: [], first: [] } };
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const at = (i) => (K.wk.done.find((d) => d.idx === i) ?? { t: -1 }).t;
const qi = K.wk.qi ?? -1;
const first = (K.wk.first ?? []).filter((i) => i !== qi);
const lastLink = Math.max(-1, ...K.wk.done.filter((d) => typeof d.idx === "number").map((d) => d.t));
const allAt = (K.wk.done.find((d) => d.all) ?? { t: -1 }).t;
const Q = res.log?.quick ?? null;
const qd = K.wk.done.find((d) => d.idx === qi && qi >= 0);
const fullAt = Q && Q.shown >= 0 ? Q.full : K.pass1;
const firstSet = first.length ? Math.max(...first.map(at)) : -1;
const swapSet = (res.log?.pass ?? []).find((x) => x.set !== "q")?.set ?? "-";
// K1456 S27: each first-set program's link in the compile worker: done (s from navigation) / its own ms (issue to
// done, in the worker), named by gf's queue (compileLog.pass set != q, kind fullN) through the fragment length
const named = {};
for (const e of (res.log?.pass ?? []).filter((x) => x.set !== "q" && /^full\d$/.test(x.kind ?? ""))) {
  const i = first.find((j) => (K.wk.lens ?? [])[j] === e.len && !Object.values(named).includes(j));
  if (i !== undefined) named[e.kind] = i;
}
first.forEach((j, n) => { if (!Object.values(named).includes(j) && named["full" + n] === undefined) named["full" + n] = j; });
const progs = ["full0", "full1", "full2"].map((k) => { const d = K.wk.done.find((x) => x.idx === named[k]); return `${k} ${s(d?.t ?? -1)}/${d?.ms == null ? "-" : (d.ms / 1000).toFixed(2)}`; }).join(" ");
console.log(`pass1 ${s(K.pass1)} quick ${s(Q?.shown ?? -1)} full ${s(fullAt)} (${swapSet}) shown ${s(K.shown)} | firstset ${s(firstSet)} last ${s(lastLink)} all ${s(allAt)}` +
  ` | ${progs}` +
  ` | q ${qi >= 0 ? `${qi}@${s(qd?.t ?? -1)} ${qd?.ms ?? "-"}ms${Q?.warm ? " WARM" : ""}` : "none"} pre [${(K.wk.pre ?? []).join(",")}] first [${(K.wk.first ?? []).join(",")}]` +
  ` | linked ${K.wk.done.filter((d) => typeof d.idx === "number").length}/${K.wk.n} | lost ${K.lost}` +
  `${res.fallback ? " fb " + res.fallback : ""}${res.capped ? " CAPPED" : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 100) : ""}`);

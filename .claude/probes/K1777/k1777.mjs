// K1777 s1: one load of a link on the desktop (fresh profile = cold GPU program cache, unless the profile is reused),
// recording where main blocks and whether frames keep coming after gf's first pass:
//   - every rAF timestamp (frame gaps), long animation frames over 150 ms (top scripts);
//   - every WebGL2 call over 30 ms [start, ms, fn, what] (what: a program's SHADER_NAME or "f<frag len>");
//   - every linkProgram [t, what] and each program's first useProgram [t, what] (the issue order the GPU process sees);
//   - gf's compile log (__knotGf.compileLog: per program issued/done), first pass, loader gone (opacity 1 -> 0);
//   - optional Chrome trace (env TRACE=<path>, gpu + toplevel on every thread) from navigation to loader gone + 3 s.
// Ends once the loader is gone, the reveal is over, gf has nothing pending and 4 s have passed (or the cap).
//   node k1777.mjs <url> <profileDir> <out.json> [capSecs=120]
// Prints one line: pass1, shown, last program done, gaps after pass1 (max, at, over 300), longest GL call.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , url, prof, out, capArg = "120"] = process.argv;
const cap = +capArg * 1000;
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: [`--use-angle=${process.env.ANGLE ?? "d3d11"}`,"--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(process.env.XARGS ? process.env.XARGS.split(" ") : [])],
});
const res = { url, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error") res.errors.push(("console: " + m.text()).slice(0, 300)); });
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  if (process.env.SALT === "1") await p.evaluateOnNewDocument(() => { globalThis.__k1777salt = true; });
  if (process.env.OPTS) await p.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = JSON.parse(o); }, process.env.OPTS);
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__k = { pass1: -1, shown: -1, lup: 0, fr: [], gw: [], links: [], uses: [], loaf: [], rvOn: -1, rvOff: -1 });
    const SRC = new WeakMap(); const NAME = new WeakMap(); const used = new WeakSet();
    if (globalThis.WebGL2RenderingContext) {
      const P = WebGL2RenderingContext.prototype;
      const ss = P.shaderSource, gas = P.getAttachedShaders;
      const nameOf = (gl, prog) => { if (NAME.has(prog)) return NAME.get(prog); let n = "";
        try { for (const sh of gas.call(gl, prog) ?? []) { const s = SRC.get(sh) ?? ""; const m = s.match(/#define SHADER_NAME (\S+)/); if (m) { n = m[1]; break; } }
          if (!n) n = "f" + (gas.call(gl, prog) ?? []).map((sh) => SRC.get(sh)?.length ?? 0).sort((a, b) => b - a)[0]; } catch { /* none */ }
        NAME.set(prog, n); return n; };
      // SALT=1: every fragment shader gets a never-true discard with a per-load constant, so a driver-level pipeline
      // cache (ANGLE Vulkan's, outside the Chrome profile) misses as on a first run; the picture is unchanged
      const salt = globalThis.__k1777salt ? (-(1e7 + Math.floor(Math.random() * 1e6))).toFixed(1) : "";
      P.shaderSource = function (sh, src) {
        if (salt && !/gl_Position/.test(src)) src = src.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (m) => `${m} if (gl_FragCoord.x < ${salt}) { discard; }`);
        SRC.set(sh, src); return ss.call(this, sh, src); };
      const what = (gl, r) => { const a = r[0]; try { if (a instanceof WebGLShader) return "sh" + (SRC.get(a)?.length ?? "?"); if (a instanceof WebGLProgram) return nameOf(gl, a); } catch { /* none */ }
        return typeof a === "number" ? String(a) : ""; };
      for (const fn of Object.getOwnPropertyNames(P)) {
        const d = Object.getOwnPropertyDescriptor(P, fn); if (fn === "constructor" || typeof d?.value !== "function") continue; const o = d.value;
        if (fn === "shaderSource") continue;
        P[fn] = function (...r) {
          if (fn === "linkProgram") K.links.push([Math.round(now()), nameOf(this, r[0])]);
          if (fn === "useProgram" && r[0] && !used.has(r[0])) { used.add(r[0]); K.uses.push([Math.round(now()), nameOf(this, r[0])]); }
          const a = now(); const v = o.apply(this, r); const t = now() - a;
          if (t > 30 && K.gw.length < 400) K.gw.push([Math.round(a), Math.round(t), fn, what(this, r)]);
          return v;
        };
      }
    }
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 150 && K.loaf.length < 300) K.loaf.push([Math.round(e.startTime), Math.round(e.duration),
      [...(e.scripts || [])].sort((x, y) => y.duration - x.duration).slice(0, 2).map((s) => `${s.invokerType}|${s.sourceFunctionName}|${(s.sourceURL || "").split("/").pop()}:${s.sourceCharPosition}|${Math.round(s.duration)}`)]); })
      .observe({ type: "long-animation-frame", buffered: true }); } catch { /* none */ }
    const raf = (t) => { if (K.fr.length < 40000) K.fr.push(Math.round(t * 10) / 10); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = now();
      const c = G?.compileLog; if (c) { if (c.rv && K.rvOn < 0) K.rvOn = now(); if (!c.rv && K.rvOn >= 0 && K.rvOff < 0) K.rvOff = now(); }
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.lup = 1;
      if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
    }, 20);
  });
  let tracing = !!process.env.TRACE;
  if (tracing) await p.tracing.start({ path: process.env.TRACE, categories: ["gpu", "gpu.angle", "gpu.service", "toplevel", "blink.user_timing", "__metadata", "devtools.timeline", "viz"] });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  let quietAt = -1;
  for (;;) {
    await new Promise((r) => setTimeout(r, 250));
    if (Date.now() - t0 > cap) { res.capped = true; break; }
    const s = await p.evaluate(() => { const K = globalThis.__k; const c = globalThis.__knotGf?.compileLog;
      return { now: performance.now(), pass1: K.pass1, shown: K.shown, rv: !!c?.rv, pending: !!c?.pending, fb: globalThis.__knotGf?.stats?.fallback }; });
    if (s.fb && !res.fallback) res.fallback = s.fb;
    if (tracing && s.shown > 0 && s.now - s.shown > 3000) { await p.tracing.stop(); tracing = false; }
    const quiet = s.pass1 > 0 && s.shown > 0 && !s.rv && !s.pending;
    if (!quiet) { quietAt = -1; continue; }
    if (quietAt < 0) quietAt = s.now;
    if (s.now - quietAt > +(process.env.QUIET ?? 4000)) break;
  }
  if (tracing) await p.tracing.stop();
  Object.assign(res, await p.evaluate(() => {
    const K = globalThis.__k; const G = globalThis.__knotGf; const st = G?.stats ?? {};
    const t = [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((s) => /^P\d/.test(s.trim()));
    return { stamp: (t || "").trim().slice(0, 80), k: K, log: G?.compileLog ?? null, end: performance.now(),
      gf: { worker: st.compileWorker, issued: st.compileIssued, ready: st.compileReady, passes: st.passes, fallback: st.fallback } };
  }));
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
writeFileSync(out, JSON.stringify(res));
const K = res.k ?? { fr: [], gw: [] };
const f = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const pass = res.log?.pass ?? [];
const lastDone = pass.length ? Math.max(...pass.map((e) => e.done ?? -1)) : -1;
const gaps = (a, z) => { let mx = 0, at = -1, n = 0; for (let i = 1; i < K.fr.length; i++) { const x = K.fr[i - 1], y = K.fr[i]; if (y <= a || x >= z) continue;
  const g = y - x; if (g > mx) { mx = g; at = x; } if (g > 300) n++; } return { mx: Math.round(mx), at: Math.round(at), n }; };
const g1 = gaps(K.pass1, Math.max(lastDone, K.shown) + 1);
const gAll = gaps(K.pass1, res.end ?? 1e9);
const top = [...(K.gw ?? [])].sort((x, y) => y[1] - x[1])[0];
console.log(`pass1 ${f(K.pass1)} shown ${f(K.shown)} lastProg ${f(lastDone)} progs ${res.gf?.ready}/${res.gf?.issued}/${res.log?.total ?? "?"}` +
  ` | gap p1->last ${g1.mx}ms@${f(g1.at)} n>300 ${g1.n} | gap p1->end ${gAll.mx}ms@${f(gAll.at)} n>300 ${gAll.n}` +
  ` | topGL ${top ? `${top[2]} ${top[3]} ${top[1]}ms@${f(top[0])}` : "-"} | ${res.stamp.slice(0, 40)}${res.capped ? " CAPPED" : ""}${res.fallback ? " FB " + res.fallback : ""}${res.errors.length ? " ERR " + res.errors[0].slice(0, 80) : ""}`);

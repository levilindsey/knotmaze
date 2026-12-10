// K1764 s1: where a cold gf load blocks the Pixel's main thread (Chrome without KHR_parallel_shader_compile), and how
// long until the loader goes and every program is ready. K1740's kit (one tab this kit opens itself with CDP
// Target.createTarget and closes at the end, driven through that tab's own page endpoint; Levi's tabs are never
// attached; no device input, the drag is CDP touch into this tab's renderer; nothing cleared, no setting changed),
// pointed at a local PREVIEW build through `adb reverse tcp:<port>` instead of the live site.
//   node k1764.mjs open                              -> out/tab.json
//   node k1764.mjs load <tag> <port> <link> [nonce] [drag]
//        one load of http://localhost:<port>/?<link>&snd=none; nonce = cold (every shader source, the compile
//        worker's too, salted with a never-taken branch in main(), K1740's salt 2); drag = K1369's drag the moment the
//        loader goes. Waits until every program is ready (or 180 s).
//   node k1764.mjs close
// Every run appends one JSON row to out/rows.jsonl and prints one line. Exit 3: the tab is hidden or gone.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "out");
mkdirSync(OUT, { recursive: true });
const CDP = process.env.K1764_CDP || "http://127.0.0.1:9222";
const SND = "&snd=none"; // every phone link is silent
const [, , mode, ...args] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const row = (o) => appendFileSync(join(OUT, "rows.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...o }) + "\n");

if (mode === "open") {
  const ver = await (await fetch(`${CDP}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const res = await new Promise((r) => { ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id === 1) r(m); }; ws.send(JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: "about:blank" } })); });
  ws.close();
  if (!res.result) { console.log("open failed: " + JSON.stringify(res.error)); process.exit(3); }
  writeFileSync(join(OUT, "tab.json"), JSON.stringify({ id: res.result.targetId, opened: new Date().toISOString() }));
  console.log(`opened tab ${res.result.targetId.slice(0, 8)}`);
  process.exit(0);
}
const tabId = JSON.parse(readFileSync(join(OUT, "tab.json"), "utf8")).id;
if (mode === "close") {
  const r = await fetch(`${CDP}/json/close/${tabId}`);
  console.log(`close: ${r.status} ${(await r.text()).slice(0, 40)}`);
  process.exit(0);
}

const list = await (await fetch(`${CDP}/json/list`)).json();
const me = list.find((t) => t.id === tabId);
if (!me) { console.log("my tab is gone"); process.exit(3); }
const sock = new WebSocket(me.webSocketDebuggerUrl);
await new Promise((r, j) => { sock.onopen = r; sock.onerror = () => j(new Error("page socket failed")); });
let seq = 0; const waits = new Map(); const evs = [];
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } else if (m.method) evs.push(m); };
const send = (method, params = {}, ms = 180000) => new Promise((r, j) => { const id = ++seq; const t = setTimeout(() => { waits.delete(id); j(new Error(`CDP ${method} timed out`)); }, ms);
  waits.set(id, (m) => { clearTimeout(t); m.error ? j(new Error(`${method}: ${m.error.message}`)) : r(m.result); }); sock.send(JSON.stringify({ id, method, params })); });
const evaluate = async (fn, ...a) => {
  const r = await send("Runtime.evaluate", { expression: `(${fn})(${a.map((x) => JSON.stringify(x)).join(",")})`, awaitPromise: true, returnByValue: true, userGesture: false });
  if (r.exceptionDetails) throw new Error("page: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200));
  return r.result.value;
};
const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
await send("Page.enable");
const visible = () => evaluate(() => document.visibilityState).catch(() => "error");
const stop = (why) => { console.log(`STOP: ${why}`); row({ mode, args, stop: why }); try { sock.close(); } catch {} process.exit(3); };
if ((await visible()) !== "visible") stop("tab not visible before the run (screen off or Chrome not in front)");

// Before the page's scripts: pass1 / loader hide (20 ms polls), every rAF, long tasks, and every GL call over 30 ms
// that can wait on the GPU process (status reads, uniform lookups, draws, uploads), with the program's fragment length.
const arm = (cfg) => send("Page.addScriptToEvaluateOnNewDocument", { source: `(${((cfg) => {
  const now = () => performance.now();
  const K = (globalThis.__k1764 = { pass1: -1, shown: -1, lup: 0, fr: [], lt: [], gl: [], fd: [], wk: { created: -1, srcAt: -1, n: 0, salted: 0, err: null }, salted: 0 });
  const N = cfg.nonce ? ([...String(cfg.nonce)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 900000) + 100000 : 0;
  const MAIN = /void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/;
  // K1740's salt 2: a never-taken, unfoldable branch in main() reaches the translated source the program cache keys on.
  const salt = (src, frag) => (!N || !MAIN.test(src) ? src : src.replace(MAIN, (m) => m + (frag ? ` if (gl_FragCoord.x < -${N}.0) discard;` : ` if (gl_VertexID < -${N}) gl_PointSize = 1.0;`)));
  const W0 = globalThis.Worker;
  globalThis.Worker = class extends W0 {
    constructor(u, o) {
      super(u, o);
      this.__cw = o?.name === "knot-gf-compile";
      if (this.__cw) { K.wk.created = now(); this.addEventListener("message", (e) => { if (e.data?.error && !K.wk.err) K.wk.err = [Math.round(now()), String(e.data.error).slice(0, 60)]; }); }
    }
    postMessage(m, ...r) {
      if (this.__cw && m?.sources) {
        if (K.wk.srcAt < 0) { K.wk.srcAt = now(); K.wk.n = m.sources.length; }
        if (N) m = { ...m, sources: m.sources.map(([v, f]) => { K.wk.salted++; return [salt(v, false), salt(f, true)]; }) };
      }
      return super.postMessage(m, ...r);
    }
  };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch {}
  const P = globalThis.WebGL2RenderingContext?.prototype;
  if (P) {
    const TYPE = new WeakMap(), LEN = new WeakMap(), FRAG = new WeakMap();
    const cs = P.createShader; P.createShader = function (t) { const s = cs.call(this, t); if (s) TYPE.set(s, t); return s; };
    const ss = P.shaderSource; P.shaderSource = function (sh, src) { const fr = TYPE.get(sh) === this.FRAGMENT_SHADER; const s2 = salt(src, fr); if (s2 !== src) K.salted++; LEN.set(sh, (fr ? "f" : "v") + s2.length); return ss.call(this, sh, s2); };
    const at = P.attachShader; P.attachShader = function (p, sh) { if (TYPE.get(sh) === this.FRAGMENT_SHADER) FRAG.set(p, LEN.get(sh)); return at.call(this, p, sh); };
    // K1764 fd (env K1764_FD=1): each program's FIRST draw bracketed by finish() - drain = what the GPU process still had
    // queued before it, draw = that one draw's own cost (a driver that compiles at first use books it here) -> K.fd
    if (cfg.fd) {
      // getError, not finish: Chrome's WebGL finish() is a flush and returns at once (the first fd run read 0 ms
      // everywhere); getError is a sync round trip that waits for every command queued before it
      const ge = P.getError, up = P.useProgram, DRAWN = new WeakSet(); let cur = null;
      P.useProgram = function (p) { cur = p; return up.call(this, p); };
      for (const fn of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
        const o = P[fn];
        P[fn] = function (...r) { if (!cur || DRAWN.has(cur)) return o.apply(this, r); DRAWN.add(cur);
          const a = now(); const e1 = ge.call(this); const b = now(); const v = o.apply(this, r); const e2 = ge.call(this); const c = now();
          K.fd.push([Math.round(a), Math.round(b - a), Math.round(c - b), FRAG.get(cur) ?? "?", e1 || e2 ? `err${e1}/${e2}` : ""]); return v; };
      }
    }
    const what = { getShaderParameter: (r) => LEN.get(r[0]) + "/" + r[1], getShaderInfoLog: (r) => LEN.get(r[0]), compileShader: (r) => LEN.get(r[0]),
      getProgramParameter: (r) => FRAG.get(r[0]) + "/" + r[1], getProgramInfoLog: (r) => FRAG.get(r[0]), linkProgram: (r) => FRAG.get(r[0]), useProgram: (r) => FRAG.get(r[0]),
      getUniformLocation: (r) => FRAG.get(r[0]) + "/" + r[1], getAttribLocation: (r) => FRAG.get(r[0]) + "/" + r[1], getParameter: (r) => r[0], getExtension: (r) => r[0] };
    for (const fn of ["getShaderParameter", "getProgramParameter", "getShaderInfoLog", "getProgramInfoLog", "getUniformLocation", "getAttribLocation", "compileShader", "linkProgram",
      "useProgram", "drawArrays", "drawElements", "drawArraysInstanced", "texImage2D", "texSubImage2D", "texStorage2D", "bufferData", "bufferSubData", "readPixels", "getError",
      "getSyncParameter", "clientWaitSync", "fenceSync", "finish", "flush", "getParameter", "getExtension", "getSupportedExtensions", "clear", "bindFramebuffer", "framebufferTexture2D", "checkFramebufferStatus",
      // after batch: every other method too (the before batch's 16.5 s long tasks on three loads sat in an unwrapped call)
      ...Object.getOwnPropertyNames(P).filter((n) => n !== "constructor" && typeof Object.getOwnPropertyDescriptor(P, n)?.value === "function")]) {
      const o = P[fn]; if (typeof o !== "function" || o.__k1764) continue;
      P[fn] = function (...r) { const a = now(); const v = o.apply(this, r); const d = now() - a; if (d > 30 && K.gl.length < 400) K.gl.push([Math.round(a), Math.round(d), fn, what[fn] ? String(what[fn](r)) : ""]); return v; };
      P[fn].__k1764 = true;
    }
  }
  setInterval(() => {
    if (K.pass1 < 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0) K.pass1 = now();
    const l = document.getElementById("knot-loading");
    if (l && l.style.opacity === "1") K.lup = 1;
    if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
  }, 20);
  const raf = (t) => { if (K.fr.length < 40000) K.fr.push(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}).toString()})(${JSON.stringify(cfg)})` });

const dragPoint = () => evaluate(() => {
  const R = window.__knotRenderer(); const wt = R.root.worldTransform; const cx = innerWidth / 2, cy = innerHeight * 0.42;
  let best = null, bd = 1e18;
  for (let c = 0; c < R.chainSamples.length; c++) { const s = R.chainSamples[c]; if (!s) continue;
    for (let i = 2; i < s.count - 2; i += 3) { const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
      const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; } } }
  return best;
});
// K1369's drag: 60 CDP touch moves 50 ms apart, +115 px across and a 125 px sine dip (CSS px).
async function drag(pt) {
  const t0 = await evaluate(() => performance.now());
  await touch("touchStart", pt.x, pt.y);
  const grabbed = await evaluate(() => (window.__knotPS?.()?.grabbedParticle ?? -1) >= 0).catch(() => null);
  const sim0 = await evaluate(() => window.__knotPerf?.(1)?.host?.snapSim ?? null).catch(() => null);
  // the grab lands once the touch moves past the tug slop (K1740 read it after move 3)
  const gAt = {};
  for (let i = 1; i <= 60; i++) { const u = i / 60; await touch("touchMove", pt.x + 115 * u, pt.y + 125 * Math.sin(u * Math.PI)); await sleep(50);
    if (i === 3 || i === 30) gAt[i] = await evaluate(() => { const p = window.__knotPS?.(); return p ? p.grabbedParticle : "noPS"; }).catch(() => "err"); }
  await touch("touchEnd");
  const t1 = await evaluate(() => performance.now());
  const sim1 = await evaluate(() => window.__knotPerf?.(1)?.host?.snapSim ?? null).catch(() => null);
  return { grabbed: `${grabbed}/g3=${gAt[3]}/g30=${gAt[30]}`, t0: Math.round(t0), t1: Math.round(t1), simPerWall: sim0 != null && sim1 != null ? +((sim1 - sim0) / ((t1 - t0) / 1000)).toFixed(3) : null };
}

try {
  if (mode === "load") {
    const [tag, port, link, nonce0, dragArg] = args;
    const nonce = nonce0 && nonce0 !== "-" ? nonce0 : null;
    await arm({ nonce, fd: process.env.K1764_FD === "1" });
    const url = `http://localhost:${port}/?${link}${SND}`;
    const t0 = Date.now();
    const n0 = evs.length; await send("Page.navigate", { url });
    while (!evs.slice(n0).some((m) => m.method === "Page.domContentEventFired")) { if (Date.now() - t0 > 120000) throw new Error("goto timed out"); await sleep(50); }
    await evaluate(() => navigator.wakeLock?.request("screen").catch(() => {})).catch(() => {}); // keeps the screen on; wakes nothing
    let s, dr = null;
    for (;;) {
      s = await evaluate(() => { const K = globalThis.__k1764, G = globalThis.__knotGf; const c = G?.compileLog;
        return { pass1: K.pass1, shown: K.shown, now: performance.now(), fb: G?.stats?.fallback, total: c?.total ?? 0, ready: c?.ready ?? 0, comp: c?.comp?.length ?? 0,
          noKhr: c?.noKhr ?? null, pending: !!c?.pending, rv: !!c?.rv, lastDone: Math.max(-1, ...(c?.pass ?? []).map((e) => e.done)) }; });
      if (dragArg === "drag" && !dr && s.shown > 0) { const pt = await dragPoint(); dr = pt ? await drag(pt) : { grabbed: "nopt" }; continue; }
      if (s.pass1 > 0 && s.shown > 0 && s.total > 0 && s.ready >= s.total && s.comp >= 2 && s.now - s.shown > 1500) break;
      // K1764 after: without the extension the queue stops once the picture's programs are ready (the rest wait until wanted)
      if (s.noKhr && s.pass1 > 0 && s.shown > 0 && !s.pending && !s.rv && s.comp >= 2 && s.now - Math.max(s.shown, s.lastDone) > 3000) break;
      if (s.fb && s.shown > 0 && s.now - s.shown > 1500) break;
      if (Date.now() - t0 > 180000) { s.capped = true; break; }
      if ((await visible()) !== "visible") stop("tab hidden during a load");
      await sleep(250);
    }
    const K = await evaluate(() => { const K = globalThis.__k1764, G = globalThis.__knotGf, s = G?.stats ?? {}; const c = G?.compileLog ?? {};
      return { pass1: K.pass1, shown: K.shown, fr: K.fr, lt: K.lt, gl: K.gl, fd: K.fd, wk: K.wk, salted: K.salted, log: c.pass ?? [], comp: c.comp ?? [], total: c.total, ready: c.ready, noKhr: c.noKhr ?? null, pending: !!c.pending,
        st: { fallback: s.fallback, worker: s.worker, compileWorker: s.compileWorker, compileIssued: s.compileIssued, compileReady: s.compileReady, switchedMs: s.switchedMs, compileFirstMs: s.compileFirstMs } }; });
    const after = K.shown > 0 ? K.shown : Infinity;
    const gaps = []; for (let i = 1; i < K.fr.length; i++) gaps.push([Math.round(K.fr[i - 1]), Math.round(K.fr[i] - K.fr[i - 1])]);
    const gapAfter = gaps.filter(([a]) => a >= after).reduce((m, g) => (g[1] > m[1] ? g : m), [0, 0]);
    const ltAfter = K.lt.filter(([a, d]) => a + d >= after).reduce((m, g) => (g[1] > m[1] ? g : m), [0, 0]);
    const lastDone = Math.max(-1, ...K.log.map((e) => e.done), ...K.comp.map((e) => e.done));
    // K1764 after: without the extension, "all ready" = every program the queue wants (K.ready of K.total)
    const allReady = K.total > 0 && (K.ready >= K.total || (K.noKhr && !K.pending)) ? lastDone : -1;
    const dragGap = dr?.t0 ? gaps.filter(([a]) => a >= dr.t0 && a <= dr.t1).reduce((m, g) => Math.max(m, g[1]), 0) : null;
    const f = (v) => (v == null || v < 0 || !isFinite(v) ? "-" : (v / 1000).toFixed(2));
    const r = { mode, tag, port, link, nonce, url, pass1: Math.round(K.pass1), shown: Math.round(K.shown), allReady: Math.round(allReady), gapAfter, ltAfter, lt: K.lt, gl: K.gl, fd: K.fd, wk: K.wk, salted: K.salted,
      log: K.log.map((e) => [e.set, e.kind, e.len, Math.round(e.at), Math.round(e.done), Math.round(e.finMs)]), comp: K.comp.map((e) => [e.prog, Math.round(e.done), Math.round(e.finMs)]),
      total: K.total, ready: K.ready, noKhr: K.noKhr, st: K.st, drag: dr ? { ...dr, maxFrameGap: Math.round(dragGap) } : null, capped: !!s.capped,
      gaps1s: gaps.filter(([, d]) => d > 1000) };
    row(r);
    const big = [...K.gl].sort((a, b) => b[1] - a[1]).slice(0, 3).map((g) => `${g[2]}(${g[3]})@${f(g[0])}=${(g[1] / 1000).toFixed(1)}s`).join(" ");
    console.log(`${tag} ${link.slice(0, 8)}${nonce ? " cold" : ""}: pass1 ${f(K.pass1)} shown ${f(K.shown)} allReady ${f(allReady)} (${K.ready}/${K.total}) | after shown: maxGap ${(gapAfter[1] / 1000).toFixed(2)}s@${f(gapAfter[0])} maxLT ${(ltAfter[1] / 1000).toFixed(2)}s` +
      ` | salted ${K.salted}+${K.wk.salted} cw ${K.st.compileWorker ?? "-"} ${K.wk.err ? "cwErr@" + f(K.wk.err[0]) : ""} fb ${K.st.fallback || "-"}${s.capped ? " CAPPED" : ""}` +
      (dr ? ` | drag grab ${dr.grabbed} sim/wall ${dr.simPerWall} maxGap ${Math.round(dragGap)}ms` : "") + ` | top GL: ${big}`);
  } else if (mode === "state") {
    console.log(JSON.stringify(await evaluate(() => ({ href: location.href, title: document.title, vis: document.visibilityState, gf: !!globalThis.__knotGf, k: !!globalThis.__k1764,
      stamp: ([...document.querySelectorAll("div")].map((d) => d.textContent || "").find((s) => /^P\d/.test(s.trim())) || "").trim().slice(0, 80),
      passes: globalThis.__knotGf?.stats?.passes, cl: globalThis.__knotGf ? Object.keys(globalThis.__knotGf.compileLog ?? {}) : null, load: document.getElementById("knot-loading")?.style.opacity }))));
  } else console.log("unknown mode " + mode);
} finally {
  try { sock.close(); } catch {}
}

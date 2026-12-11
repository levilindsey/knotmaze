// K1740: the Pixel under gf against today's renderer, on the LIVE site (https://levi.dev/knotmaze/), driven only over
// Chrome DevTools in ONE tab this kit opens itself (CDP Target.createTarget) and closes at the end, through that
// tab's own page endpoint: Levi's other tabs are never attached, read or touched. No device input: the drag is CDP touch
// into this tab's renderer (K1369's kit did the same; nothing reaches the phone's input system). Nothing is cleared,
// no setting changes, Chrome is never restarted. The tunnel is scripts/phone.ps1's (127.0.0.1:9222).
//   node k1740.mjs open                                   -> out/tab.json (the tab's id)
//   node k1740.mjs load <tag> <link> <gf|today> [nonce]   one load: first picture + compile marks (nonce: cold attempt,
//                                                         a unique comment appended to gf's fragment sources)
//   node k1740.mjs pass <tag> <halves 0|1>                gf pass time on A_4, redrawn every frame: at rest, mid-drag
//   node k1740.mjs drag <tag> <gf|today>                  K1369's drag rate on A_4 as shipped: sim/wall, builds/s
//   node k1740.mjs shot <png>                             A_4 under gf at rest, the phone's own resolution
//   node k1740.mjs close
// Every run appends one JSON row to out/rows.jsonl and prints one line. Exit 3: the tab is hidden (screen off, Chrome
// not in front) or gone: the caller stops.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
// K1777 s2: K1740_OUT and K1740_SITE (e.g. http://localhost:5950/, a preview build tunnelled by scripts/phone.ps1) point
// the kit at another output folder and origin; unset, it is round 2's (out/, the live site).
const OUT = process.env.K1740_OUT || join(here, "out");
mkdirSync(OUT, { recursive: true });
const CDP = "http://127.0.0.1:9222";
const SITE = process.env.K1740_SITE || "https://levi.dev/knotmaze/";
const A4 = "4.FGH1HtvQeDjm6e4BII";
// Round 2 (2026-12-10): `rp=` and `gfh=` no longer exist (K1745: the old renderer is gone, plain links are gf), so
// "gf" adds nothing to a link; "today" is gone (the same plain link).
const GFQ = "";
const SND = "&snd=none"; // K704: every phone link is silent (a CDP touch unlocks audio; Levi may be playing an audiobook)
const [, , mode, ...args] = process.argv;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (a, p) => { const s = a.filter((v) => typeof v === "number").sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : null; };
const row = (o) => appendFileSync(join(OUT, "rows.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...o }) + "\n");
const adbPath = () => { try { return execFileSync("where.exe", ["adb"], { encoding: "utf8" }).split(/\r?\n/)[0].trim(); } catch { return null; } };
function thermal() {
  const adb = adbPath(); if (!adb) return null;
  try {
    const o = execFileSync(adb, ["shell", "dumpsys thermalservice | grep -E 'Thermal Status' ; dumpsys thermalservice | sed -n '/Current temperatures from HAL/,/Current cooling/p' | grep -E 'mName=(VIRTUAL-SKIN|soc_therm|battery),'"], { encoding: "utf8", timeout: 15000 });
    const status = (o.match(/Thermal Status: (\d+)/) || [])[1];
    const temps = [...o.matchAll(/mValue=([\d.]+), mType=-?\d+, mName=([\w-]+)/g)].map((m) => m[2] + " " + Number(m[1]).toFixed(1));
    return { status: Number(status), temps };
  } catch (e) { return { error: String(e.message).slice(0, 60) }; }
}

if (mode === "open") {
  // Chrome on Android answers PUT /json/new with 500 ("Could not create new page"); CDP's Target.createTarget, sent
  // on the browser endpoint, opens the tab (this kit's one tab; nothing else is attached).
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

// A minimal CDP client on THIS tab's own page endpoint (ws://.../devtools/page/<id>): puppeteer 25 attaches through
// browser-level "tab" targets, which would mean attaching to Levi's tabs too. Only this page's session exists here.
const list = await (await fetch(`${CDP}/json/list`)).json();
const me = list.find((t) => t.id === tabId);
if (!me) { console.log("my tab is gone"); process.exit(3); }
const sock = new WebSocket(me.webSocketDebuggerUrl);
await new Promise((r, j) => { sock.onopen = r; sock.onerror = () => j(new Error("page socket failed (another DevTools client on it?)")); });
let seq = 0; const waits = new Map(); const evs = [];
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } else if (m.method) evs.push(m); };
const send = (method, params = {}, ms = 180000) => new Promise((r, j) => { const id = ++seq; const t = setTimeout(() => { waits.delete(id); j(new Error(`CDP ${method} timed out`)); }, ms);
  waits.set(id, (m) => { clearTimeout(t); m.error ? j(new Error(`${method}: ${m.error.message}`)) : r(m.result); }); sock.send(JSON.stringify({ id, method, params })); });
const page = {
  async evaluate(fn, ...a) {
    const r = await send("Runtime.evaluate", { expression: `(${fn})(${a.map((x) => JSON.stringify(x)).join(",")})`, awaitPromise: true, returnByValue: true, userGesture: false });
    if (r.exceptionDetails) throw new Error("page: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200));
    return r.result.value;
  },
  evaluateOnNewDocument: (fn, cfg) => send("Page.addScriptToEvaluateOnNewDocument", { source: `(${fn})(${JSON.stringify(cfg)})` }),
  async goto(url, { timeout = 120000 } = {}) {
    const n0 = evs.length; await send("Page.navigate", { url });
    const t0 = Date.now(); while (!evs.slice(n0).some((m) => m.method === "Page.domContentEventFired")) { if (Date.now() - t0 > timeout) throw new Error("goto timed out"); await sleep(50); }
  },
  touchscreen: {
    touchStart: (x, y) => send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }),
    touchMove: (x, y) => send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }),
    touchEnd: () => send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
  },
  async screenshot({ path }) { const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(path, Buffer.from(r.data, "base64")); },
};
await send("Page.enable");
const browser = { disconnect: async () => { try { sock.close(); } catch {} } };
const visible = () => page.evaluate(() => document.visibilityState).catch(() => "error");
const stop = async (why) => { console.log(`STOP: ${why}`); row({ mode, args, stop: why }); await browser.disconnect(); process.exit(3); };
if ((await visible()) !== "visible") await stop("tab not visible before the run (screen off or Chrome not in front)");

// The instrumentation, before the page's own scripts: first gf pass (stats.passes > 0) and the loader's hide, 20 ms
// polls; the compile worker's sources post, link reports and `all`; every rAF; pointermove times; the cold attempt.
const arm = (cfg) => page.evaluateOnNewDocument((cfg) => {
  if (cfg.gfo) globalThis.__knotGfOpts = cfg.gfo;
  if (cfg.cont) globalThis.__knotLoopMode = "continuous";
  const now = () => performance.now();
  const K = (globalThis.__k1740 = { pass1: -1, shown: -1, rvOn: -1, rvOff: -1, lup: 0, fr: [], tt: [], wk: { created: -1, srcAt: -1, n: 0, links: 0, all: -1, nonced: 0, mainNonced: 0 } });
  // The cold attempt salts EVERY shader source (both renderers: a first visit has no program cached) with a #define
  // (not a comment, which a translator may strip before the cache key), so each is a program-cache miss.
  const tag = (f) => f + "\n#define K1740_" + cfg.nonce + " 1\n";
  const W0 = globalThis.Worker;
  globalThis.Worker = class extends W0 {
    constructor(u, o) {
      super(u, o);
      this.__cw = o?.name === "knot-gf-compile";
      if (this.__cw) { K.wk.created = now(); this.addEventListener("message", (e) => { if (typeof e.data?.idx === "number") K.wk.links++; if (e.data?.all && K.wk.all < 0) K.wk.all = now(); }); }
    }
    postMessage(m, ...r) {
      if (this.__cw && m?.sources) {
        if (K.wk.srcAt < 0) { K.wk.srcAt = now(); K.wk.n = m.sources.length; }
        if (cfg.nonce) { m = { ...m, sources: m.sources.map(([v, f]) => { K.wk.nonced++; return [tag(v), tag(f)]; }) }; }
      }
      return super.postMessage(m, ...r);
    }
  };
  // Where a load's main thread blocks: Chrome compiles and links in the GPU process, so the page waits at the sync
  // status queries (getShaderParameter / getProgramParameter). Each call over 5 ms is kept [end, ms, kind]; long tasks too.
  K.gl = { n: 0, ms: 0, big: [] }; K.lt = []; const SRC = new WeakMap();
  if (globalThis.WebGL2RenderingContext) { const ss = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (sh, src) { SRC.set(sh, src); return ss.call(this, sh, src); }; }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch {}
  if (globalThis.WebGL2RenderingContext) for (const fn of ["getShaderParameter", "getProgramParameter"]) {
    const o = WebGL2RenderingContext.prototype[fn];
    WebGL2RenderingContext.prototype[fn] = function (...r) { const a = now(); const v = o.apply(this, r); const d = now() - a; K.gl.n++; K.gl.ms += d; if (d > 5) K.gl.big.push([Math.round(a + d), Math.round(d), fn[3]]);
      if (d > 1000) (K.gl.slow ||= []).push({ ms: Math.round(d), fn, src: fn === "getShaderParameter" ? SRC.get(r[0]) : (this.getAttachedShaders(r[0]) || []).map((s) => SRC.get(s)).join("\n//----\n") }); return v; };
  }
  if (cfg.nonce && globalThis.WebGL2RenderingContext) {
    const s0 = WebGL2RenderingContext.prototype.shaderSource;
    // A #define does not survive ANGLE's preprocessor, so the first salted try (c1-c4) still hit the program cache.
    // Salt 2 puts a never-taken, unfoldable branch into main(): it reaches the translated source the cache keys on.
    const N = ([...String(cfg.nonce)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 900000) + 100000;
    const MAIN = /void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/;
    const salt2 = (gl, sh, src) => { if (!/^\s*#version\s+300\s+es/.test(src) || !MAIN.test(src)) return tag(src);
      const frag = gl.getShaderParameter(sh, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER; K.wk.salt2 = (K.wk.salt2 || 0) + 1;
      return src.replace(MAIN, (m) => m + (frag ? ` if (gl_FragCoord.x < -${N}.0) discard;` : ` if (gl_VertexID < -${N}) gl_PointSize = 1.0;`)); };
    WebGL2RenderingContext.prototype.shaderSource = function (sh, src) { K.wk.mainNonced++; return s0.call(this, sh, salt2(this, sh, src)); };
  }
  // Round 2 (load mode): where the main thread blocks, by call. Every WebGL2 method is timed (K1764's wrap): a call over
  // 30 ms is kept [start, ms, fn, what] (what = "sh<len>" for a shader arg, "pr<vertLen+fragLen>" for a program). Long
  // animation frames over 150 ms keep their top two scripts (invoker | function | file:char | ms) for blocks outside GL.
  K.gw = []; K.loaf = [];
  if (cfg.wrap && globalThis.WebGL2RenderingContext) {
    const P = WebGL2RenderingContext.prototype; const gas = P.getAttachedShaders;
    const what = (gl, r) => { const a = r[0]; try { if (a instanceof WebGLShader) return "sh" + (SRC.get(a)?.length ?? "?");
      if (a instanceof WebGLProgram) return "pr" + (gas.call(gl, a) || []).map((s) => SRC.get(s)?.length ?? "?").join("+"); } catch {} return typeof a === "number" ? String(a) : ""; };
    for (const fn of Object.getOwnPropertyNames(P)) {
      const d = Object.getOwnPropertyDescriptor(P, fn); if (fn === "constructor" || typeof d?.value !== "function") continue; const o = d.value;
      P[fn] = function (...r) { const a = now(); const v = o.apply(this, r); const t = now() - a; if (t > 30 && K.gw.length < 400) K.gw.push([Math.round(a), Math.round(t), fn, what(this, r)]); return v; };
    }
  }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 150 && K.loaf.length < 300) K.loaf.push([Math.round(e.startTime), Math.round(e.duration), Math.round(e.blockingDuration ?? -1),
    [...(e.scripts || [])].sort((x, y) => y.duration - x.duration).slice(0, 2).map((s) => `${s.invokerType}:${String(s.invoker).slice(0, 40)}|${s.sourceFunctionName}|${(s.sourceURL || "").split("/").pop()}:${s.sourceCharPosition}|${Math.round(s.duration)}`)]); })
    .observe({ type: "long-animation-frame", buffered: true }); } catch {}
  setInterval(() => {
    if (K.pass1 < 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0) K.pass1 = now();
    // round 2: when the reveal set started and stopped standing in for the rest set (K1764: the rest compiles at first need)
    if (cfg.wrap) { const c = globalThis.__knotGf?.compileLog; if (c) { if (c.rv && K.rvOn < 0) K.rvOn = now(); if (!c.rv && K.rvOn >= 0 && K.rvOff < 0) K.rvOff = now(); } }
    const l = document.getElementById("knot-loading");
    if (l && l.style.opacity === "1") K.lup = 1;
    if (K.shown < 0 && K.lup && l && l.style.opacity === "0") K.shown = now();
  }, 20);
  // The finish sampler (pass mode): after each frame's rAF callbacks, gl.finish() on the app canvas's context; `fin` is
  // the time finish blocked (GPU work still queued), `tot` frame start to its return (CPU + GPU, serialised).
  K.fin = { on: false, rec: [] }; let gl = null; const ctxs = [];
  const gc0 = HTMLCanvasElement.prototype.getContext; // remember every WebGL2 context the page makes (the app's is the live one on screen)
  HTMLCanvasElement.prototype.getContext = function (k, ...r) { const c = gc0.call(this, k, ...r); if (k === "webgl2" && c && !ctxs.includes(c)) ctxs.push(c); return c; };
  const glOf = () => { if (gl && !gl.isContextLost()) return gl; const live = ctxs.filter((c) => c.canvas.isConnected && !c.isContextLost()).sort((a, b) => b.canvas.width * b.canvas.height - a.canvas.width * a.canvas.height); K.fin.nctx = ctxs.length; K.fin.size = live[0] ? live[0].canvas.width + "x" + live[0].canvas.height : null; return (gl = live[0] || null); };
  // gl.finish() returned in 0 ms (Chrome treats it as a flush) and fence status came back ~270 ms late, so the GPU time is
  // a 1x1 readPixels from the default framebuffer after each frame: it blocks until the context's queued work is done.
  // Done every frame it serializes CPU and GPU, so `fin` = that frame's GPU work (plus a readback round trip), `cpu` =
  // frame start -> after the rAF callbacks.
  const px = new Uint8Array(4);
  const raf = (t) => { if (K.fr.length < 40000) K.fr.push(t); if (K.fin.on) setTimeout(() => { const g = glOf(); if (!g) return; const a = now();
    const rfb = g.getParameter(g.READ_FRAMEBUFFER_BINDING); const pb = g.getParameter(g.PIXEL_PACK_BUFFER_BINDING); if (pb) g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); g.bindFramebuffer(g.READ_FRAMEBUFFER, rfb); if (pb) g.bindBuffer(g.PIXEL_PACK_BUFFER, pb);
    const b = now(); K.fin.rec.push([t, a - t, b - a, b - t]); }, 0); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  addEventListener("pointermove", () => { if (K.tt.length < 20000) K.tt.push(now()); }, { capture: true, passive: true });
}, cfg);

const info = () => page.evaluate(() => {
  const t = [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((s) => /^P\d/.test(s.trim()));
  const nav = performance.getEntriesByType("navigation")[0];
  return { stamp: (t || "").trim().slice(0, 90), snd: window.__knotParams?.()?.soundMode, badge: (() => { try { return window.__knotDaily?.()?.badgeText ?? null; } catch { return "err"; } })(), vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio,
    nav: nav ? { resp: Math.round(nav.responseEnd), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), transfer: nav.transferSize } : null };
});
const gfStats = () => page.evaluate(() => {
  const G = globalThis.__knotGf; if (!G) return null; const s = G.stats;
  return { passes: s.passes, rebuilds: s.rebuilds, fallback: s.fallback, worker: s.worker, compileWorker: s.compileWorker, compileWarmed: s.compileWarmed,
    compileIssued: s.compileIssued, compileReady: s.compileReady, compileFirstMs: s.compileFirstMs, switchedMs: s.switchedMs,
    compileStartAt: s.compileStartAt, compileStart: s.compileStart, compileEarlyOk: s.compileEarlyOk, compileRouteAt: s.compileRouteAt, waitFrames: s.waitFrames, timed: G.timed };
});
const PERF = () => page.evaluate(() => { const p = window.__knotPerf?.(1); return p ? { now: performance.now(), asleep: p.asleep, state: p.state, frames: p.totalFrames, cost: p.totalCostMs,
  updates: p.updates, sim: p.host?.snapSim ?? null, kind: p.host?.kind ?? null } : null; });
const kGet = (k, from) => page.evaluate((k, from) => globalThis.__k1740[k].slice(from), k, from);
const kLen = (k) => page.evaluate((k) => globalThis.__k1740[k].length, k);
const ringLen = (name) => page.evaluate((n) => { const G = globalThis.__knotGf; const r = n === "gpuMs" ? G?.gpuMs : G?.stats?.[n]; return r ? r.length : 0; }, name);
// stat rings keep the last GF_STAT_RING values while length counts every push: the tail since `len0`
const ringTail = (name, len0) => page.evaluate((n, len0) => { const G = globalThis.__knotGf; const r = n === "gpuMs" ? G?.gpuMs : G?.stats?.[n]; if (!r) return [];
  const a = Array.from(r); const k = Math.min(a.length, r.length - len0); return k > 0 ? a.slice(a.length - k) : []; }, name, len0);

async function goto(url) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.evaluate(() => navigator.wakeLock?.request("screen").catch(() => {})).catch(() => {}); // keeps the screen on; wakes nothing
}
async function waitSleep(capMs) {
  const t0 = Date.now();
  for (;;) {
    const p = await PERF();
    if (p && p.asleep && p.state !== "loading" && p.frames > 30) return p;
    if (Date.now() - t0 > capMs) return null;
    if ((await visible()) !== "visible") await stop("tab hidden while waiting for sleep");
    await sleep(400);
  }
}
// The drag start: the thread sample nearest the viewport's centre (k1643's dragPoint).
const dragPoint = () => page.evaluate(() => {
  const R = window.__knotRenderer(); const wt = R.root.worldTransform; const cx = innerWidth / 2, cy = innerHeight * 0.42;
  let best = null, bd = 1e18;
  for (let c = 0; c < R.chainSamples.length; c++) { const s = R.chainSamples[c]; if (!s) continue;
    for (let i = 2; i < s.count - 2; i += 3) { const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
      const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; } } }
  return best;
});
// K1369's drag: 60 CDP touch moves 50 ms apart, +115 px across and a 125 px sine dip (CSS px).
async function drag(pt) {
  await page.touchscreen.touchStart(pt.x, pt.y);
  const grabbed = await page.evaluate(() => (window.__knotPS?.()?.grabbedParticle ?? -1) >= 0).catch(() => null);
  let g3 = null;
  for (let i = 1; i <= 60; i++) { const u = i / 60; await page.touchscreen.touchMove(pt.x + 115 * u, pt.y + 125 * Math.sin(u * Math.PI)); await sleep(50);
    if (i === 3) g3 = await page.evaluate(() => { const p = window.__knotPS?.(); return p ? p.grabbedParticle : "noPS"; }).catch((e) => "err"); }
  await page.touchscreen.touchEnd();
  return grabbed ? true : `false/g3=${g3}`;
}
const fps = (fr) => { const d = []; for (let i = 1; i < fr.length; i++) d.push(fr[i] - fr[i - 1]); return { n: d.length, mean: d.length ? +((fr[fr.length - 1] - fr[0]) / d.length).toFixed(1) : null, p50: q(d, 0.5), p90: q(d, 0.9), max: q(d, 1) }; };

try {
  if (mode === "load") {
    const [tag, link, rend, nonce] = args;
    await arm({ nonce: nonce || null, wrap: true });
    const url = `${SITE}?${link}${SND}${rend === "gf" ? GFQ : ""}`;
    const th = thermal();
    const t0 = Date.now();
    await goto(url);
    // Round 2: wait until the first pass and the loader's hide, then until the compile queue is idle (no program
    // pending; K1764: without parallel compile the rest wait for an idle slot or first need) and quiet for 2 s warm /
    // 5 s cold after the last program was ready; 20 s quiet with programs still pending ends it too (noted).
    let s;
    const quiet = nonce ? 5000 : 2000;
    for (;;) {
      s = await page.evaluate(() => { const K = globalThis.__k1740, G = globalThis.__knotGf; const c = G?.compileLog;
        return { pass1: K.pass1, shown: K.shown, now: performance.now(), fb: G?.stats?.fallback, pending: !!c?.pending, rv: !!c?.rv,
          lastDone: Math.max(-1, ...(c?.pass ?? []).map((e) => e.done), ...(c?.comp ?? []).map((e) => e.done)) }; });
      const since = s.now - Math.max(s.pass1, s.shown, s.lastDone);
      if (s.pass1 > 0 && s.shown > 0 && !s.pending && (!s.rv || !nonce) && since > quiet) break; // cold: also wait out the reveal set
      if (s.pass1 > 0 && s.shown > 0 && since > 20000) { s.stillPending = true; break; }
      if (s.fb && s.shown > 0 && s.now - s.shown > 1500) break;
      if (Date.now() - t0 > 180000) { s.capped = true; break; }
      if ((await visible()) !== "visible") await stop("tab hidden during a load");
      await sleep(250);
    }
    const K = await page.evaluate(() => { const K = globalThis.__k1740, G = globalThis.__knotGf, c = G?.compileLog ?? {}; const end = performance.now();
      // rAF gaps over a window: the longest, where, how many over 100 ms, frames counted
      const gaps = (a, b) => { let mx = 0, at = -1, n = 0, fr = 0; for (let i = 1; i < K.fr.length; i++) { const x = K.fr[i - 1], y = K.fr[i]; if (y <= a || x >= b) continue;
        const d = y - x; fr++; if (d > 100) n++; if (d > mx) { mx = d; at = x; } } return { max: Math.round(mx), at: Math.round(at), over100: n, frames: fr }; };
      const p1 = K.pass1 > 0 ? K.pass1 : end, sh = K.shown > 0 ? K.shown : end;
      return { pass1: K.pass1, shown: K.shown, rvOn: K.rvOn, rvOff: K.rvOff, gapRv: K.rvOff > 0 ? gaps(K.rvOff - 2000, end) : null, raf0: K.fr[0] ?? -1, end: Math.round(end), wk: K.wk, gl: { n: K.gl.n, ms: Math.round(K.gl.ms), big: K.gl.big.length },
        gw: [...K.gw].sort((x, y) => y[1] - x[1]).slice(0, 6), gwN: K.gw.length, gwMs: K.gw.reduce((s, x) => s + x[1], 0),
        lt: [...K.lt].sort((x, y) => y[1] - x[1]).slice(0, 5), ltN: K.lt.length, ltMs: K.lt.reduce((s, x) => s + x[1], 0),
        loaf: [...K.loaf].sort((x, y) => y[1] - x[1]).slice(0, 4),
        gapPre: gaps(0, p1), gapMid: gaps(Math.min(p1, sh), Math.max(p1, sh)), gapAfter: gaps(Math.max(p1, sh), end),
        cl: { total: c.total, ready: c.ready, pending: !!c.pending, rv: !!c.rv, noKhr: c.noKhr ?? null, presentedAt: c.presentedAt ?? null,
          pass: (c.pass ?? []).map((e) => [e.set, e.kind, e.len, Math.round(e.at), Math.round(e.done), Math.round(e.finMs)]), comp: (c.comp ?? []).map((e) => [e.prog, Math.round(e.done), Math.round(e.finMs)]),
          quick: c.quick ?? null }, // K1777 s2: the quick tier (`gfx=quick`): ready, shown, full (gave way), on, linkMs
        slow: K.gl.slow || [] }; });
    for (const [i, s] of K.slow.entries()) writeFileSync(join(OUT, `slow_${tag}_${i}_${s.ms}ms.glsl`), s.src || ""); delete K.slow;
    const I = await info(), G = await gfStats();
    const lastReady = Math.max(-1, ...K.cl.pass.map((e) => e[4]), ...K.cl.comp.map((e) => e[1]));
    const r = { mode, tag, link, rend, nonce: nonce || null, url: url.replace(SITE, ""), thermal: th, ...I, k: K, gf: G, lastReady, capped: !!s.capped, stillPending: !!s.stillPending };
    row(r);
    const f = (v) => (v == null || v < 0 ? "-" : (v / 1000).toFixed(2));
    // the longest block: the longest long task, the GL calls inside it and the long animation frame over it
    const top = K.lt[0]; const inTop = top ? K.gw.filter((g) => g[0] >= top[0] - 5 && g[0] + g[1] <= top[0] + top[1] + 5).slice(0, 2) : [];
    const lf = top ? K.loaf.find((x) => x[0] <= top[0] + 5 && x[0] + x[1] >= top[0] + top[1] - 5) : null;
    const g = (x) => `${x.max}ms@${f(x.at)} n>100 ${x.over100}/${x.frames}`;
    console.log(`${tag} ${link.slice(0, 8)}${nonce ? " COLD" : ""}: pass1 ${f(K.pass1)} shown ${f(K.shown)} lastReady ${f(lastReady)} (${K.cl.ready}/${K.cl.total} pend ${K.cl.pending} rv ${K.cl.rv} noKhr ${K.cl.noKhr}) end ${f(K.end)}` +
      ` | LT ${K.ltN} ${K.ltMs}ms top ${top ? `${top[1]}ms@${f(top[0])}` : "-"} gl[${inTop.map((x) => `${x[2]} ${x[3]} ${x[1]}ms`).join("; ")}] loaf[${lf ? lf[3].join(" ; ") : "-"}]` +
      ` | gaps pre ${g(K.gapPre)} | mid ${g(K.gapMid)} | after ${g(K.gapAfter)} | GLwrap ${K.gwN} ${K.gwMs}ms | s2 ${K.wk.salt2 ?? 0} | ${I.vw}x${I.vh}@${I.dpr} th ${th?.status ?? "?"}${s.capped ? " CAPPED" : ""}${s.stillPending ? " PENDING" : ""}`);
  } else if (mode === "pass") {
    const [tag, halves] = args;
    // halves "x": today's renderer, the same continuous loop (the baseline the forced passes sit on)
    await arm(halves === "x" ? { cont: true } : { gfo: { halves: halves === "1", redraw: true }, cont: true });
    await goto(`${SITE}?${A4}&am=instant${SND}${halves === "x" ? "" : GFQ}`);
    const slept = await waitSleep(90000);
    const G0 = await gfStats();
    if (!G0 || G0.passes === 0) await sleep(4000);
    await sleep(1500);
    const win = async (fn, fin = false) => {
      const lens = { gpu: await ringLen("gpuMs"), cpu: await ringLen("cpuPassMs") }; const f0 = await kLen("fr"); const tt0 = await kLen("tt"); const g0 = await gfStats(); const p0 = await PERF();
      if (fin) await page.evaluate(() => { globalThis.__k1740.fin.rec = []; globalThis.__k1740.fin.on = true; });
      const extra = await fn();
      const F = fin ? await page.evaluate(() => { const f = globalThis.__k1740.fin; f.on = false; f.rec.ctx = f.size + "/" + f.nctx; return { rec: f.rec, ctx: f.size + "/" + f.nctx }; }) : null;
      const p1 = await PERF(); const g1 = await gfStats(); const fr = await kGet("fr", f0);
      const gpu = await ringTail("gpuMs", lens.gpu), cpu = await ringTail("cpuPassMs", lens.cpu); const wall = (p1.now - p0.now) / 1000;
      const fs = F && { ctx: F.ctx, n: F.rec.length, cpu: q(F.rec.map((r) => r[1]), 0.5), fin50: q(F.rec.map((r) => r[2]), 0.5), fin90: q(F.rec.map((r) => r[2]), 0.9), tot50: q(F.rec.map((r) => r[3]), 0.5), tot90: q(F.rec.map((r) => r[3]), 0.9) };
      return { wall: +wall.toFixed(2), passesPerS: g1 && g0 ? +((g1.passes - g0.passes) / wall).toFixed(1) : null, frame: fps(fr), gpuMs: { n: gpu.length, p50: q(gpu, 0.5), p90: q(gpu, 0.9) }, cpuPassMs: { n: cpu.length, p50: q(cpu, 0.5), p90: q(cpu, 0.9) },
        asleep0: p0.asleep, asleep1: p1.asleep, simAdv: p1.sim != null ? +(p1.sim - p0.sim).toFixed(3) : null, pm: (await kLen("tt")) - tt0, fin: fs, ...extra };
    };
    // (the fence-timed windows are off: Chrome reported fences ~270 ms late under 50 ms frames, and the poll spins the CPU)
    const rest = await win(async () => { await sleep(6000); return {}; });
    const restF = await win(async () => { await sleep(4000); return {}; }, true);
    const dragW = await win(async () => ({ grabbed: await drag(await dragPoint()) }));
    await sleep(1000);
    const dragF = await win(async () => ({ grabbed: await drag(await dragPoint()) }), true);
    const I = await info(), G = await gfStats();
    row({ mode, tag, halves: halves === "1", slept: !!slept, thermal: thermal(), ...I, gf: G, rest, restF, drag: dragW, dragF });
    const s = (w) => !w ? "-" : `frame mean ${w.frame.mean} p50 ${w.frame.p50}/p90 ${w.frame.p90} (${w.frame.n}) pass/s ${w.passesPerS} pm ${w.pm} sim+ ${w.simAdv} cpu ${w.cpuPassMs.p50}/${w.cpuPassMs.p90}` + (w.fin ? ` FIN ${w.fin.ctx} n${w.fin.n} cpu ${w.fin.cpu} fin ${w.fin.fin50}/${w.fin.fin90} tot ${w.fin.tot50}/${w.fin.tot90}` : "");
    console.log(`${tag} h=${halves} progs=${G?.compileIssued} fb=${G?.fallback || "-"} | REST ${s(rest)} | ${s(restF)} | DRAG(g ${dragW.grabbed}) ${s(dragW)} | ${s(dragF)} | slept ${!!slept}`);
  } else if (mode === "drag") {
    const [tag, rend] = args;
    await arm({});
    await goto(`${SITE}?${A4}&am=instant${SND}${rend === "gf" ? GFQ : ""}`);
    const slept = await waitSleep(90000);
    await sleep(1500);
    const pt = await dragPoint();
    const sl0 = await ringLen("showAt"); const f0 = await kLen("fr"); const g0 = await gfStats(); const p0 = await PERF();
    const grabbed = await drag(pt);
    const p1 = await PERF(); const g1 = await gfStats(); const fr = await kGet("fr", f0);
    const sa = await ringTail("showAt", sl0); let inst = 0; for (let i = 1; i < sa.length; i += 2) if (sa[i] >= p0.now && sa[i] <= p1.now) inst++;
    const wall = (p1.now - p0.now) / 1000;
    const r = { wall: +wall.toFixed(2), simPerWall: p0.sim != null && p1.sim != null ? +((p1.sim - p0.sim) / wall).toFixed(3) : null, appFps: +((p1.frames - p0.frames) / wall).toFixed(1),
      mainMsPerFrame: p1.frames > p0.frames ? +((p1.cost - p0.cost) / (p1.frames - p0.frames)).toFixed(2) : null, updatesPerS: p1.updates != null ? +((p1.updates - p0.updates) / wall).toFixed(1) : null,
      installsPerS: g1 ? +(inst / wall).toFixed(1) : null, rebuildsPerS: g1 ? +((g1.rebuilds - g0.rebuilds) / wall).toFixed(1) : null, passesPerS: g1 ? +((g1.passes - g0.passes) / wall).toFixed(1) : null, frame: fps(fr) };
    const ps = await waitSleep(20000);
    const I = await info();
    row({ mode, tag, rend, slept: !!slept, grabbed, pt, thermal: thermal(), ...I, kind: p1.kind, ...r, sleepAfterS: ps ? +((ps.now - p1.now) / 1000).toFixed(2) : null });
    console.log(`${tag} ${rend} grab ${grabbed}: sim/wall ${r.simPerWall} appFps ${r.appFps} frame p50 ${r.frame.p50} p90 ${r.frame.p90} | builds/s ${r.installsPerS ?? "-"} (rebuilds/s ${r.rebuildsPerS ?? "-"}) passes/s ${r.passesPerS ?? "-"} updates/s ${r.updatesPerS} main ${r.mainMsPerFrame} ms/f | ${p1.kind}`);
  } else if (mode === "shot") {
    // K1777 s2: optional link (default A_4) and `qhold` (gf keeps drawing the quick tier, `gfx=quick` links, gf_app.ts)
    const [file, link, hold] = args;
    await arm(hold === "qhold" ? { gfo: { qhold: true } } : {});
    await goto(`${SITE}?${link || A4}${SND}${GFQ}`);
    const slept = await waitSleep(90000);
    await sleep(2000);
    const I = await info(), G = await gfStats();
    await page.screenshot({ path: file, captureBeyondViewport: false });
    const Q = await page.evaluate(() => globalThis.__knotGf?.compileLog?.quick ?? null).catch(() => null);
    row({ mode, file, slept: !!slept, ...I, gf: G, quick: Q });
    console.log(`shot ${file} quick ${JSON.stringify(Q)} slept ${!!slept} ${I.vw}x${I.vh}@${I.dpr} passes ${G?.passes} fb ${G?.fallback || "-"} stamp ${I.stamp}`);
  } else if (mode === "storage") {
    // levi.dev's localStorage keys and value lengths (read-only), to show what the run's loads changed
    if (args[1]) await goto(args[1]);
    const ks = await page.evaluate(() => { try { return Object.keys(localStorage).sort().map((k) => [k, (localStorage.getItem(k) || "").length]); } catch (e) { return String(e); } });
    row({ mode, tag: args[0], ks });
    console.log(`${args[0]}: ${JSON.stringify(ks).slice(0, 400)}`);
  } else console.log("unknown mode " + mode);
} finally {
  await browser.disconnect();
}

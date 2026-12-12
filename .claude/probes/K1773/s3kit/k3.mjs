// K1773 s3: k73.mjs plus out.collision (__knotCollision on main and in each worker, read after the last phase).
// K1773: k71.mjs plus, per window, snapshots/s (__knotPerf().host.snapshots), and the settle window's milestones
// (settle.ms.firstAsleep = the load settle time). Run through t73.ps1.
// K1771 s1: k1643.mjs plus, per window, sim/wall (__knotPhys simTime), the physics host (__knotPerf().host) and gf's compile state at the window's start and end (cw0/cw1).
// K1643 s1: where the time goes under rp=gf. One link per run, one Chrome per run, headed, hardware GPU,
// real time. Phases (env PHASES, comma list, in this order): load, settle, rest, drag, mem, game.
//   node k1643.mjs <base> <query> <out.json>
// env: PROFILE=<dir> (kept; COLD=1 removes it first = a cold load), PROF=1 (CPU profiles of main and every
// worker: the load, the rest window, the drag; write <out>.<target>.<phase>.cpuprofile summaries into the json),
// VIEW=full|quarter (1600x900 or 800x450 CSS px, dsf 1.5), SETTLE_S (60), REST_S (10), DRAG_S (10), MEM_S (120),
// GAME_MOVES (12), GFOPTS=<json> (window.__knotGfOpts before load), DRAGOPTS=<json> (__knotGfOpts merged in for the
// drag only), LOADCAP_S (240: the load phase's wait for gf's switch-in), WATCHDOG=0 (--disable-gpu-watchdog).
// In-page recorders (no CDP polling inside a window): every rAF callback's ms by frame timestamp (requestAnimationFrame
// wrapped), the GPU time of everything but gf's own timed pass (TIME_ELAPSED segments from a frame's first draw to the
// callback's end, paused around gf's own query; gf's pass is __knotGf.gpuMs), texture + renderbuffer bytes
// (tex*/renderbufferStorage* wrapped), long tasks, paint entries, and a 50 ms poll of the load milestones.
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname, basename } from "node:path";

const [, , base, query, outFile] = process.argv;
const E = process.env;
const PHASES = (E.PHASES ?? "load,settle,rest,drag").split(",").map((s) => s.trim()).filter(Boolean);
const PROF = E.PROF === "1";
const SETTLE_S = +(E.SETTLE_S ?? 60), REST_S = +(E.REST_S ?? 10), DRAG_S = +(E.DRAG_S ?? 10), MEM_S = +(E.MEM_S ?? 120);
const GAME_MOVES = +(E.GAME_MOVES ?? 12), LOADCAP_S = +(E.LOADCAP_S ?? 240);
const VIEW = E.VIEW ?? "full";
const vp = VIEW === "quarter" ? { width: 800, height: 450 } : { width: 1600, height: 900 };
const profileDir = E.PROFILE ?? `${dirname(outFile)}/prof_tmp_${Date.now()}`;
if (E.COLD === "1") rmSync(profileDir, { recursive: true, force: true });
mkdirSync(dirname(outFile), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(1) + "s";
const log = (...a) => console.log(T(), ...a);

const INIT = (gfopts) => {
  if (gfopts) window.__knotGfOpts = gfopts;
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  const K = (window.__k43 = { lt: [], paint: {}, ft: [], fms: [], fn: [], gseg: [], gsegT: [], ms: {}, lost: 0, tex: 0, rb: 0, texN: 0, gpuTimer: false, disjoint: 0 });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([+e.startTime.toFixed(1), +e.duration.toFixed(1)]); }).observe({ type: "longtask", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.paint[e.name] = +e.startTime.toFixed(1); }).observe({ type: "paint", buffered: true }); } catch {}
  addEventListener("webglcontextlost", () => { K.lost++; }, true);
  // milestones
  const mark = (k) => { if (K.ms[k] == null) K.ms[k] = +performance.now().toFixed(1); };
  const iv = setInterval(() => {
    try {
      if (typeof window.__knotPerf === "function") {
        mark("hooks");
        const p = window.__knotPerf(1);
        if (p.totalFrames > 0) mark("firstFrame");
        if (p.state !== "loading") mark("notLoading");
        if (p.asleep && p.state !== "loading") mark("firstAsleep");
      }
      const st = globalThis.__knotGf?.stats;
      if (st) {
        mark("gf");
        if (st.compileReady > 0) mark("gfFirstProgram");
        if (st.switchedMs > 0) { K.ms.gfSwitch = +st.switchedMs.toFixed(1); }
        if (st.passes > 0) mark("gfFirstPass");
      }
      if (K.ms.gfFirstPass != null && K.ms.firstAsleep != null) clearInterval(iv);
    } catch {}
  }, 50);
  // rAF callbacks by frame
  const raf = window.requestAnimationFrame.bind(window);
  let curT = -1, curI = -1;
  const G = { gl: null, ext: null, mine: null, appActive: false, pend: [] };
  const endMine = () => { if (G.mine) { G.gl.__end.call(G.gl, G.ext.TIME_ELAPSED_EXT); G.pend.push([G.mine, curT]); G.mine = null; } };
  const pollGpu = () => {
    const gl = G.gl; if (!gl) return;
    while (G.pend.length) {
      const [q, t] = G.pend[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      G.pend.shift();
      if (gl.getParameter(G.ext.GPU_DISJOINT_EXT)) K.disjoint++;
      else { K.gseg.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); K.gsegT.push(t); }
      gl.deleteQuery(q);
    }
  };
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (t !== curT) { curT = t; K.ft.push(t); K.fms.push(0); K.fn.push(0); curI = K.ft.length - 1; }
    pollGpu();
    const s = performance.now(); G.inRaf = true;
    try { cb(t); } finally { G.inRaf = false; K.fms[curI] += performance.now() - s; K.fn[curI]++; endMine(); }
  });
  // WebGL wrappers: GPU segments + texture bytes (the app's context = the one with the most draws)
  const P = WebGL2RenderingContext.prototype;
  const st = new WeakMap();
  const S = (gl) => { let s = st.get(gl); if (!s) { s = { unit: 0, bound: new Map(), texB: new Map(), rbB: new Map(), rbBound: null, draws: 0 }; st.set(gl, s); } return s; };
  const BPP = { 0x8058: 4, 0x8814: 16, 0x881a: 8, 0x8815: 12, 0x8230: 8, 0x822e: 4, 0x822d: 2, 0x822f: 4, 0x8229: 1, 0x822b: 2, 0x8d70: 16, 0x8d82: 16, 0x8236: 4, 0x8235: 4, 0x823c: 8, 0x8d76: 8, 0x8d7c: 4, 0x8232: 1, 0x88f0: 4, 0x81a6: 4, 0x8cac: 4, 0x8cad: 8, 0x8d48: 1, 0x8c43: 4, 0x8051: 4, 0x1906: 1, 0x1909: 1, 0x190a: 2, 0x8d62: 2, 0x8056: 2, 0x8057: 2 };
  const bppOf = (fmt, type) => {
    if (fmt === 0x1908 || fmt === 0x1907) return type === 0x1406 ? 16 : type === 0x140b || type === 0x8d61 ? 8 : 4; // RGBA/RGB unsized
    return BPP[fmt] ?? 4;
  };
  const texTarget = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t);
  const recount = () => { let tb = 0, n = 0, rb = 0; for (const [gl, s] of [[G.gl, G.gl && st.get(G.gl)]]) { if (!s) continue; for (const m of s.texB.values()) { n++; for (const b of m.values()) tb += b; } for (const b of s.rbB.values()) rb += b; } K.tex = tb; K.texN = n; K.rb = rb; };
  const setTex = (gl, target, key, bytes) => {
    const s = S(gl); const tex = s.bound.get(s.unit + ":" + texTarget(target)); if (!tex) return;
    let m = s.texB.get(tex); if (!m) { m = new Map(); s.texB.set(tex, m); } m.set(key, bytes);
  };
  const w = (name, f) => { const o = P[name]; if (!o) return; P[name] = function (...a) { return f.call(this, o, a); }; };
  P.__end = P.endQuery; P.__beginRaw = P.beginQuery;
  w("activeTexture", function (o, a) { S(this).unit = a[0] - 0x84c0; return o.apply(this, a); });
  w("bindTexture", function (o, a) { S(this).bound.set(S(this).unit + ":" + a[0], a[1]); return o.apply(this, a); });
  w("deleteTexture", function (o, a) { S(this).texB.delete(a[0]); return o.apply(this, a); });
  w("texImage2D", function (o, a) {
    let wd, ht, fmt = a[2], type;
    if (a.length >= 8 && typeof a[3] === "number" && typeof a[4] === "number" && a.length !== 6) { wd = a[3]; ht = a[4]; type = a[7]; }
    else { const src = a[5]; wd = src?.width ?? src?.videoWidth ?? 0; ht = src?.height ?? src?.videoHeight ?? 0; type = a[4]; }
    setTex(this, a[0], a[1] + ":" + a[0], wd * ht * bppOf(fmt, type));
    return o.apply(this, a);
  });
  w("texStorage2D", function (o, a) { let b = 0, wd = a[3], ht = a[4]; for (let l = 0; l < a[1]; l++) { b += Math.max(1, wd >> l) * Math.max(1, ht >> l) * bppOf(a[2]); } setTex(this, a[0], "s", b * (a[0] === 0x8513 ? 6 : 1)); return o.apply(this, a); });
  w("texImage3D", function (o, a) { setTex(this, a[0], a[1] + ":3d", a[3] * a[4] * a[5] * bppOf(a[2], a[8])); return o.apply(this, a); });
  w("texStorage3D", function (o, a) { setTex(this, a[0], "s3", a[3] * a[4] * a[5] * bppOf(a[2]) * 1.34); return o.apply(this, a); });
  w("bindRenderbuffer", function (o, a) { S(this).rbBound = a[1]; return o.apply(this, a); });
  w("deleteRenderbuffer", function (o, a) { S(this).rbB.delete(a[0]); return o.apply(this, a); });
  w("renderbufferStorage", function (o, a) { const s = S(this); if (s.rbBound) s.rbB.set(s.rbBound, a[2] * a[3] * bppOf(a[1])); return o.apply(this, a); });
  w("renderbufferStorageMultisample", function (o, a) { const s = S(this); if (s.rbBound) s.rbB.set(s.rbBound, a[3] * a[4] * bppOf(a[2]) * Math.max(1, a[1])); return o.apply(this, a); });
  w("beginQuery", function (o, a) {
    if (this === G.gl && G.ext && a[0] === G.ext.TIME_ELAPSED_EXT) { endMine(); G.appActive = true; }
    return o.apply(this, a);
  });
  w("endQuery", function (o, a) { const r = o.apply(this, a); if (this === G.gl && G.ext && a[0] === G.ext.TIME_ELAPSED_EXT) G.appActive = false; return r; });
  const onDraw = function () {
    const s = S(this); s.draws++;
    if (!G.gl || (G.gl !== this && s.draws > (st.get(G.gl)?.draws ?? 0) + 50)) {
      if (G.gl !== this) { G.gl = this; G.ext = this.getExtension("EXT_disjoint_timer_query_webgl2"); K.gpuTimer = !!G.ext; G.mine = null; G.pend = []; }
    }
    if (this === G.gl && G.ext && G.inRaf && !G.mine && !G.appActive) { G.mine = this.createQuery(); P.__beginRaw.call(this, G.ext.TIME_ELAPSED_EXT, G.mine); }
  };
  for (const n of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements", "clear", "blitFramebuffer"]) {
    w(n, function (o, a) { onDraw.call(this); return o.apply(this, a); });
  }
  window.__k43recount = () => { recount(); return { tex: K.tex, texN: K.texN, rb: K.rb, canvas: G.gl ? [G.gl.drawingBufferWidth, G.gl.drawingBufferHeight] : null }; };
};

// the raw beginQuery must bypass our wrapper: capture it before INIT patches (INIT runs in page; we fix up there)
const INIT_SRC = `(${INIT.toString()})(${E.GFOPTS ? E.GFOPTS : "null"})`;

const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--enable-precise-memory-info"];
if (E.WATCHDOG === "0") args.push("--disable-gpu-watchdog");
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000, args });
const out = { base, query, view: VIEW, phases: PHASES, prof: PROF, cold: E.COLD === "1", gfopts: E.GFOPTS ?? null, startedAt: new Date().toISOString() };
const save = () => writeFileSync(outFile, JSON.stringify(out, null, 1));

// ---- CPU profiles ----
const workers = new Map(); // url basename -> client
const label = (u) => { const b = basename(u.split("?")[0]); return b.replace(/-[\w-]{8}\.js$/, "").replace(/\.js$/, ""); };
async function profStart(client) { await client.send("Profiler.enable"); await client.send("Profiler.setSamplingInterval", { interval: 250 }); await client.send("Profiler.start"); }
async function profStop(client) { const { profile } = await client.send("Profiler.stop"); return profile; }
function summarize(profile, top = 15) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const key = (n) => { const f = n.callFrame; return `${f.functionName || "(anon)"} ${f.url ? basename(f.url.split("?")[0]).replace(/-[\w-]{8}\.js$/, "") + ":" + (f.lineNumber + 1) : ""}`.trim(); };
  const self = new Map(), incl = new Map(); let total = 0, idle = 0, gc = 0, prog = 0;
  const { samples, timeDeltas } = profile;
  for (let i = 0; i < samples.length; i++) {
    const dt = (timeDeltas[i + 1] ?? timeDeltas[i] ?? 0) / 1000; total += dt;
    const n = nodes.get(samples[i]); const k = key(n);
    if (k.startsWith("(idle)")) { idle += dt; continue; }
    if (k.startsWith("(garbage collector)")) gc += dt;
    if (k.startsWith("(program)")) prog += dt;
    self.set(k, (self.get(k) ?? 0) + dt);
    const seen = new Set(); let id = samples[i];
    while (id != null) { const kk = key(nodes.get(id)); if (!seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) ?? 0) + dt); } id = parent.get(id); }
  }
  const busy = total - idle;
  const r2 = (x) => +x.toFixed(1);
  const topOf = (m, n) => [...m.entries()].filter(([k]) => !k.startsWith("(root)")).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, r2(v), +(100 * v / Math.max(1e-9, busy)).toFixed(1)]);
  return { totalMs: r2(total), busyMs: r2(busy), idlePct: +(100 * idle / Math.max(1e-9, total)).toFixed(1), gcMs: r2(gc), programMs: r2(prog), topSelf: topOf(self, top), topIncl: topOf(incl, 40) };
}
function busyRuns(profile, minMs = 50) {
  // contiguous non-idle stretches (the main thread's long tasks), each with its heaviest frames
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const runs = []; let t = 0, cur = null;
  const { samples, timeDeltas } = profile;
  for (let i = 0; i < samples.length; i++) {
    const dt = (timeDeltas[i + 1] ?? 0) / 1000;
    const n = nodes.get(samples[i]); const isIdle = n.callFrame.functionName === "(idle)";
    if (!isIdle) { if (!cur) cur = { start: t, ms: 0, ids: [] }; cur.ms += dt; cur.ids.push([samples[i], dt]); cur.end = t + dt; }
    else if (cur) { if (cur.ms >= minMs) runs.push(cur); cur = null; }
    t += dt;
  }
  if (cur && cur.ms >= minMs) runs.push(cur);
  return runs.map((r) => {
    const incl = new Map(), self = new Map();
    for (const [sid, dt] of r.ids) {
      const f = nodes.get(sid).callFrame; const sk = f.functionName || "(anon)"; self.set(sk, (self.get(sk) ?? 0) + dt);
      const seen = new Set(); let id = sid;
      while (id != null) { const g = nodes.get(id).callFrame; const k = (g.functionName || "(anon)") + (g.url ? " " + basename(g.url.split("?")[0]).replace(/-[\w-]{8}\.js$/, "") + ":" + (g.lineNumber + 1) : ""); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) ?? 0) + dt); } id = parent.get(id); }
    }
    const top = (m, n) => [...m.entries()].filter(([k]) => !k.startsWith("(root)") && !k.startsWith("(program)")).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(1)]);
    return { startMs: +r.start.toFixed(0), ms: +r.ms.toFixed(1), incl: top(incl, 12), self: top(self, 5) };
  });
}

// ---- in-page window readers ----
const GFKEYS = ["exportMs", "tablesMs", "keysMs", "packMs", "uploadMs", "cpuPassMs", "rvMs", "lkMs", "lkPosMs", "lkUpMs", "ptMs", "gwMs", "dynMs", "rtMs", "gatherMs", "mainMs", "workMs", "latencyMs", "showMs", "chanGatherMs", "gwXMs", "gwJMs", "gwVMs", "gwIMs", "gw2Ms", "gw2Diff", "chanGwMs", "chanGwDiff"];
async function winStart(page, client) {
  const m = await client.send("Performance.getMetrics");
  const pm = Object.fromEntries(m.metrics.map((x) => [x.name, x.value]));
  const s = await page.evaluate((GFKEYS) => {
    const K = window.__k43; const st = globalThis.__knotGf?.stats; const p = window.__knotPerf?.(1);
    const gf = {}; if (st) for (const k of GFKEYS) gf[k] = (st[k] ?? []).length;
    return { now: performance.now(), fi: K.ft.length, gi: K.gseg.length, gpu: (globalThis.__knotGf?.gpuMs ?? []).length, gf, passes: st?.passes ?? 0, rebuilds: st?.rebuilds ?? 0, composites: st?.composites ?? 0,
      physMs: p?.physMs ?? 0, substeps: p?.substeps ?? 0, snaps: p?.host?.snapshots ?? 0, loop: window.__knotLoop ? window.__knotLoop().frames : 0, lp: window.__knotLoop ? JSON.parse(JSON.stringify(window.__knotLoop().flags)) : null, cost: p?.totalCostMs ?? 0, costN: p?.totalFrames ?? 0, sim: window.__knotPhys?.()?.simTime ?? null, host: p?.host ? JSON.parse(JSON.stringify(p.host)) : null, cw: st ? { ready: st.compileReady, issued: st.compileIssued, worker: st.compileWorker } : null };
  }, GFKEYS);
  return { pm, s };
}
async function winEnd(page, client, w0) {
  const m = await client.send("Performance.getMetrics");
  const pm = Object.fromEntries(m.metrics.map((x) => [x.name, x.value]));
  const r = await page.evaluate((w0, GFKEYS) => {
    const K = window.__k43; const st = globalThis.__knotGf?.stats; const p = window.__knotPerf?.(1);
    const q = (a, f) => { if (!a.length) return null; const b = Float64Array.from(a).sort(); return +b[Math.min(b.length - 1, Math.floor(f * b.length))].toFixed(2); };
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    const stat = (a) => (a.length ? { n: a.length, mean: +(sum(a) / a.length).toFixed(2), p50: q(a, 0.5), p95: q(a, 0.95), max: q(a, 1), sum: +sum(a).toFixed(1) } : { n: 0 });
    const now = performance.now(); const wallMs = now - w0.now;
    const ft = K.ft.slice(w0.fi), fms = K.fms.slice(w0.fi);
    const iv = []; for (let i = 1; i < ft.length; i++) iv.push(ft[i] - ft[i - 1]);
    // GPU: our segments per frame t (everything but gf's timed pass)
    const segT = K.gsegT.slice(w0.gi), seg = K.gseg.slice(w0.gi);
    const per = new Map(); for (let i = 0; i < seg.length; i++) per.set(segT[i], (per.get(segT[i]) ?? 0) + seg[i]);
    const gfg = (globalThis.__knotGf?.gpuMs ?? []).slice(w0.gpu);
    const gf = {}; if (st) for (const k of GFKEYS) { const a = (st[k] ?? []).slice(w0.gf[k] ?? 0); if (a.length) gf[k] = stat(a); }
    return {
      wallMs: +wallMs.toFixed(0), frames: ft.length, fps: +(1000 * ft.length / wallMs).toFixed(1),
      interval: stat(iv), rafMs: stat(fms), rafBusyPct: +(100 * sum(fms) / wallMs).toFixed(1),
      gpuOther: stat([...per.values()]), gpuOtherFrames: per.size, gpuGf: stat(gfg),
      gpuMsPerS: +(1000 * (sum(seg) + sum(gfg)) / wallMs).toFixed(1),
      physMsPerS: p ? +(1000 * (p.physMs - w0.physMs) / wallMs).toFixed(1) : null, substepsPerS: p ? +(1000 * (p.substeps - w0.substeps) / wallMs).toFixed(1) : null,
      snapsPerS: p?.host ? +(1000 * ((p.host.snapshots ?? 0) - w0.snaps) / wallMs).toFixed(1) : null, lagEndS: p?.host?.lagS ?? null,
      loopFrames: window.__knotLoop ? window.__knotLoop().frames - w0.loop : null, loopStopped: window.__knotLoop ? window.__knotLoop().stopped : null, loopBy: (() => { const L = window.__knotLoop?.(); if (!L || !w0.lp) return null; const o = {}; for (const k of Object.keys(L.flags)) { const a = L.flags[k], b = w0.lp[k] ?? {}; const fr = a.frames - (b.frames ?? 0), so = a.sole - (b.sole ?? 0), pu = a.pushes - (b.pushes ?? 0); if (fr || so || pu) o[k] = [fr, so, pu]; } return o; })(),
      appCostMsPerFrame: p && p.totalFrames > w0.costN ? +((p.totalCostMs - w0.cost) / (p.totalFrames - w0.costN)).toFixed(2) : null, appFrames: p ? p.totalFrames - w0.costN : null,
      gfPasses: (st?.passes ?? 0) - w0.passes, gfRebuilds: (st?.rebuilds ?? 0) - w0.rebuilds, gfComposites: (st?.composites ?? 0) - w0.composites, gf,
      chan: st ? { state: st.chan, opens: st.chanOpens, builds: st.chanBuilds, stale: st.chanStale } : null,
      asleep: p?.asleep ?? null, state: p?.state ?? null, plucks: p?.plucks ?? null, lost: K.lost, disjoint: K.disjoint, simPerWall: (() => { const s = window.__knotPhys?.()?.simTime; return s != null && w0.sim != null ? +((s - w0.sim) * 1000 / wallMs).toFixed(3) : null; })(), host: p?.host ? JSON.parse(JSON.stringify(p.host)) : null, cw0: w0.cw, cw1: st ? { ready: st.compileReady, issued: st.compileIssued, worker: st.compileWorker } : null,
    };
  }, w0.s, GFKEYS);
  const d = (k) => (pm[k] ?? 0) - (w0.pm[k] ?? 0);
  r.cdp = { taskMs: +(1000 * d("TaskDuration")).toFixed(0), scriptMs: +(1000 * d("ScriptDuration")).toFixed(0), layoutMs: +(1000 * d("LayoutDuration")).toFixed(0), styleMs: +(1000 * d("RecalcStyleDuration")).toFixed(0) };
  r.cdp.mainBusyPct = +(100 * r.cdp.taskMs / Math.max(1, r.wallMs)).toFixed(1);
  r.cdp.mainIdlePct = +(100 - r.cdp.mainBusyPct).toFixed(1);
  return r;
}
// gf_inherit memo counters (the builds/inh probe build only: expose_inherit.patch puts them on each global)
const INH = `(() => { const c = globalThis.__k43inh; if (!c) return null; const o = {}; for (const k in c) o[k] = { h: c[k].hits, m: c[k].misses }; return JSON.stringify(o); })()`;
async function inhRead(client) {
  const r = { main: null };
  try { const v = await client.send("Runtime.evaluate", { expression: INH, returnByValue: true }); r.main = v.result.value ? JSON.parse(v.result.value) : null; } catch {}
  for (const [name, c] of workers) { try { const v = await c.send("Runtime.evaluate", { expression: INH, returnByValue: true }); if (v.result.value) r[name] = JSON.parse(v.result.value); } catch {} }
  return r;
}
function inhDiff(a, b) {
  const o = {};
  for (const t of Object.keys(b)) { if (!b[t]) continue; for (const k of Object.keys(b[t])) { const h = b[t][k].h - (a[t]?.[k]?.h ?? 0), m = b[t][k].m - (a[t]?.[k]?.m ?? 0); o[`${t}.${k}`] = { hits: h, misses: m, rate: h + m ? +(h / (h + m)).toFixed(3) : null }; } }
  return o;
}
async function profAll(page, client, fn, tag) {
  if (!PROF) return fn();
  const targets = [["main", client], ...[...workers.entries()]];
  for (const [, c] of targets) await profStart(c).catch(() => {});
  const res = await fn();
  out.profiles ??= {};
  for (const [name, c] of targets) {
    try { const p = await profStop(c); writeFileSync(`${outFile}.${name}.${tag}.cpuprofile`, JSON.stringify(p)); out.profiles[`${tag}:${name}`] = summarize(p); if (tag === "load" && name === "main") out.loadRuns = busyRuns(p, 50); } catch (e) { out.profiles[`${tag}:${name}`] = { error: String(e).slice(0, 200) }; }
  }
  save();
  return res;
}
async function heap(page) {
  const r = {};
  for (const [name, c] of [["main", await page.target().createCDPSession()], ...[...workers.entries()]]) {
    try { await c.send("HeapProfiler.enable"); await c.send("HeapProfiler.collectGarbage"); const h = await c.send("Runtime.getHeapUsage"); r[name] = +(h.usedSize / 1048576).toFixed(1); } catch (e) { r[name] = String(e).slice(0, 80); }
  }
  r.gpu = await page.evaluate(() => window.__k43recount());
  r.gpu.texMB = +(r.gpu.tex / 1048576).toFixed(1); r.gpu.rbMB = +(r.gpu.rb / 1048576).toFixed(1);
  return r;
}
async function dragPoint(page) {
  return page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform;
    let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
}
async function dragArc(page, pt, sec, dir = 1) {
  const sc = vp.width / 1600;
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  const steps = Math.floor(sec * 1000 / 40);
  for (let s = 1; s <= steps; s++) {
    const u = s / steps;
    await page.mouse.move(pt.x + dir * sc * 150 * u, pt.y + sc * (95 * Math.sin(u * Math.PI * 0.9) + 30 * u));
    await sleep(40);
  }
  await page.mouse.up();
}

try {
  const page = await browser.newPage();
  const client = await page.target().createCDPSession();
  await client.send("Performance.enable");
  page.on("workercreated", (w) => { const l = label(w.url()); let n = l, i = 2; while (workers.has(n)) n = `${l}#${i++}`; workers.set(n, w.client); log("worker", n); });
  page.on("workerdestroyed", (w) => { for (const [k, c] of workers) if (c === w.client) workers.delete(k); });
  page.on("pageerror", (e) => log("pageerror", String(e.message).slice(0, 160)));
  await page.evaluateOnNewDocument(INIT_SRC);
  // ---- load ----
  const nav0 = Date.now();
  const loadFn = async () => {
    await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 600000 });
    out.loadEventMs = Date.now() - nav0;
    // wait for gf's first pass (cap), then for not-loading
    const t0 = Date.now();
    while (Date.now() - t0 < LOADCAP_S * 1000) {
      const ms = await page.evaluate(() => window.__k43.ms);
      if (ms.gfFirstPass != null) break;
      if (!query.includes("rp=gf") && ms.notLoading != null && Date.now() - t0 > 2000) break;
      await sleep(250);
    }
  };
  if (PHASES.includes("load") && PROF) {
    for (const [, c] of [["main", client]]) await profStart(c);
    await loadFn();
    const p = await profStop(client); writeFileSync(`${outFile}.main.load.cpuprofile`, JSON.stringify(p));
    out.profiles = { "load:main": summarize(p) }; out.loadRuns = busyRuns(p, 50);
  } else await loadFn();
  const L = await page.evaluate(() => { const K = window.__k43; const st = globalThis.__knotGf?.stats; return { ms: K.ms, paint: K.paint, longtasks: K.lt, lost: K.lost, gpuTimer: K.gpuTimer,
    stamp: (document.body?.innerText ?? "").match(/P\d v\S+ \S+/)?.[0] ?? null, gf: st ? { compileIssued: st.compileIssued, compileReady: st.compileReady, compileFirstMs: st.compileFirstMs, switchedMs: st.switchedMs, compileWorker: st.compileWorker, fallback: st.fallback, worker: st.worker } : null,
    perf: window.__knotPerf?.(1), daily: (() => { try { const d = window.__knotDaily?.(); return d ? { isDaily: d.isDaily ?? d.daily ?? null, badge: d.badgeText ?? null } : null; } catch { return null; } })() }; });
  const lt = L.longtasks;
  L.longSummary = { n: lt.length, totalMs: +lt.reduce((s, x) => s + x[1], 0).toFixed(0), longest: lt.reduce((m, x) => Math.max(m, x[1]), 0), over200: lt.filter((x) => x[1] > 200).length };
  out.load = L; out.params = await page.evaluate(() => (window.__knotParams ? window.__knotParams() : null)).catch(() => null); save();
  log("load", JSON.stringify({ ms: L.ms, paint: L.paint, long: L.longSummary, stamp: L.stamp, gf: L.gf }));
  if (L.ms.gfFirstPass == null) { log("gf never switched in within the cap"); }
  // ---- settle: from now until asleep or SETTLE_S after navigation ----
  if (PHASES.includes("settle")) {
    const w0 = await winStart(page, client);
    const t0 = Date.now();
    while (Date.now() - nav0 < SETTLE_S * 1000) {
      const p = await page.evaluate(() => { const p = window.__knotPerf?.(1); return p ? { asleep: p.asleep, state: p.state } : null; });
      if (p && p.asleep && p.state !== "loading") break;
      await sleep(1000);
    }
    out.settle = await winEnd(page, client, w0); out.settle.fromNavS = +((t0 - nav0) / 1000).toFixed(1); out.settle.slept = out.settle.asleep; out.settle.ms = await page.evaluate(() => window.__k43.ms).catch(() => null);
    save(); log("settle", JSON.stringify({ fps: out.settle.fps, int: out.settle.interval, raf: out.settle.rafMs, cdp: out.settle.cdp, phys: out.settle.physMsPerS, gpu: out.settle.gpuMsPerS, asleep: out.settle.asleep, rebuilds: out.settle.gfRebuilds }));
  }
  // ---- rest ----
  if (PHASES.includes("rest")) {
    await profAll(page, client, async () => {
      const i0 = await inhRead(client);
      const w0 = await winStart(page, client); await sleep(REST_S * 1000);
      out.rest = await winEnd(page, client, w0);
      out.rest.inh = inhDiff(i0, await inhRead(client));
    }, "rest");
    save(); log("rest", JSON.stringify({ fps: out.rest.fps, raf: out.rest.rafMs, cdp: out.rest.cdp, phys: out.rest.physMsPerS, gpu: out.rest.gpuMsPerS, loop: out.rest.loopFrames, stopped: out.rest.loopStopped, asleep: out.rest.asleep, plucks: out.rest.plucks, rebuilds: out.rest.gfRebuilds }));
  }
  // ---- drag ----
  if (PHASES.includes("drag")) {
    const pt = await dragPoint(page); out.dragPoint = pt;
    if (E.DRAGOPTS) await page.evaluate((o) => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), ...o }; }, JSON.parse(E.DRAGOPTS));
    await profAll(page, client, async () => {
      const i0 = await inhRead(client);
      const w0 = await winStart(page, client); await dragArc(page, pt, DRAG_S);
      out.drag = await winEnd(page, client, w0);
      out.drag.inh = inhDiff(i0, await inhRead(client));
    }, "drag");
    save(); log("drag", JSON.stringify({ fps: out.drag.fps, int: out.drag.interval, raf: out.drag.rafMs, cdp: out.drag.cdp, phys: out.drag.physMsPerS, gpu: out.drag.gpuMsPerS, gpuGf: out.drag.gpuGf, gpuOther: out.drag.gpuOther, rebuilds: out.drag.gfRebuilds, passes: out.drag.gfPasses }));
  }
  // ---- memory ----
  if (PHASES.includes("mem")) {
    out.memAfterLoad = await heap(page); save(); log("mem0", JSON.stringify(out.memAfterLoad));
    const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < MEM_S * 1000) { const pt = await dragPoint(page); if (pt) await dragArc(page, pt, 5, k % 2 ? -1 : 1); k++; }
    await sleep(3000);
    out.memAfterDrags = await heap(page); out.memDrags = k; save(); log("mem1", JSON.stringify(out.memAfterDrags));
  }
  // ---- gameplay: moves toward the exit, then the finish ----
  if (PHASES.includes("game")) {
    out.game = { moves: [] };
    const fb0 = await page.evaluate(() => { const f = window.__knotFabric?.(); return f ? { head: f.head, solved: f.solved, choices: f.choiceMoves } : null; });
    if (!fb0) out.game.error = "no fabric";
    else {
      const w0 = await winStart(page, client);
      for (let m = 0; m < GAME_MOVES; m++) {
        const ch = await page.evaluate(() => window.__knotFabric().choiceMoves);
        if (!ch?.length) break;
        ch.sort((a, b) => a.moves - b.moves);
        const mw = await winStart(page, client);
        const ok = await page.evaluate((e) => window.__knotTurnMove(e), ch[0].edge);
        const t1 = Date.now();
        await sleep(100);
        while (Date.now() - t1 < 8000) { const a = await page.evaluate(() => { const f = window.__knotFabric(); return f.animating || f.solved; }); if (a === false) break; if ((await page.evaluate(() => window.__knotFabric().solved))) break; await sleep(100); }
        await sleep(200);
        const r = await winEnd(page, client, mw);
        out.game.moves.push({ edge: ch[0].edge, ok, ms: Date.now() - t1, fps: r.fps, int: r.interval, raf: r.rafMs, gpu: r.gpuMsPerS, gpuOther: r.gpuOther, gpuGf: r.gpuGf, rebuilds: r.gfRebuilds, mainBusy: r.cdp.mainBusyPct });
        if (await page.evaluate(() => window.__knotFabric().solved)) { out.game.solvedAt = m + 1; break; }
      }
      out.game.allMoves = await winEnd(page, client, w0);
      // the finish: confetti (thrown by the solve, else on demand)
      const solved = await page.evaluate(() => window.__knotFabric().solved);
      if (!solved) await page.evaluate(() => window.__knotConfettiBurst?.());
      const cw = await winStart(page, client); await sleep(4000);
      out.game.finish = await winEnd(page, client, cw); out.game.finish.solved = solved;
      out.game.confetti = await page.evaluate(() => { const c = window.__knotConfetti?.(); return c ? { active: c.active, stats: c.stats } : null; });
    }
    save(); log("game", JSON.stringify({ moves: out.game.moves?.length, solvedAt: out.game.solvedAt, all: out.game.allMoves && { fps: out.game.allMoves.fps, int: out.game.allMoves.interval, raf: out.game.allMoves.rafMs }, fin: out.game.finish && { fps: out.game.finish.fps, int: out.game.finish.interval, raf: out.game.finish.rafMs } }));
  }
  // K1773 s3: the collision implementation on main and in every worker that loaded it (__knotCollision).
  out.collision = { pageOrigin: await page.evaluate(() => performance.timeOrigin), main: await page.evaluate(() => globalThis.__knotCollision ?? null).catch(() => null), workers: [] };
  for (const w of page.workers()) { try { const c = await w.evaluate(() => globalThis.__knotCollision ?? null); if (c) out.collision.workers.push({ url: w.url().split("/").pop(), ...c }); } catch {} }
  log("collision", JSON.stringify(out.collision));
  out.lostTotal = await page.evaluate(() => window.__k43.lost);
  out.endedAt = new Date().toISOString(); save();
  log("DONE");
} catch (e) { out.error = String(e?.stack ?? e).slice(0, 800); save(); console.error("FAILED", out.error); process.exitCode = 2; }
await browser.close().catch(() => {});
if (!E.PROFILE) rmSync(profileDir, { recursive: true, force: true });


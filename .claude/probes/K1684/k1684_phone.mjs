// K1684 + K1689 + K1369 + K1456 (k1684_phone.mjs): the phone sitting of 2026-12-06, from K1369 s4's
// k1369s4_motion.mjs. Runs in the K156 pass's OWN tab (lib.mjs myPage); the drag goes in over CDP touch
// (page.touchscreen = Input.dispatchTouchEvent into the page), nothing reaches the phone itself.
//   node k1684_phone.mjs <pass config.json> <label> <cells> [reps] [owner]
//     cells: comma list; "cold" = one first load of rp=gf (Levi's link, default appearance): ms to the first gf
//     composite and the longest long task; "<link>:<setting>" = load (am=instant), wait for sleep, a 10 s rest window
//     (fps, GPU ms/s = TIME_ELAPSED segments of every draw outside gf's own timed pass + __knotGf.gpuMs, as K1643s12),
//     then a 20 s CDP touch drag (sim/wall, worker ms/substep, fps, installs/s, gf pass ms) and the settle after it.
//     Drag cells run reps times, the cell order reversed on odd reps (ABBA).
//   links: A4 = 4.FGH1HtvQeDjm6e4BII (maze A_4), L = 3.FGH1HtvQeDjm6e4BII (Levi's link)
//   settings: today (today's renderer), gf4 (rp=gf&gfh=1, snapshot channel at 4 slices = the default since
//     ee4851e71, set explicitly), gf0 (the same, chanPool 0: the channel builds in the gf worker alone)
//   owner: the phone lock's owner; its file's mtime is refreshed before every cell (the lock goes stale at 30 min).
// Beside every cell, through adb (read-only, K1369's samplers): every core's clock and the GPU's every 100 ms, every
// Chrome thread's stat + schedstat every 500 ms; the thermal status and temperatures.
// Output: out/k1684_<label>.json (untracked) and one console line a cell.
import { CFG, connect, myPage, ensureViewport, assertFree, sleep, thermal } from "../../../scripts/phone_pass/lib.mjs";
import { writeFileSync, mkdirSync, existsSync, readFileSync, utimesSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const label = process.argv[3];
const cellsIn = process.argv[4].split(",");
const reps = +(process.argv[5] || 1);
const owner = process.argv[6] || "";
mkdirSync(join(here, "out"), { recursive: true });
const file = join(here, `out/k1684_${label}.json`);
const LINK = { A4: "4.FGH1HtvQeDjm6e4BII", L: "3.FGH1HtvQeDjm6e4BII" };
const SETQ = { today: "", gf4: "&rp=gf&gfh=1", gf0: "&rp=gf&gfh=1" };
const SETO = { today: null, gf4: { chanPool: 4 }, gf0: { chanPool: 0 } };
const DRAG_S = +(process.env.K1684_DRAG_S || 20), REST_S = +(process.env.K1684_REST_S || 10), PRE_REST_S = 5;
const lockFile = join(process.env.TEMP || "", "claude-phone.lock");
const refreshLock = () => { try { if (owner && existsSync(lockFile) && readFileSync(lockFile, "utf8").startsWith(owner)) { const n = new Date(); utimesSync(lockFile, n, n); } } catch {} };

const adb = (cmd) => execFileSync(CFG.adb, ["-s", CFG.serial, "shell", cmd], { encoding: "utf8" });
const gnode = adb("ls -d /sys/class/devfreq/*gpu*").trim().split(/\s+/)[0];
const ncpu = adb("ls -d /sys/devices/system/cpu/cpu[0-9]*").trim().split(/\s+/).length;
const topo = adb("cat /sys/devices/system/cpu/cpu[0-9]*/cpufreq/cpuinfo_max_freq").trim().split(/\s+/).map((x) => +x / 1000);
const clk = []; let cbuf = "";
const clkS = spawn(CFG.adb, ["-s", CFG.serial, "shell",
  `while true; do f=""; for c in /sys/devices/system/cpu/cpu[0-9]*/cpufreq/scaling_cur_freq; do read v < $c; f="$f $v"; done; read g < ${gnode}/cur_freq; echo "F$f G $g"; sleep 0.1; done`]);
clkS.stdout.on("data", (d) => { cbuf += d; const l = cbuf.split(/\r?\n/); cbuf = l.pop(); const t = Date.now();
  for (const x of l) { const m = /^F ([\d ]+) G (\d+)/.exec(x.trim()); if (m) clk.push([t, m[1].trim().split(/\s+/).map((v) => +v / 1000), +m[2] / 1e6]); } });
const thr = []; let tbuf = ""; let cur = null; let curP = 0;
const thrS = spawn(CFG.adb, ["-s", CFG.serial, "shell",
  `while true; do echo "T"; for p in $(pgrep -f com.android.chrome); do echo "P $p"; for t in /proc/$p/task/*; do read a < $t/stat; read b < $t/schedstat; echo "$a|$b"; done; done; echo "E"; sleep 0.5; done`]);
thrS.stdout.on("data", (d) => { tbuf += d; const l = tbuf.split(/\r?\n/); tbuf = l.pop();
  for (const x of l) {
    if (x === "T") { cur = { t: Date.now(), th: {} }; continue; }
    if (x === "E") { if (cur) thr.push(cur); cur = null; continue; }
    if (!cur) continue;
    if (x.startsWith("P ")) { curP = +x.slice(2); continue; }
    const [st, ss] = x.split("|"); if (!st || !ss) continue;
    const o = st.indexOf("("), c = st.lastIndexOf(")"); if (o < 0 || c < 0) continue;
    const tid = +st.slice(0, o).trim(), comm = st.slice(o + 1, c), f = st.slice(c + 2).split(" ");
    const [run, wait] = ss.trim().split(/\s+/).map(Number);
    cur.th[tid] = { p: curP, comm, cpu: +f[36], run, wait };
  } });
const threads = (t0, t1) => {
  const a = thr.filter((s) => s.t >= t0 && s.t <= t1); if (a.length < 2) return null;
  const s0 = a[0], s1 = a[a.length - 1], w = (s1.t - s0.t) / 1000; const rows = [];
  for (const [tid, x1] of Object.entries(s1.th)) { const x0 = s0.th[tid] ?? { run: 0, wait: 0 };
    const run = (x1.run - x0.run) / 1e6 / w, wait = (x1.wait - x0.wait) / 1e6 / w; if (run < 20) continue;
    const cores = {}; for (const s of a) { const y = s.th[tid]; if (y) cores[y.cpu] = (cores[y.cpu] || 0) + 1; }
    rows.push({ tid: +tid, comm: x1.comm, run: +run.toFixed(0), wait: +wait.toFixed(0), cores }); }
  return { wall: +w.toFixed(2), rows: rows.sort((x, y) => y.run - x.run).slice(0, 10) };
};
const q = (a, p) => { const s = [...a].filter((v) => Number.isFinite(v)).sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : null; };
const clocks = (t0, t1) => {
  const a = clk.filter(([t]) => t >= t0 && t <= t1); if (!a.length) return null;
  return { n: a.length, cpu: Array.from({ length: a[0][1].length }, (_, i) => [q(a.map((x) => x[1][i]), 0.1), q(a.map((x) => x[1][i]), 0.5), q(a.map((x) => x[1][i]), 0.9)].map((v) => Math.round(v))),
    gpu: [q(a.map((x) => x[2]), 0.1), q(a.map((x) => x[2]), 0.5), q(a.map((x) => x[2]), 0.9)].map((v) => Math.round(v)) };
};
const skin = (th) => +((th?.temps ?? []).find((x) => x.startsWith("VIRTUAL-SKIN"))?.split(" ")[1] ?? NaN);

// In-page recorders (installed before the app's code on every navigation; identical for every setting).
const INJECT = (o) => {
  if (o) globalThis.__knotGfOpts = o;
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  const K = (globalThis.__k84 = { ft: [], lt: [], ms: {}, gseg: [], gsegT: [], gpuTimer: false, disjoint: 0, tt: [] });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([+e.startTime.toFixed(1), +e.duration.toFixed(1)]); }).observe({ type: "longtask", buffered: true }); } catch {}
  addEventListener("pointermove", () => { if (K.tt.length < 20000) K.tt.push(performance.now()); }, { capture: true, passive: true });
  const mark = (k) => { if (K.ms[k] == null) K.ms[k] = +performance.now().toFixed(1); };
  const iv = setInterval(() => {
    try {
      if (typeof globalThis.__knotPerf === "function") {
        const p = globalThis.__knotPerf(1);
        if (p.totalFrames > 0) mark("firstFrame");
        if (p.asleep && p.state !== "loading") mark("firstAsleep");
      }
      const st = globalThis.__knotGf?.stats;
      if (st) {
        if (st.switchedMs > 0) K.ms.gfSwitch = +st.switchedMs.toFixed(1);
        if (st.passes > 0) mark("gfFirstPass");
        if (st.composites > 0) mark("gfFirstComposite");
      }
      if (performance.now() > 90000) clearInterval(iv);
    } catch {}
  }, 50);
  const raf = globalThis.requestAnimationFrame.bind(globalThis);
  let curT = -1;
  const G = { gl: null, ext: null, mine: null, appActive: false, pend: [], inRaf: false };
  const endMine = () => { if (G.mine) { G.gl.__end84.call(G.gl, G.ext.TIME_ELAPSED_EXT); G.pend.push([G.mine, curT]); G.mine = null; } };
  const pollGpu = () => {
    const gl = G.gl; if (!gl) return;
    while (G.pend.length) {
      const [qq, t] = G.pend[0];
      if (!gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE)) break;
      G.pend.shift();
      if (gl.getParameter(G.ext.GPU_DISJOINT_EXT)) K.disjoint++;
      else { K.gseg.push(gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6); K.gsegT.push(t); }
      gl.deleteQuery(qq);
    }
  };
  globalThis.requestAnimationFrame = (cb) => raf((t) => {
    if (t !== curT) { curT = t; if (K.ft.length < 60000) K.ft.push(t); }
    pollGpu();
    G.inRaf = true;
    try { cb(t); } finally { G.inRaf = false; endMine(); }
  });
  if (typeof WebGL2RenderingContext === "undefined") return;
  const P = WebGL2RenderingContext.prototype;
  const draws = new WeakMap();
  const w = (name, f) => { const orig = P[name]; if (!orig) return; P[name] = function (...a) { return f.call(this, orig, a); }; };
  P.__end84 = P.endQuery; P.__begin84 = P.beginQuery;
  w("beginQuery", function (orig, a) { if (this === G.gl && G.ext && a[0] === G.ext.TIME_ELAPSED_EXT) { endMine(); G.appActive = true; } return orig.apply(this, a); });
  w("endQuery", function (orig, a) { const r = orig.apply(this, a); if (this === G.gl && G.ext && a[0] === G.ext.TIME_ELAPSED_EXT) G.appActive = false; return r; });
  const onDraw = function () {
    const n = (draws.get(this) ?? 0) + 1; draws.set(this, n);
    if (!G.gl || (G.gl !== this && n > (draws.get(G.gl) ?? 0) + 50)) {
      if (G.gl !== this) { G.gl = this; G.ext = this.getExtension("EXT_disjoint_timer_query_webgl2"); K.gpuTimer = !!G.ext; G.mine = null; G.pend = []; }
    }
    if (this === G.gl && G.ext && G.inRaf && !G.mine && !G.appActive) { G.mine = this.createQuery(); P.__begin84.call(this, G.ext.TIME_ELAPSED_EXT, G.mine); }
  };
  for (const n of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements", "clear", "blitFramebuffer"]) {
    w(n, function (orig, a) { onDraw.call(this); return orig.apply(this, a); });
  }
};

const PERF = () => { const p = globalThis.__knotPerf?.(1); return p ? { now: performance.now(), physMs: p.physMs, substeps: p.substeps, asleep: p.asleep, state: p.state, frames: p.totalFrames, cost: p.totalCostMs,
  sim: p.host?.snapSim ?? null, kind: p.kind ?? p.host?.kind ?? null, stamp: document.querySelector("#stamp, .stamp")?.textContent ?? null } : null; };
// A window's page-side reads: frame times, GPU segments, gf's stat series from absolute indices.
const WIN = () => { const K = globalThis.__k84; const g = globalThis.__knotGf; const s = g?.stats;
  return { now: performance.now(), fi: K.ft.length, gi: K.gseg.length, lti: K.lt.length, ti: K.tt.length, gpu: g?.gpuMs?.length ?? 0,
    passes: s?.passes ?? null, composites: s?.composites ?? null, rebuilds: s?.rebuilds ?? null, chanBuilds: s?.chanBuilds ?? null,
    lens: s ? Object.fromEntries(Object.entries(s).filter(([, v]) => v && typeof v === "object" && typeof v.length === "number" && typeof v.slice === "function").map(([k, v]) => [k, v.length])) : null }; };
const WINEND = (w0) => { const K = globalThis.__k84; const g = globalThis.__knotGf; const s = g?.stats; const now = performance.now();
  const ft = K.ft.slice(w0.fi); const dts = []; for (let i = 1; i < ft.length; i++) dts.push(ft[i] - ft[i - 1]);
  const segs = []; for (let i = 0; i < K.gseg.length; i++) if (K.gsegT[i] >= w0.now && K.gsegT[i] <= now) segs.push(K.gseg[i]);
  const gfg = g?.gpuMs ? g.gpuMs.slice(w0.gpu) : [];
  const ser = {}; if (s && w0.lens) for (const k of ["showAt", "showMs", "cpuPassMs", "workMs", "mainMs", "latencyMs", "pool", "tablesMs"]) if (s[k] && typeof s[k].slice === "function" && w0.lens[k] != null) ser[k] = Array.from(s[k].slice(w0.lens[k]));
  return { now, dts, segs, gfg, lt: K.lt.slice(w0.lti), touches: K.tt.slice(w0.ti), gpuTimer: K.gpuTimer, disjoint: K.disjoint,
    passes: s?.passes ?? null, composites: s?.composites ?? null, rebuilds: s?.rebuilds ?? null, chanBuilds: s?.chanBuilds ?? null, pool: s?.pool ?? null, chan: s?.chan ?? null, worker: s?.worker ?? null, fallback: s?.fallback ?? null, ser,
    pulses: (() => { try { return globalThis.__knotPulses?.().length ?? null; } catch { return null; } })() }; };
const sum = (a) => a.reduce((x, y) => x + (Number.isFinite(y) ? y : 0), 0);
const winSummary = (w0, w1) => { const wall = (w1.now - w0.now) / 1000;
  const r = { wallS: +wall.toFixed(2), frames: w1.dts.length + 1, fps: +((w1.dts.length + 1) / wall).toFixed(1), p50: q(w1.dts, 0.5), p90: q(w1.dts, 0.9), max: q(w1.dts, 1),
    gpuTimer: w1.gpuTimer, gpuMsPerS: w1.gpuTimer ? +((sum(w1.segs) + sum(w1.gfg)) / wall).toFixed(1) : null, gpuOtherMsPerS: w1.gpuTimer ? +(sum(w1.segs) / wall).toFixed(1) : null,
    gfPassGpuP50: q(w1.gfg, 0.5), gfPassGpuN: w1.gfg.length, gfCpuPassP50: q(w1.ser.cpuPassMs ?? [], 0.5),
    passesPerS: w1.passes != null && w0.passes != null ? +((w1.passes - w0.passes) / wall).toFixed(1) : null,
    compositesPerS: w1.composites != null && w0.composites != null ? +((w1.composites - w0.composites) / wall).toFixed(1) : null,
    rebuilds: w1.rebuilds != null && w0.rebuilds != null ? w1.rebuilds - w0.rebuilds : null,
    chanBuildsPerS: w1.chanBuilds != null && w0.chanBuilds != null ? +((w1.chanBuilds - w0.chanBuilds) / wall).toFixed(1) : null,
    longTasks: w1.lt.length, longestTask: w1.lt.length ? Math.max(...w1.lt.map((x) => x[1])) : 0, pulses: w1.pulses };
  const sa = w1.ser.showAt ?? []; let n = 0; for (let i = 1; i < sa.length; i += 2) if (sa[i] >= w0.now && sa[i] <= w1.now) n++;
  r.installsPerS = sa.length ? +(n / wall).toFixed(1) : (w1.ser.showAt ? 0 : null);
  r.workMsP50 = q(w1.ser.workMs ?? [], 0.5); r.showMsP50 = q(w1.ser.showMs ?? [], 0.5); r.latencyMsP50 = q(w1.ser.latencyMs ?? [], 0.5); r.mainMsP50 = q(w1.ser.mainMs ?? [], 0.5);
  r.poolSeen = w1.ser.pool ? [...new Set(w1.ser.pool)].slice(0, 6) : w1.pool; r.chan = w1.chan; r.worker = w1.worker; r.fallback = w1.fallback;
  return r; };
const phys = (a, b) => { const wall = (b.now - a.now) / 1000; const ds = b.substeps - a.substeps, dms = b.physMs - a.physMs;
  return { kind: b.kind, busyPerS: +(dms / wall).toFixed(0), msPerSubstep: ds > 0 ? +(dms / ds).toFixed(2) : null, substeps: ds,
    simPerWall: a.sim !== null && b.sim !== null ? +((b.sim - a.sim) / wall).toFixed(3) : null, appFps: +((b.frames - a.frames) / wall).toFixed(1),
    mainPerFrame: b.frames > a.frames ? +((b.cost - a.cost) / (b.frames - a.frames)).toFixed(2) : null, mainMsPerS: +((b.cost - a.cost) / wall).toFixed(0) }; };
// The grab point: the particle nearest the viewport's centre that is on screen (screen = root.position + world * s).
const GRAB = () => { const v = globalThis.__knotView?.(); const ps = globalThis.__knotPS?.(); if (!v || !ps?.positions) return null;
  const n = ps.particleCount ?? ps.positions.length / 2; const cx = innerWidth / 2, cy = innerHeight / 2; let best = null;
  for (let i = 0; i < n; i++) { const x = v.x + ps.positions[2 * i] * v.s, y = v.y + ps.positions[2 * i + 1] * v.s;
    if (x < 40 || x > innerWidth - 40 || y < 120 || y > innerHeight - 120) continue;
    const d = (x - cx) ** 2 + (y - cy) ** 2; if (!best || d < best.d) best = { d, x, y, i }; }
  return best ? { x: +best.x.toFixed(1), y: +best.y.toFixed(1), i: best.i, n, w: innerWidth, h: innerHeight } : { n, w: innerWidth, h: innerHeight }; };
const GRABBED = () => { const s = globalThis.__knotGf?.stats; return [globalThis.__knotPS?.()?.grabbedParticle ?? -2, s?.chan ?? null, s?.chanBuilds ?? null, s?.pool ?? null]; };

const browser = await connect();
const page = await myPage(browser);
const back = page.url();
const out = { label, sha: CFG.shaA, started: new Date().toISOString(), ncpu, topo, gnode, dragS: DRAG_S, restS: REST_S, runs: [] };
let initId = null;
const arm = async (st) => {
  if (initId) await page.removeScriptToEvaluateOnNewDocument(initId).catch(() => {});
  ({ identifier: initId } = await page.evaluateOnNewDocument(INJECT, SETO[st] ?? null));
};
const save = () => writeFileSync(file, JSON.stringify(out, null, 1));
const waitSleep = async (tw0, capMs) => { const polls = []; let slept = null;
  while (Date.now() - tw0 < capMs) { assertFree(); const p = await page.evaluate(PERF).catch(() => null); if (p) polls.push(p);
    if (p && p.asleep && p.state !== "loading" && p.frames > 30) { slept = p; break; } await sleep(300); }
  return { polls, slept }; };
try {
  const cold = cellsIn.filter((c) => c === "cold");
  const drags = cellsIn.filter((c) => c !== "cold").map((c) => c.split(":"));
  if (cold.length) {
    refreshLock(); assertFree();
    await ensureViewport(page); await arm("gf4");
    const url = `${CFG.hostA}/?${LINK.L}&snd=none${SETQ.gf4}`;
    const tw0 = Date.now(); const th0 = thermal();
    await page.goto(url, { waitUntil: "load", timeout: 90000 });
    await page.evaluate(() => navigator.wakeLock?.request("screen").catch(() => {}));
    // Up to 60 s: the first gf composite and the first sleep.
    let ms = {};
    while (Date.now() - tw0 < 60000) { assertFree(); ms = await page.evaluate(() => globalThis.__k84?.ms ?? {}).catch(() => ({}));
      if (ms.gfFirstComposite != null && ms.firstAsleep != null) break; await sleep(500); }
    const tw1 = Date.now();
    const r = await page.evaluate(() => { const K = globalThis.__k84; const nav = performance.getEntriesByType("navigation")[0];
      const ft = K.ft; let maxDt = 0, at = null; for (let i = 1; i < ft.length; i++) if (ft[i] - ft[i - 1] > maxDt) { maxDt = ft[i] - ft[i - 1]; at = ft[i - 1]; }
      return { ms: K.ms, lt: K.lt.slice(0, 200), nav: nav ? { responseEnd: +nav.responseEnd.toFixed(1), domContentLoaded: +nav.domContentLoadedEventEnd.toFixed(1), load: +nav.loadEventEnd.toFixed(1), transfer: nav.transferSize } : null,
        frames: ft.length, longestFrame: +maxDt.toFixed(1), longestFrameAt: at !== null ? +at.toFixed(1) : null, gpuTimer: K.gpuTimer,
        stats: (() => { const s = globalThis.__knotGf?.stats; return s ? { switchedMs: s.switchedMs, compileFirstMs: s.compileFirstMs, compileIssued: s.compileIssued, compileReady: s.compileReady, compileWorker: s.compileWorker, passes: s.passes, composites: s.composites, worker: s.worker, fallback: s.fallback } : null; })() }; });
    const toComp = r.ms.gfFirstComposite;
    const ltBefore = r.lt.filter(([t]) => toComp == null || t <= toComp);
    const run = { kind: "cold", url: url.replace(CFG.hostA, ""), thermal0: th0, thermal: thermal(), ...r,
      longestTaskToComposite: ltBefore.length ? Math.max(...ltBefore.map((x) => x[1])) : 0, longTasksToComposite: ltBefore.length,
      longestTaskAll: r.lt.length ? Math.max(...r.lt.map((x) => x[1])) : 0, clocks: clocks(tw0, tw1), perf: await page.evaluate(PERF).catch(() => null) };
    out.runs.push(run); save();
    console.log(`cold L gf: firstFrame ${r.ms.firstFrame} gfSwitch ${r.ms.gfSwitch} firstComposite ${r.ms.gfFirstComposite} asleep ${r.ms.firstAsleep} longestTask(to comp) ${run.longestTaskToComposite} (${run.longTasksToComposite} tasks) longestTask(all) ${run.longestTaskAll} longestFrame ${r.longestFrame}@${r.longestFrameAt} compile ${JSON.stringify(r.stats)} skin ${skin(run.thermal)} status ${run.thermal?.status}`);
  }
  for (let rr = 0; rr < reps; rr++) for (const [lk, st] of rr % 2 ? [...drags].reverse() : drags) {
    refreshLock(); assertFree();
    await ensureViewport(page);
    await arm(st);
    const url = `${CFG.hostA}/?${LINK[lk] ?? lk}&am=instant&snd=none${SETQ[st]}`;
    const run = { kind: "drag", rep: rr, link: lk, setting: st, url: url.replace(CFG.hostA, ""), thermal0: thermal() };
    const tw0 = Date.now();
    await page.goto(url, { waitUntil: "load", timeout: 90000 });
    await page.evaluate(() => navigator.wakeLock?.request("screen").catch(() => {}));
    const { polls, slept } = await waitSleep(tw0, 45000);
    run.sleepS = slept ? +(slept.now / 1000).toFixed(2) : null;
    if (!slept) run.note = "never slept before the rest window";
    run.stamp = polls.at(-1)?.stamp ?? null;
    // Rest window (K1689): PRE_REST_S after the sleep, then REST_S.
    await sleep(PRE_REST_S * 1000); assertFree();
    const r0 = await page.evaluate(WIN); const pr0 = await page.evaluate(PERF); const tr0 = Date.now();
    await sleep(REST_S * 1000); assertFree();
    const r1 = await page.evaluate(WINEND, r0); const pr1 = await page.evaluate(PERF); const tr1 = Date.now();
    run.rest = { ...winSummary(r0, r1), asleep0: pr0?.asleep, asleep1: pr1?.asleep, substeps: pr1 && pr0 ? pr1.substeps - pr0.substeps : null, clocks: clocks(tr0, tr1) };
    // The drag (K1369 / K1684).
    const grab = await page.evaluate(GRAB); run.grab = grab;
    const x0 = grab?.x ?? 205, y0 = grab?.y ?? 376;
    const ax = Math.min(110, x0 - 25, (grab?.w ?? 411) - 25 - x0), ay = Math.min(110, y0 - 90, (grab?.h ?? 753) - 90 - y0);
    const d0 = await page.evaluate(WIN); const pf0 = await page.evaluate(PERF); const td0 = Date.now();
    await page.touchscreen.touchStart(x0, y0);
    let moves = 0; const grabbed = [];
    while (Date.now() - td0 < DRAG_S * 1000) {
      const t = (Date.now() - td0) / 1000;
      await page.touchscreen.touchMove(x0 + ax * Math.sin((2 * Math.PI * t) / 5), y0 + ay * Math.sin((2 * Math.PI * t) / 3.3)); moves++;
      if (moves % 20 === 1) grabbed.push(await page.evaluate(GRABBED));
      await sleep(50);
    }
    const d1 = await page.evaluate(WINEND, d0); const pf1 = await page.evaluate(PERF); const td1 = Date.now();
    await page.touchscreen.touchEnd();
    run.drag = { ...winSummary(d0, d1), moves, touches: d1.touches.length, amp: [Math.round(ax), Math.round(ay)], grabbedSamples: grabbed,
      phys: phys(pf0, pf1), clocks: clocks(td0, td1), threads: threads(td0 - 300, td1 + 300) };
    let ps = null; const ts0 = Date.now();
    while (Date.now() - ts0 < 15000) { assertFree(); const p = await page.evaluate(PERF); if (p?.asleep) { ps = p; break; } await sleep(250); }
    run.sleepAfterReleaseS = ps ? +((ps.now - pf1.now) / 1000).toFixed(2) : null;
    run.thermal = thermal();
    out.runs.push(run); save();
    const D = run.drag, R = run.rest;
    const th = (D.threads?.rows ?? []).slice(0, 5).map((x) => `${x.comm}:${x.run}/${x.wait}`).join(" ");
    console.log(`${rr} ${lk} ${st}: sleep ${run.sleepS} | rest fps ${R.fps} gpu ${R.gpuMsPerS} (gf p50 ${R.gfPassGpuP50} x${R.gfPassGpuN}) passes/s ${R.passesPerS} pulses ${R.pulses} asleep ${R.asleep0}/${R.asleep1} | drag sim/wall ${D.phys.simPerWall} ms/sub ${D.phys.msPerSubstep} busy ${D.phys.busyPerS} fps ${D.fps} p90 ${D.p90} inst/s ${D.installsPerS} gfGpu ${D.gfPassGpuP50} cpuPass ${D.gfCpuPassP50} work ${D.workMsP50} pool ${JSON.stringify(D.poolSeen)} grabbed ${JSON.stringify(grabbed.slice(0, 4))} moves ${moves} | gpuclk ${D.clocks?.gpu} cpu7 ${JSON.stringify(D.clocks?.cpu?.at(-1))} skin ${skin(run.thermal)} st ${run.thermal?.status} | ${th}`);
  }
} catch (e) { out.error = String(e && e.message || e); console.log("ERROR", out.error); }
finally {
  out.ended = new Date().toISOString(); save();
  if (initId) await page.removeScriptToEvaluateOnNewDocument(initId).catch(() => {});
  await page.goto(back, { waitUntil: "load" }).catch(() => {});
  await browser.disconnect(); clkS.kill(); thrS.kill();
  console.log("wrote", file);
}

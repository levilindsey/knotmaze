// K1650 s3 (from s2; + LoAF: the win frame's whole duration, render/style-layout start, forced layout): the win's frames (the confetti's first frame). One Chrome per run, headed, hardware GPU, real time.
//   node win.mjs <base> <query> <out.json>
// env: PROFILE=<dir> (kept; else a temp profile, removed), MODE=win|burst (win: the fewest-moves route, the last
// move solves; burst: __knotConfettiBurst() at rest, no banner), PROF=1 (CPU profile of main over the watch window,
// 100 us), TRACE=1 (Chrome trace of the watch window -> <out>.trace.json), LATE_S (0: a fixed wait after that), SETTLE_S (40: wait for asleep after the
// load), LOADCAP_S (240: wait for gf's first pass on rp=gf links), AFTER_S (3), PRE_S (1.5: watch window before the
// solving move's arrival is unknown, so the watch starts as the last move starts).
// In the page: every rAF callback's ms and timestamp, GPU time from the frame's first draw to the callback's end
// (k1643's recorder, gf's own timed pass excluded), and while watching: per frame the confetti's bursts/frames, the
// draws, and every compile/link/program-status/buffer/texture GL call with its own ms.
// Also the load: the first draw call's time and FCP (performance.now from navigation).
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname, basename } from "node:path";

const [, , base, query, outFile] = process.argv;
const E = process.env;
const MODE = E.MODE ?? "win";
const PROF = E.PROF === "1", TRACE = E.TRACE === "1";
const SETTLE_S = +(E.SETTLE_S ?? 40), LOADCAP_S = +(E.LOADCAP_S ?? 240), AFTER_S = +(E.AFTER_S ?? 3);
const vp = { width: 1600, height: 900 };
const profileDir = E.PROFILE ?? `${dirname(outFile)}/prof_tmp_${Date.now()}`;
mkdirSync(dirname(outFile), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(1) + "s";
const log = (...a) => console.log(T(), ...a);

const INIT = () => {
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  const K = (window.__w = { ft: [], fms: [], gseg: [], gsegT: [], lt: [], paint: {}, lost: 0, firstDraw: null, watch: false, wf: [], gl: [] });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.lt.push([+e.startTime.toFixed(1), +e.duration.toFixed(1)]); }).observe({ type: "longtask", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) K.paint[e.name] = +e.startTime.toFixed(1); }).observe({ type: "paint", buffered: true }); } catch {}
  K.loaf = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!K.watch) continue; const sc = e.scripts ?? []; K.loaf.push({ st: +e.startTime.toFixed(1), dur: +e.duration.toFixed(1), rs: +e.renderStart.toFixed(1), sl: +e.styleAndLayoutStart.toFixed(1), blk: +e.blockingDuration.toFixed(1), forced: +sc.reduce((a, x) => a + (x.forcedStyleAndLayoutDuration ?? 0), 0).toFixed(1), scr: sc.slice(0, 4).map((x) => [x.invokerType, x.invoker?.slice(0, 40), +x.duration.toFixed(1), +(x.forcedStyleAndLayoutDuration ?? 0).toFixed(1)]) }); } }).observe({ type: "long-animation-frame", buffered: false }); } catch (e) { K.loafErr = String(e); }
  addEventListener("webglcontextlost", () => { K.lost++; }, true);
  const raf = window.requestAnimationFrame.bind(window);
  let curT = -1;
  const G = { gl: null, ext: null, mine: null, appActive: false, pend: [], inRaf: false, draws: 0 };
  const endMine = () => { if (G.mine) { G.gl.__end.call(G.gl, G.ext.TIME_ELAPSED_EXT); G.pend.push([G.mine, curT]); G.mine = null; } };
  const pollGpu = () => {
    const gl = G.gl; if (!gl) return;
    while (G.pend.length) {
      const [q, t] = G.pend[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      G.pend.shift();
      if (!gl.getParameter(G.ext.GPU_DISJOINT_EXT)) { K.gseg.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); K.gsegT.push(t); }
      gl.deleteQuery(q);
    }
  };
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (t !== curT) {
      curT = t; K.ft.push(t); K.fms.push(0);
      if (K.watch) K.wf.push({ t, i: K.ft.length - 1, draws: 0, ms: 0, cb0: null, cb1: null });
    }
    pollGpu();
    const wf = K.watch ? K.wf[K.wf.length - 1] : null;
    if (wf && wf.cb0 == null) { const c = window.__knotConfetti?.(); wf.cb0 = c ? c.stats.bursts : null; wf.cf0 = c ? c.stats.frames : null; }
    const s = performance.now(); G.inRaf = true; const d0 = G.draws;
    try { cb(t); } finally {
      G.inRaf = false; const ms = performance.now() - s; K.fms[K.fms.length - 1] += ms; endMine();
      if (wf) { wf.ms += ms; wf.draws += G.draws - d0; const c = window.__knotConfetti?.(); wf.cb1 = c ? c.stats.bursts : null; wf.cf1 = c ? c.stats.frames : null; }
    }
  });
  const P = WebGL2RenderingContext.prototype;
  const w = (name, f) => { const o = P[name]; if (!o) return; P[name] = function (...a) { return f.call(this, o, a); }; };
  P.__end = P.endQuery; P.__beginRaw = P.beginQuery;
  const per = new WeakMap();
  const onDraw = function () {
    let n = (per.get(this) ?? 0) + 1; per.set(this, n);
    if (!G.gl || (G.gl !== this && n > (per.get(G.gl) ?? 0) + 50)) {
      if (G.gl !== this) { G.gl = this; G.ext = this.getExtension("EXT_disjoint_timer_query_webgl2"); G.mine = null; G.pend = []; }
    }
    if (this === G.gl) { G.draws++; if (K.firstDraw == null) K.firstDraw = +performance.now().toFixed(2); }
    if (this === G.gl && G.ext && G.inRaf && !G.mine && !G.appActive) { G.mine = this.createQuery(); P.__beginRaw.call(this, G.ext.TIME_ELAPSED_EXT, G.mine); }
  };
  w("beginQuery", function (o, a) { if (this === G.gl && G.ext && a[0] === G.ext.TIME_ELAPSED_EXT) { endMine(); G.appActive = true; } return o.apply(this, a); });
  w("endQuery", function (o, a) { const r = o.apply(this, a); if (this === G.gl && G.ext && a[0] === G.ext.TIME_ELAPSED_EXT) G.appActive = false; return r; });
  for (const n of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements", "clear", "blitFramebuffer"]) {
    w(n, function (o, a) { onDraw.call(this); return o.apply(this, a); });
  }
  // GL calls that can stall or allocate, logged with their own ms while watching (any context)
  const bytes = (a) => (a && typeof a === "object" && "byteLength" in a ? a.byteLength : typeof a === "number" ? a : 0);
  for (const n of ["compileShader", "linkProgram", "getProgramParameter", "getShaderParameter", "createProgram", "useProgram", "bufferData", "bufferSubData", "texImage2D", "texSubImage2D", "texStorage2D", "createVertexArray", "bindVertexArray", "vertexAttribPointer", "readPixels", "finish", "getError", "getUniformLocation", "getActiveUniform", "getAttribLocation", "getActiveAttrib"]) {
    w(n, function (o, a) {
      if (!K.watch) return o.apply(this, a);
      const s = performance.now(); const r = o.apply(this, a); const ms = performance.now() - s;
      const b = n === "bufferData" ? bytes(a[1]) : n === "bufferSubData" ? bytes(a[2]) : 0;
      K.gl.push([K.ft.length - 1, n, +ms.toFixed(3), b, this === G.gl ? 1 : 0, G.inRaf ? 1 : 0]);
      return r;
    });
  }
};
const INIT_SRC = `(${INIT.toString()})()`;

const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--enable-precise-memory-info"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000, args });
const out = { base, query, mode: MODE, startedAt: new Date().toISOString() };
const save = () => writeFileSync(outFile, JSON.stringify(out, null, 1));

function busyRuns(profile, minMs) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const { samples, timeDeltas } = profile;
  const idle = (id) => { const f = nodes.get(id).callFrame.functionName; return f === "(idle)" || f === "(program)" || f === "(garbage collector)" && false; };
  const runs = []; let cur = null; let t = profile.startTime / 1000;
  for (let k = 0; k < samples.length; k++) {
    const dt = (timeDeltas[k + 1] ?? 0) / 1000; t += (timeDeltas[k] ?? 0) / 1000;
    const id = samples[k]; const fn = nodes.get(id).callFrame.functionName;
    if (fn !== "(idle)" && fn !== "(program)") { if (!cur) cur = { start: t, ms: 0, ids: [] }; cur.ms += dt; cur.ids.push([id, dt]); }
    else if (cur) { if (cur.ms >= minMs) runs.push(cur); cur = null; }
  }
  if (cur && cur.ms >= minMs) runs.push(cur);
  return runs.map((r) => {
    const incl = new Map(), self = new Map();
    for (const [sid, dt] of r.ids) {
      const f = nodes.get(sid).callFrame; const sk = (f.functionName || "(anon)") + (f.url ? " " + basename(f.url.split("?")[0]) + ":" + (f.lineNumber + 1) : ""); self.set(sk, (self.get(sk) ?? 0) + dt);
      const seen = new Set(); let id = sid;
      while (id != null) { const g = nodes.get(id).callFrame; const k = (g.functionName || "(anon)") + (g.url ? " " + basename(g.url.split("?")[0]) + ":" + (g.lineNumber + 1) : ""); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) ?? 0) + dt); } id = parent.get(id); }
    }
    const top = (m, n) => [...m.entries()].filter(([k]) => !k.startsWith("(root)")).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(2)]);
    return { ms: +r.ms.toFixed(1), incl: top(incl, 25), self: top(self, 12) };
  });
}

try {
  const page = await browser.newPage();
  const client = await page.target().createCDPSession();
  page.on("pageerror", (e) => log("pageerror", String(e.message).slice(0, 160)));
  await page.evaluateOnNewDocument(INIT_SRC);
  const nav0 = Date.now();
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 600000 });
  const gfLink = query.includes("rp=gf");
  const t0 = Date.now();
  while (Date.now() - t0 < LOADCAP_S * 1000) {
    const r = await page.evaluate(() => ({ p: window.__knotPerf?.(1) ?? null, gf: globalThis.__knotGf?.stats?.passes ?? 0 }));
    if (r.p && r.p.state !== "loading" && (!gfLink || r.gf > 0)) break;
    await sleep(250);
  }
  out.load = await page.evaluate(() => ({ firstDraw: window.__w.firstDraw, paint: window.__w.paint, gfSwitchMs: globalThis.__knotGf?.stats?.switchedMs ?? null, stamp: document.title }));
  out.load.readyS = +((Date.now() - nav0) / 1000).toFixed(1);
  log("load", JSON.stringify(out.load));
  const t1 = Date.now();
  while (Date.now() - t1 < SETTLE_S * 1000) {
    const p = await page.evaluate(() => window.__knotPerf?.(1));
    if (p && p.asleep && p.state !== "loading") break;
    await sleep(500);
  }
  await sleep(1000);
  if (+(E.LATE_S ?? 0) > 0) { log("late wait", E.LATE_S, "s"); await sleep(+E.LATE_S * 1000); } // a late win: the idle warms long done
  out.asleep = await page.evaluate(() => window.__knotPerf?.(1)?.asleep ?? null);
  out.build = await page.evaluate(() => ({ script: document.querySelector("script[type=module]")?.getAttribute("src") ?? null,
    stamp: document.body.innerText.match(/P\d v\S+ \S+/)?.[0] ?? null, origin: location.origin }));
  const watch = async (fn) => {
    if (PROF) { await client.send("Profiler.enable"); await client.send("Profiler.setSamplingInterval", { interval: 100 }); await client.send("Profiler.start"); }
    if (TRACE) await page.tracing.start({ path: outFile.replace(/\.json$/, ".trace.json"), categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame", "toplevel", "gpu", "gpu.service", "disabled-by-default-gpu.service", "gpu.angle", "v8.execute", "viz", "cc", "blink"] });
    const w0 = await page.evaluate(() => { const K = window.__w; K.wf = []; K.gl = []; K.watch = true; return { fi: K.ft.length, gi: K.gseg.length, now: performance.now() }; });
    await fn();
    await sleep(AFTER_S * 1000);
    await page.evaluate(() => { window.__w.watch = false; });
    if (TRACE) await page.tracing.stop();
    if (PROF) { const { profile } = await client.send("Profiler.stop"); writeFileSync(outFile.replace(/\.json$/, ".main.cpuprofile"), JSON.stringify(profile)); out.busyRuns = busyRuns(profile, 12); }
    return w0;
  };
  let w0;
  if (MODE === "burst") {
    w0 = await watch(async () => { await sleep(800); await page.evaluate(() => window.__knotConfettiBurst()); });
  } else {
    out.moves = [];
    for (let m = 0; m < 40; m++) {
      const ch = await page.evaluate(() => window.__knotFabric()?.choiceMoves);
      if (!ch?.length) { out.error = "no choices"; break; }
      ch.sort((a, b) => a.moves - b.moves);
      const last = ch[0].moves === 0;
      const go = async () => {
        const ok = await page.evaluate((e) => window.__knotTurnMove(e), ch[0].edge);
        const t2 = Date.now(); await sleep(100);
        while (Date.now() - t2 < 8000) { const a = await page.evaluate(() => { const f = window.__knotFabric(); return f.solved || !f.animating; }); if (a) break; await sleep(50); }
        out.moves.push({ edge: ch[0].edge, ok, ms: Date.now() - t2 });
      };
      if (last) { await sleep(1000); w0 = await watch(go); break; }
      await go(); await sleep(150);
    }
    out.solved = await page.evaluate(() => window.__knotFabric()?.solved ?? null);
  }
  out.win = await page.evaluate((w0) => {
    const K = window.__w;
    const per = new Map(); for (let i = w0.gi; i < K.gseg.length; i++) per.set(K.gsegT[i], (per.get(K.gsegT[i]) ?? 0) + K.gseg[i]);
    const gfMs = globalThis.__knotGf?.gpuMs ?? [];
    // the burst's frame: bursts rose during it (a finish inside the frame loop), or since the last frame (an
    // on-demand burst from page.evaluate lands between frames)
    const bi = K.wf.findIndex((f, k) => f.cb1 != null && f.cb0 != null && f.cb1 > (k ? K.wf[k - 1].cb1 ?? f.cb0 : f.cb0));
    const frames = K.wf.map((f, k) => ({ k, t: +f.t.toFixed(1), iv: k ? +(f.t - K.wf[k - 1].t).toFixed(1) : null, ms: +f.ms.toFixed(2), gpu: per.has(f.t) ? +per.get(f.t).toFixed(2) : null, draws: f.draws, b: f.cb1, cf: f.cf1,
      gl: K.gl.filter((g) => g[0] === f.i).reduce((o, g) => { const key = g[1] + (g[4] ? "" : "*"); const e = (o[key] ??= [0, 0, 0]); e[0]++; e[1] += g[2]; e[2] += g[3]; return o; }, {}) }));
    for (const f of frames) for (const k in f.gl) f.gl[k] = [f.gl[k][0], +f.gl[k][1].toFixed(2), f.gl[k][2]];
    const after = bi >= 0 ? frames.slice(bi, bi + 60) : [];
    const before = bi >= 0 ? frames.slice(Math.max(1, bi - 30), bi) : frames.slice(1);
    const st = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? { n: v.length, p50: v[Math.floor(v.length / 2)], max: v[v.length - 1] } : null; };
    return {
      burstFrame: bi, frames: bi >= 0 ? frames.slice(Math.max(0, bi - 4), bi + 12) : frames.slice(0, 20),
      before: { iv: st(before.map((f) => f.iv)), ms: st(before.map((f) => f.ms)), gpu: st(before.map((f) => f.gpu)) },
      after: { iv: st(after.map((f) => f.iv)), ms: st(after.map((f) => f.ms)), gpu: st(after.map((f) => f.gpu)) },
      first3: after.slice(0, 3).map((f) => ({ iv: f.iv, ms: f.ms, gpu: f.gpu })),
      loaf: K.loaf, loafErr: K.loafErr ?? null, winLoaf: bi >= 0 ? (K.loaf.find((e) => e.st <= K.wf[bi].t + 1 && e.st + e.dur >= K.wf[bi].t) ?? null) : null,
      winIv: bi >= 0 && frames[bi + 1] ? frames[bi + 1].iv : null,
      longTasks: K.lt.filter((x) => x[0] >= w0.now), lost: K.lost, confetti: (() => { const c = window.__knotConfetti?.(); return c ? { stats: c.stats, plan: c.plan } : null; })(),
    };
  }, w0);
  log("win", JSON.stringify({ winLoaf: out.win.winLoaf, winIv: out.win.winIv, bf: out.win.burstFrame, before: out.win.before, after: out.win.after, first3: out.win.first3, lt: out.win.longTasks }));
  out.endedAt = new Date().toISOString(); save();
} catch (e) { out.error = String(e?.stack ?? e).slice(0, 800); save(); console.error("FAILED", out.error); process.exitCode = 2; }
await browser.close().catch(() => {});
if (!E.PROFILE) rmSync(profileDir, { recursive: true, force: true });

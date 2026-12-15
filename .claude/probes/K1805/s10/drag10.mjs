// K1805 s10 (drag10.mjs): frame cost at idle, at rest, in the standard drag and after a pluck with a ripple, WebGL
// against WebGPU (gfb=wgpu), one or more builds, interleaved in one browser. s2's wgframes.mjs, extended:
//   per load of each LINKS entry (A_4, daily; the daily's localStorage cleared and its intro waited out), gf's first
//   pass, 6 s to settle, then
//   IDLE   4 s in the default loop mode: the app's ticks, gf passes / composites, WebGPU draws / composites a second
//          (does WebGPU idle as WebGL does?)
//   REST   4 s in continuous loop mode (__knotLoop): rAF intervals, the app's ticker ms (__knotPerf), passes a second
//   DRAG   s2's standard drag: a real mouse press on the thread sample nearest the centre, 150 moves 40 ms apart
//          (K1777's arcs), rAF intervals while held; then release
//   PLUCK  2 s after the release, __knotPluck(0, 8, {ripple: 1}) (a tap's ripple, the default look), 3 s of frames
// Each phase: rAF median / p95 / fps, the ticker's ms p50 / p95 (main-thread cost per app frame), gf passes and
// composites a second, WebGPU draws / composites / backdrop passes / ripple composites a second, WebGL's gf pass GPU ms
// (gf's own TIME_ELAPSED ring), and with GPUT=1 every WebGPU render pass's GPU ms (timestamp-query injected by this
// probe, by colour target: rgba32uint WxH = a gf pass, canvas = the composite, else the format and size).
// PROF=1 records a CPU profile of the drag and keeps its top self-time functions. UNCAP=1 launches Chrome with vsync
// and the frame-rate limit off (rAF then runs at the frame's own cost). API=1 times the main thread's GPU API calls
// (WebGPU writeTexture / writeBuffer / submit / createBindGroup / createView / beginRenderPass / getCurrentTexture,
// WebGL texImage2D / texSubImage2D, getBoundingClientRect): calls, ms and bytes a second, and writeTexture uploads
// identical to that texture's previous one (an attribution run: the wrappers cost time themselves).
//   node drag10.mjs <profileDir> <out.json> <tag>=<base> [...]     env LINKS (A_4,daily) ROUNDS (5) KINDS (gl,wg)
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const [, , prof, out, ...builds] = process.argv;
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", D_1: "1&tlk=border", daily: "daily=1" };
const LINKS = (process.env.LINKS ?? "A_4,daily").split(",").filter(Boolean);
const ROUNDS = +(process.env.ROUNDS ?? 5);
const KINDS = (process.env.KINDS ?? "gl,wg").split(",");
const GPUT = process.env.GPUT === "1", PROF = process.env.PROF === "1", UNCAP = process.env.UNCAP === "1", API = process.env.API === "1";
function apiHook(on) {
  if (!on) return;
  const T = (globalThis.__api = {});
  const wrap = (proto, name, key, bytes) => {
    if (!proto || typeof proto[name] !== "function") return;
    const f = proto[name];
    proto[name] = function (...a) {
      const t0 = performance.now(); const r = f.apply(this, a); const ms = performance.now() - t0;
      const e = (T[key] ??= { n: 0, ms: 0, bytes: 0, same: 0 }); e.n++; e.ms += ms; if (bytes) e.bytes += bytes(a, this, e);
      return r;
    };
  };
  const last = new WeakMap();
  const sameAs = (tex, data) => {
    const prev = last.get(tex); let eq = !!prev && prev.length === data.length;
    if (eq) for (let i = 0; i < data.length; i += 7) if (prev[i] !== data[i]) { eq = false; break; }
    last.set(tex, data.slice()); return eq;
  };
  if (globalThis.GPUQueue) {
    wrap(GPUQueue.prototype, "writeTexture", "wg.writeTexture", (a, _q, e) => {
      const d = a[1]; const L = a[2]; const s = a[3]; const h = Array.isArray(s) ? s[1] : s.height;
      const n = (L.bytesPerRow ?? 0) * (h ?? 1); const u8 = new Uint8Array(d instanceof ArrayBuffer ? d : d.buffer, (L.offset ?? 0) + (d.byteOffset ?? 0), n);
      const same = sameAs(a[0].texture, new Float32Array(u8.buffer, u8.byteOffset, n >> 2)); if (same) e.same++;
      const t = a[0].texture; const k2 = `wg.writeTexture ${t.format} ${t.width}x${t.height}`;
      const e2 = (T[k2] ??= { n: 0, ms: 0, bytes: 0, same: 0 }); e2.n++; e2.bytes += n; if (same) e2.same++;
      return n;
    });
    wrap(GPUQueue.prototype, "writeBuffer", "wg.writeBuffer", (a) => a[4] ?? (a[2]?.byteLength ?? 0));
    wrap(GPUQueue.prototype, "submit", "wg.submit");
    wrap(GPUDevice.prototype, "createBindGroup", "wg.createBindGroup");
    wrap(GPUDevice.prototype, "createCommandEncoder", "wg.createCommandEncoder");
    wrap(GPUTexture.prototype, "createView", "wg.createView");
    wrap(GPUCommandEncoder.prototype, "beginRenderPass", "wg.beginRenderPass");
    wrap(GPUCanvasContext.prototype, "getCurrentTexture", "wg.getCurrentTexture");
    wrap(GPUQueue.prototype, "copyExternalImageToTexture", "wg.copyExternalImageToTexture");
  }
  const glb = (a) => { const v = a[a.length - 1]; return v && v.byteLength ? v.byteLength : 0; };
  wrap(WebGL2RenderingContext.prototype, "texSubImage2D", "gl.texSubImage2D", glb);
  wrap(WebGL2RenderingContext.prototype, "texImage2D", "gl.texImage2D", glb);
  wrap(Element.prototype, "getBoundingClientRect", "getBoundingClientRect");
}
const XQ = process.env.XQ ?? "";
const vp = { width: 1600, height: 900 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(UNCAP ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])],
});
const stat = (xs) => {
  if (!xs.length) return { n: 0 };
  const s = [...xs].sort((a, c) => a - c); const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const mean = xs.reduce((a, c) => a + c, 0) / xs.length;
  return { n: xs.length, med: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +s[s.length - 1].toFixed(1), mean: +mean.toFixed(2), fps: +(1000 / mean).toFixed(1) };
};
function gpuHook(on) {
  // the probe's WebGPU timestamp-query (GPUT=1): never part of the app
  if (!on || !globalThis.navigator?.gpu) return;
  const TI = new WeakMap(), VI = new WeakMap(), EN = new WeakMap(), CB = new WeakMap();
  const S = (globalThis.__gput = { rows: [], pending: 0, on: true, err: null, feat: null });
  const oRD = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = function (d = {}) {
    const f = [...(d.requiredFeatures ?? [])]; S.feat = this.features.has("timestamp-query");
    if (S.feat && !f.includes("timestamp-query")) f.push("timestamp-query");
    return oRD.call(this, { ...d, requiredFeatures: f });
  };
  const oCT = GPUDevice.prototype.createTexture;
  GPUDevice.prototype.createTexture = function (d) {
    const t = oCT.call(this, d); const s = d.size; const w = Array.isArray(s) ? s[0] : s.width; const h = Array.isArray(s) ? (s[1] ?? 1) : (s.height ?? 1);
    TI.set(t, `${d.format}:${w}x${h}`); return t;
  };
  const oGCT = GPUCanvasContext.prototype.getCurrentTexture;
  GPUCanvasContext.prototype.getCurrentTexture = function () { const t = oGCT.call(this); TI.set(t, "canvas"); return t; };
  const oCV = GPUTexture.prototype.createView;
  GPUTexture.prototype.createView = function (d) { const v = oCV.call(this, d); VI.set(v, TI.get(this) ?? "?"); return v; };
  const oCE = GPUDevice.prototype.createCommandEncoder;
  GPUDevice.prototype.createCommandEncoder = function (d) { const e = oCE.call(this, d); EN.set(e, { dev: this, passes: [], qs: null }); return e; };
  const oBRP = GPUCommandEncoder.prototype.beginRenderPass;
  GPUCommandEncoder.prototype.beginRenderPass = function (d) {
    const E = EN.get(this);
    if (!E || !S.on || !E.dev.features.has("timestamp-query") || E.passes.length >= 32) return oBRP.call(this, d);
    if (!E.qs) E.qs = E.dev.createQuerySet({ type: "timestamp", count: 64 });
    const i = E.passes.length; const ca = d.colorAttachments?.[0];
    E.passes.push((ca ? (VI.get(ca.view) ?? "?") : "none") + "#" + i);
    return oBRP.call(this, { ...d, timestampWrites: { querySet: E.qs, beginningOfPassWriteIndex: 2 * i, endOfPassWriteIndex: 2 * i + 1 } });
  };
  const oFin = GPUCommandEncoder.prototype.finish;
  GPUCommandEncoder.prototype.finish = function (d) {
    const E = EN.get(this);
    if (!E || !E.qs || !E.passes.length) return oFin.call(this, d);
    const n = E.passes.length * 2;
    const rb = E.dev.createBuffer({ size: n * 8, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
    const mb = E.dev.createBuffer({ size: n * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    this.resolveQuerySet(E.qs, 0, n, rb, 0); this.copyBufferToBuffer(rb, 0, mb, 0, n * 8);
    const cb = oFin.call(this, d); CB.set(cb, { mb, rb, qs: E.qs, passes: E.passes }); return cb;
  };
  const oSub = GPUQueue.prototype.submit;
  GPUQueue.prototype.submit = function (cbs) {
    const r = oSub.call(this, cbs); const t = performance.now();
    for (const cb of cbs) {
      const X = CB.get(cb); if (!X) continue; S.pending++;
      X.mb.mapAsync(GPUMapMode.READ).then(() => {
        const a = new BigUint64Array(X.mb.getMappedRange());
        for (let k = 0; k < X.passes.length; k++) { const ns = a[2 * k + 1] > a[2 * k] ? Number(a[2 * k + 1] - a[2 * k]) : 0; if (S.rows.length < 200000) S.rows.push([t, X.passes[k], ns / 1e6]); }
        X.mb.unmap(); X.mb.destroy(); X.rb.destroy(); X.qs.destroy(); S.pending--;
      }).catch((e) => { S.err = String(e).slice(0, 200); S.pending--; });
    }
    return r;
  };
}
async function one(tag, base, link, kind, counted) {
  const p = await b.newPage();
  const res = { tag, link, kind, counted, errors: [] };
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  p.on("console", (m) => { if (m.type() === "error" || /K1805/.test(m.text())) res.errors.push((m.type() + ": " + m.text()).slice(0, 300)); });
  await p.setViewport({ ...vp, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((clear) => {
    try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    globalThis.__lost = 0; addEventListener("webglcontextlost", () => { globalThis.__lost++; }, true);
    const fr = (globalThis.__fr = []); const raf = (t) => { if (fr.length < 60000) fr.push(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  }, link === "daily");
  await p.evaluateOnNewDocument(gpuHook, GPUT && kind === "wg");
  await p.evaluateOnNewDocument(apiHook, API);
  const url = `${base}/?${LINKQ[link] ?? link}&snd=none${kind === "wg" ? "&gfb=wgpu" : ""}${XQ}`;
  await p.goto(url, { waitUntil: "load", timeout: 300000 });
  await p.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 200 });
  await p.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 }).catch(() => res.errors.push("reveal wait timed out"));
  await sleep(6000);
  const snap = () => p.evaluate(() => {
    const G = globalThis.__knotGf; const W = globalThis.__knotGfWg ?? {}; const P = window.__knotPerf?.(1) ?? {};
    return { t: performance.now(), passes: G?.stats?.passes ?? 0, comps: G?.stats?.composites ?? 0, ticks: P.totalFrames ?? 0, costMs: P.totalCostMs ?? 0,
      wgDraws: W.draws ?? 0, wgComps: W.comps ?? 0, bgPasses: W.bgPasses ?? 0, bgComps: W.bgComps ?? 0, rippleComps: W.rippleComps ?? 0, underDraws: W.underDraws ?? 0,
      gpuN: G?.gpuMs?.length ?? 0, sim: window.__knotPhys?.()?.simTime ?? null, backend: globalThis.__knotGfBackend ?? null, fb: G?.stats?.fallback ?? null,
      lost: globalThis.__lost, gput: globalThis.__gput ? globalThis.__gput.rows.length : null,
      api: globalThis.__api ? JSON.parse(JSON.stringify(globalThis.__api)) : null };
  });
  const gaps = (a, z) => p.evaluate((a, z) => { const fr = globalThis.__fr; const g = []; for (let i = 1; i < fr.length; i++) if (fr[i - 1] >= a && fr[i] <= z) g.push(fr[i] - fr[i - 1]); return g; }, a, z);
  const window_ = async (s0, s1) => {
    const sec = (s1.t - s0.t) / 1000; const nt = s1.ticks - s0.ticks;
    const tc = nt > 0 ? await p.evaluate((n) => { const P = window.__knotPerf(n); return { p50: P.p50, p95: P.p95, mean: P.mean }; }, Math.min(nt, 1000)) : null;
    const gl = await p.evaluate((k0, k1) => { const r = globalThis.__knotGf?.gpuMs; if (!r || !r.length) return null; const xs = []; const len = r.length;
      for (let i = Math.max(0, k0); i < k1; i++) { const v = typeof r.at === "function" ? r.at(i) : r[i]; if (typeof v === "number") xs.push(v); } return xs; }, s0.gpuN, s1.gpuN).catch(() => null);
    const wgt = s0.gput != null ? await p.evaluate((a, z) => { const S = globalThis.__gput; const by = {}; const fr = new Map();
      for (const [t, k, ms] of S.rows) if (t >= a && t <= z) { (by[k] ??= []).push(ms); fr.set(t, (fr.get(t) ?? 0) + ms); }
      by["(per submit)"] = [...fr.values()];
      return { by, err: S.err, feat: S.feat }; }, s0.t, s1.t) : null;
    const o = { secs: +sec.toFixed(2), raf: stat(await gaps(s0.t, s1.t)), ticksPerS: +(nt / sec).toFixed(1), tick: tc && { p50: +tc.p50.toFixed(2), p95: +tc.p95.toFixed(2), mean: +tc.mean.toFixed(2) },
      passesPerS: +((s1.passes - s0.passes) / sec).toFixed(1), compsPerS: +((s1.comps - s0.comps) / sec).toFixed(1),
      wgDrawsPerS: +((s1.wgDraws - s0.wgDraws) / sec).toFixed(1), wgCompsPerS: +((s1.wgComps - s0.wgComps) / sec).toFixed(1),
      bgPassesPerS: +((s1.bgPasses - s0.bgPasses) / sec).toFixed(1), rippleCompsPerS: +((s1.rippleComps - s0.rippleComps) / sec).toFixed(1),
      underPerS: +((s1.underDraws - s0.underDraws) / sec).toFixed(1),
      simWall: s1.sim != null && s0.sim != null ? +((s1.sim - s0.sim) / sec).toFixed(3) : null };
    if (gl && gl.length) o.glGpu = stat(gl);
    if (s1.api) {
      o.api = {}; const fr = (s1.ticks - s0.ticks) || 1;
      for (const [k, e1] of Object.entries(s1.api)) {
        const e0 = s0.api?.[k] ?? { n: 0, ms: 0, bytes: 0, same: 0 }; const n = e1.n - e0.n; if (!n) continue;
        o.api[k] = { perS: +(n / sec).toFixed(1), msPerS: +((e1.ms - e0.ms) / sec).toFixed(2), msPerFrame: +((e1.ms - e0.ms) / fr).toFixed(3),
          kbPerFrame: +((e1.bytes - e0.bytes) / fr / 1024).toFixed(1), same: e1.same - e0.same };
      }
    }
    if (wgt) { o.wgGpu = {}; for (const [k, xs] of Object.entries(wgt.by)) { const s = stat(xs); o.wgGpu[k] = { n: s.n, med: s.med, p95: s.p95, perS: +(xs.length / sec).toFixed(1), msPerS: +(xs.reduce((a, c) => a + c, 0) / sec).toFixed(1) }; } o.wgGpuFeat = wgt.feat; if (wgt.err) o.wgGpuErr = wgt.err; }
    return o;
  };
  // IDLE: the default loop mode
  const i0 = await snap(); await sleep(4000); const i1 = await snap();
  res.idle = await window_(i0, i1);
  await p.evaluate(() => window.__knotLoop?.({ continuous: true }));
  await sleep(500);
  const r0 = await snap(); await sleep(4000); const r1 = await snap();
  res.rest = await window_(r0, r1);
  const pt = await p.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    return best;
  }, vp.width / 2, vp.height / 2);
  const cdp = PROF ? await p.createCDPSession() : null;
  await p.mouse.move(pt.x, pt.y); await p.mouse.down();
  await sleep(300);
  if (cdp) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 }); await cdp.send("Profiler.start"); }
  const d0 = await snap();
  for (let k = 1; k <= 150; k++) {
    const u = (k % 100) / 100; const dir = Math.floor(k / 100) % 2 ? -1 : 1;
    await p.mouse.move(pt.x + dir * 120 * Math.sin(u * Math.PI), pt.y + 70 * Math.sin(u * Math.PI * 2));
    await sleep(40);
  }
  const d1 = await snap();
  if (cdp) {
    const { profile } = await cdp.send("Profiler.stop");
    const self = new Map(); const dt = profile.timeDeltas; const idx = new Map(profile.nodes.map((n, i) => [n.id, n]));
    const cnt = new Map(); for (const s of profile.samples) cnt.set(s, (cnt.get(s) ?? 0) + 1);
    const per = (profile.endTime - profile.startTime) / 1000 / Math.max(1, profile.samples.length);
    let total = 0;
    for (const [id, c] of cnt) { const n = idx.get(id); const f = n.callFrame; const k = `${f.functionName || "(anon)"} ${f.url.split("/").pop()}:${f.lineNumber}`; self.set(k, (self.get(k) ?? 0) + c * per); total += c * per; }
    res.prof = { ms: +total.toFixed(0), wallMs: +((profile.endTime - profile.startTime) / 1000).toFixed(0), top: [...self].sort((a, c) => c[1] - a[1]).slice(0, 40).map(([k, v]) => [k, +v.toFixed(1)]) };
  }
  await p.mouse.up();
  res.drag = await window_(d0, d1);
  await sleep(2000);
  const pk = await p.evaluate(() => { try { return !!window.__knotPluck(0, 8, { ripple: 1 }); } catch (e) { return String(e).slice(0, 120); } });
  const k0 = await snap(); await sleep(3000); const k1 = await snap();
  res.pluck = { ok: pk, ...(await window_(k0, k1)) };
  res.backend = d1.backend; res.fb = d1.fb; res.lost = d1.lost;
  await p.close();
  const f = (o) => `${o.raf.med}/${o.raf.p95}/${o.raf.fps} tick ${o.tick?.p50}/${o.tick?.p95} pass/s ${o.passesPerS}${o.glGpu ? " glGpu " + o.glGpu.med : ""}${o.wgGpu ? " wgGpu " + Object.entries(o.wgGpu).map(([k, v]) => `${k}=${v.med}x${v.perS}`).join(",") : ""}`;
  console.log(`${tag} ${link} ${kind}${counted ? "" : " (warm-up)"} ${res.backend} | idle ticks/s ${res.idle.ticksPerS} pass/s ${res.idle.passesPerS} wgComp/s ${res.idle.wgCompsPerS} | rest ${f(res.rest)} | drag ${f(res.drag)} sim/wall ${res.drag.simWall} | pluck(${pk}) ${f(res.pluck)} rip/s ${res.pluck.rippleCompsPerS} | lost ${res.lost}${res.fb ? " fb " + res.fb : ""}${res.errors.length ? " err " + res.errors[0].slice(0, 120) : ""}`);
  return res;
}
const all = [];
try {
  if (process.env.WARM !== "0") for (const { tag, base } of B) for (const link of LINKS) for (const k of KINDS) all.push(await one(tag, base, link, k, false));
  for (let r = 0; r < ROUNDS; r++) for (const { tag, base } of r % 2 ? [...B].reverse() : B) for (const link of LINKS)
    for (const k of r % 2 ? [...KINDS].reverse() : KINDS) all.push(await one(tag, base, link, k, true));
} finally { await b.close(); writeFileSync(out, JSON.stringify(all, null, 1)); }

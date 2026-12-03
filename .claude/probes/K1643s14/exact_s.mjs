// K1643 s14: K1650's exact.mjs plus, after the steady capture, an FNV-1a hash of the main thread's spline samples
// (meta.samples: every chain's positions and tangents as Float32 bits, totalLength and controlArcLengths as Float64).
// K1650 s1: is gf's first drawn frame the same on two builds? Holds gf's programs from completing (an outside
// hook on getProgramParameter(COMPLETION_STATUS_KHR) for programs with gf's vertex shader, so the pass AND the
// composite wait), lets the load run (D: its intro to the end), freezes one K868 state (hash-matched across
// builds), waits for a still view, then releases the hold and reads the canvas back (readPixels, inside the rAF
// task, after the app's frame) at the 1st, 2nd and 3rd gf composite, and once more ~2 s later (steady).
//   node .claude/probes/K1650/exact.mjs <base> <outDir> <profileDir> <query> <name>
//     env SIMT=40 HASH=<target> TRIES=6 INTRO=1 (wait for the reveal and its FX to end before the freeze)
//         PHW=0 (default: in-thread physics, the K868 form) DSF=1
//   writes <outDir>/<name>_c1.rgba, _c2, _c3, _steady (raw RGBA, bottom-up rows) and <name>.json
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../view_still.mjs";
import { alignFreezeParity } from "../freeze_parity.mjs";
const [, , base, outDir, profileDir, query, name] = process.argv;
const SIMT = +(process.env.SIMT ?? 40), TRIES = +(process.env.TRIES ?? 6), DSF = +(process.env.DSF ?? 1);
const INTRO = process.env.INTRO === "1";
let HASH = process.env.HASH ?? "";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const hooks = () => {
  window.__knotLoopMode = "continuous";
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  window.__k50hold = true;
  window.__k50held = 0;
  window.__k50gls = [];
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const c = gc.apply(this, a);
    if (c && typeof WebGL2RenderingContext !== "undefined" && c instanceof WebGL2RenderingContext && !window.__k50gls.some((e) => e.gl === c)) window.__k50gls.push({ canvas: this, gl: c });
    return c;
  };
  const isGf = new WeakMap();
  const gpp = WebGL2RenderingContext.prototype.getProgramParameter;
  WebGL2RenderingContext.prototype.getProgramParameter = function (p, pn) {
    if (pn === 0x91b1 && window.__k50hold) {
      let f = isGf.get(p);
      if (f === undefined) {
        f = (this.getAttachedShaders(p) ?? []).some((s) => (this.getShaderSource(s) ?? "").includes("id == 1 ? 3.0 : -1.0"));
        isGf.set(p, f);
      }
      if (f) { window.__k50held++; return false; }
    }
    return gpp.call(this, p, pn);
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    cb(t);
    const cap = window.__k50cap;
    const g = globalThis.__knotGf;
    if (!cap || !g) return;
    const n = g.stats.composites;
    let key = null;
    if (n >= 1 && n <= 3 && !cap.got["c" + n]) key = "c" + n;
    else if (cap.steady && n > cap.steadyAt && !cap.got.steady) key = "steady";
    if (!key) return;
    const e = window.__k50gls.filter((x) => x.canvas.isConnected).sort((a, b) => b.canvas.width * b.canvas.height - a.canvas.width * a.canvas.height)[0];
    if (!e) return;
    const gl = e.gl;
    const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    const pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    const al = gl.getParameter(gl.PACK_ALIGNMENT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
    gl.pixelStorei(gl.PACK_ALIGNMENT, al);
    cap.got[key] = { w, h, px, n, t: performance.now(), switchedMs: g.stats.switchedMs, rebuilds: g.stats.rebuilds };
  });
};
async function attempt() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
  await page.evaluateOnNewDocument(hooks);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const q = `${query}${process.env.PHW === "1" ? "" : "&phw=0"}&prp=off`;
  await page.goto(`${base}/?${q}`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.compileIssued ?? 0) >= 1, { timeout: 300000, polling: 300 });
  // K1682: and the reveal-front pool drained (appearFxAlive 0): a burn-smoke mote still fading at the pin stays frozen in the capture.
  if (INTRO) await page.waitForFunction(() => { const r = window.__knotRenderer(); return !r.fxLive && !r.revealOn && (typeof r.appearFxAlive !== "function" || r.appearFxAlive() === 0); }, { timeout: 300000, polling: 300 });
  await sleep(500);
  await alignFreezeParity(page, SIMT);
  const h = await page.evaluate(async (t, FT) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
    // K1544: the flow clock runs on in tickPaint with real dt, so two loads freeze at load-dependent flow phases
    // (every ribbon edge differs on a flow-on link such as D). Pin it (tickPaint at dt 0, background, explore)
    // and set one phase. FLOWT=-1 leaves it.
    if (window.__knotPinClocks) window.__knotPinClocks(100);
    if (FT >= 0) r.flowTime = FT;
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump();
    const hh = d?.hashes ?? d; return String(hh?.all ?? JSON.stringify(hh).slice(0, 80));
  }, SIMT, +(process.env.FLOWT ?? 37));
  return { page, h };
}
let page = null, h = "";
for (let k = 0; k < TRIES; k++) {
  const a = await attempt();
  if (HASH && a.h !== HASH) { console.log(T(), `${name}: hash ${a.h} != ${HASH}, reload`); await a.page.close(); continue; }
  page = a.page; h = a.h; break;
}
if (!page) { console.log(T(), `${name}: no load reached ${HASH}`); await browser.close(); process.exit(2); }
await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }" });
await page.mouse.move(2, 2);
// The fit camera stops (K6-2's CAMERA gate) anywhere within CONVERGED_PX (0.01 px) of the target, at a point
// that depends on the frames before it, so two builds whose intros ran at different frame rates rest a few
// thousandths of a pixel apart (and the paint's grain turns that into 200k px). Input frames run updateCamera
// (frame_loop.ts), whose computeFitTarget (every 3rd call) reads the frozen positions and whose snap lands
// fitCur exactly on that target: 9 of them put both builds on the same view. REFIT=0 skips it.
const viewBefore = await page.evaluate(() => window.__knotView?.() ?? null);
if (process.env.REFIT !== "0") for (let k = 0; k < 9; k++) {
  await page.mouse.move(k % 2 ? 3 : 2, 2);
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))));
}
await page.mouse.move(2, 2);
const still = await waitViewStill(page);
const viewAfter = await page.evaluate(() => window.__knotView?.() ?? null);
await sleep(1500);
const pre = await page.evaluate(() => { const s = globalThis.__knotGf.stats; return { switchedMs: s.switchedMs, composites: s.composites, rebuilds: s.rebuilds, threadBuilds: s.threadBuilds, waitFrames: s.waitFrames ?? null, issued: s.compileIssued, ready: s.compileReady, held: window.__k50held, flowT: window.__knotRenderer().flowTime }; });
console.log(T(), `${name}: hash ${h} still ${!!still} pre ${JSON.stringify(pre)}`);
if (pre.switchedMs > 0) console.log(T(), `${name}: WARNING switched before the release (the hold did not hold)`);
await page.evaluate(() => { window.__k50cap = { got: {} }; window.__k50hold = false; });
await page.waitForFunction(() => !!window.__k50cap.got.c3, { timeout: 600000, polling: 100 });
await sleep(2000);
await page.evaluate(() => { const c = window.__k50cap; c.steadyAt = globalThis.__knotGf.stats.composites; c.steady = true; });
await page.waitForFunction(() => !!window.__k50cap.got.steady, { timeout: 60000, polling: 100 });
const view = await page.evaluate(() => { const w = window.__knotRenderer().root.worldTransform; return [w.a, w.b, w.c, w.d, w.tx, w.ty].map((x) => x.toPrecision(17)).join(","); });
const meta = { name, hash: h, view, still: still ? still.v ?? still : null, viewBefore, viewAfter, pre, caps: {} };
for (const key of ["c1", "c2", "c3", "steady"]) {
  const b64 = await page.evaluate((k) => { const g = window.__k50cap.got[k]; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); }, key);
  const info = await page.evaluate((k) => { const g = window.__k50cap.got[k]; return { w: g.w, h: g.h, n: g.n, t: g.t, switchedMs: g.switchedMs, rebuilds: g.rebuilds }; }, key);
  writeFileSync(join(outDir, `${name}_${key}.rgba`), Buffer.from(b64, "base64"));
  meta.caps[key] = info;
}
meta.post = await page.evaluate(() => { const s = globalThis.__knotGf.stats; return { switchedMs: s.switchedMs, composites: s.composites, rebuilds: s.rebuilds, threadBuilds: s.threadBuilds, waitFrames: s.waitFrames ?? null, fallback: s.fallback }; });
meta.samples = await page.evaluate(() => { const R = window.__knotRenderer(); const fnv = (h, u8) => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } return h; }; const f64 = new Float64Array(1), b64 = new Uint8Array(f64.buffer); let all = 2166136261; for (const s of R.chainSamples) { if (!s) { all = fnv(all, new Uint8Array([0])); continue; } all = fnv(all, new Uint8Array(s.positions.buffer, s.positions.byteOffset, s.positions.byteLength)); all = fnv(all, new Uint8Array(s.tangents.buffer, s.tangents.byteOffset, s.tangents.byteLength)); f64[0] = s.totalLength; all = fnv(all, b64); for (const v of s.controlArcLengths) { f64[0] = v; all = fnv(all, b64); } } return all.toString(16).padStart(8, "0"); });
writeFileSync(join(outDir, `${name}.json`), JSON.stringify(meta, null, 1));
console.log(T(), `${name}: samples ${meta.samples} done ${JSON.stringify(meta.caps)} post ${JSON.stringify(meta.post)}`);
await browser.close();

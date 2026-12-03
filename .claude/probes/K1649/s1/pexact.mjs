// K1649 s1: the pulses at fixed clocks, master vs branch. Loads a link (in-thread physics), freezes one state
// (hash-matched across builds, as K1650's exact.mjs), pins every clock (paintClock 100, pulseBorn 0, the flow
// at 37), refits the view, then for each pulse clock in CLOCKS: lets 2 frames pass at the old clock (a branch
// draws whole after the last regionCheck reset its signature), sets r.paintClock, lets FR frames pass (the
// branch's region passes), reads the canvas back in the rAF after the app's frame, and on the branch also runs
// __knotGf.regionCheck() (the kept target against a whole draw of the same state).
//   node pexact.mjs <base> <outDir> <profileDir> <query> <name>
//     env SIMT=60 INTRO=1 HASH=<target> TRIES=6 CLOCKS=100,100.37,101.3,103.71 FR=4
//   writes <outDir>/<name>_<i>.rgba.gz (raw RGBA, bottom-up rows) and <name>.json
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { waitViewStill } from "../../view_still.mjs";
import { alignFreezeParity } from "../../freeze_parity.mjs";
const [, , base, outDir, profileDir, query, name] = process.argv;
const SIMT = +(process.env.SIMT ?? 60), TRIES = +(process.env.TRIES ?? 6), FR = +(process.env.FR ?? 4);
const INTRO = process.env.INTRO === "1";
const CLOCKS = (process.env.CLOCKS ?? "100,100.37,101.3,103.71").split(",").map(Number);
const HASH = process.env.HASH ?? "";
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
  window.__k49gls = [];
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const c = gc.apply(this, a);
    if (c && typeof WebGL2RenderingContext !== "undefined" && c instanceof WebGL2RenderingContext && !window.__k49gls.some((e) => e.gl === c)) window.__k49gls.push({ canvas: this, gl: c });
    return c;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    cb(t);
    const cap = window.__k49cap;
    if (!cap || cap.px || cap.wait-- > 0) return;
    const e = window.__k49gls.filter((x) => x.canvas.isConnected).sort((a, b) => b.canvas.width * b.canvas.height - a.canvas.width * a.canvas.height)[0];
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
    const s = globalThis.__knotGf?.stats;
    cap.px = px; cap.w = w; cap.h = h;
    cap.st = s ? { passes: s.passes, regionPasses: s.regionPasses ?? null, regionMisses: s.regionMisses ?? null, rebuilds: s.rebuilds } : null;
  });
};
async function attempt() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
  await page.evaluateOnNewDocument(hooks);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${base}/?${query}&phw=0&prp=off`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  if (INTRO) await page.waitForFunction(() => { const r = window.__knotRenderer(); return !r.fxLive && !r.revealOn && (typeof r.appearFxAlive !== "function" || r.appearFxAlive() === 0); }, { timeout: 300000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? 0) > 0, { timeout: 300000, polling: 300 });
  await sleep(500);
  await alignFreezeParity(page, SIMT);
  const h = await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
    if (window.__knotPinClocks) window.__knotPinClocks(100);
    r.flowTime = 37;
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump();
    const hh = d?.hashes ?? d; return String(hh?.all ?? JSON.stringify(hh).slice(0, 80));
  }, SIMT);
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
for (let k = 0; k < 9; k++) {
  await page.mouse.move(k % 2 ? 3 : 2, 2);
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))));
}
await page.mouse.move(2, 2);
const still = await waitViewStill(page);
await sleep(1000);
const raf2 = (n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const meta = { name, hash: h, still: !!still, pulses: null, caps: [] };
meta.pulses = await page.evaluate(() => window.__knotRenderer().paintState.paintPulses.map((p) => ({ chain: p.chain, cJ: +p.cJunction.toFixed(3), cF: +p.cFar.toFixed(3), two: !!p.two })));
for (let i = 0; i < CLOCKS.length; i++) {
  await raf2(2);
  const before = await page.evaluate(() => { const s = globalThis.__knotGf.stats; return { regionPasses: s.regionPasses ?? null, regionMisses: s.regionMisses ?? null, passes: s.passes }; });
  await page.evaluate((v, fr) => { window.__knotRenderer().paintClock = v; window.__k49cap = { wait: fr - 1 }; }, CLOCKS[i], FR);
  await page.waitForFunction(() => !!window.__k49cap.px, { timeout: 60000, polling: 50 });
  const b64 = await page.evaluate(() => { const g = window.__k49cap; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); });
  const info = await page.evaluate(() => { const g = window.__k49cap; return { w: g.w, h: g.h, st: g.st, clip: globalThis.__knotGf.pulseClip ?? null, check: globalThis.__knotGf.regionCheck ? globalThis.__knotGf.regionCheck() : null }; });
  writeFileSync(join(outDir, `${name}_${i}.rgba.gz`), gzipSync(Buffer.from(b64, "base64"), { level: 6 }));
  meta.caps.push({ clock: CLOCKS[i], before, ...info });
  console.log(T(), `${name} clock ${CLOCKS[i]}: ${JSON.stringify({ before, st: info.st, check: info.check, clip: info.clip?.clip })}`);
}
writeFileSync(join(outDir, `${name}.json`), JSON.stringify(meta, null, 1));
console.log(T(), `${name}: done hash ${h} pulses ${JSON.stringify(meta.pulses)}`);
await browser.close();

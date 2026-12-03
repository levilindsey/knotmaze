// K1643 s14: today's renderer (no rp=gf) on two builds at one frozen state: K1650's exact.mjs recipe (in-thread
// physics, aligned freeze at SIMT, hash-matched, clocks pinned, flowTime set, refit, bit-still view) without the
// gf hold; reads the canvas back (readPixels inside the rAF task, after the app's frame) on the 1st, 2nd and 3rd
// frames after arming and once ~2 s later (steady), as <name>_c1/_c2/_c3/_steady.rgba for K1650's cmp.mjs.
//   node .claude/probes/K1643s14/today.mjs <base> <outDir> <profileDir> <query> <name>
//     env SIMT=60 HASH=<target> TRIES=6 INTRO=1 FLOWT=37 DSF=1
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../view_still.mjs";
import { alignFreezeParity } from "../freeze_parity.mjs";
const [, , base, outDir, profileDir, query, name] = process.argv;
const SIMT = +(process.env.SIMT ?? 60), TRIES = +(process.env.TRIES ?? 6), DSF = +(process.env.DSF ?? 1);
const INTRO = process.env.INTRO === "1";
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
  window.__k50gls = [];
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const c = gc.apply(this, a);
    if (c && typeof WebGL2RenderingContext !== "undefined" && c instanceof WebGL2RenderingContext && !window.__k50gls.some((e) => e.gl === c)) window.__k50gls.push({ canvas: this, gl: c });
    return c;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    cb(t);
    const cap = window.__k50cap;
    if (!cap) return;
    cap.frames++;
    let key = null;
    if (cap.frames <= 3 && !cap.got["c" + cap.frames]) key = "c" + cap.frames;
    else if (cap.steady && !cap.got.steady) key = "steady";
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
    cap.got[key] = { w, h, px, n: cap.frames, t: performance.now() };
  });
};
async function attempt() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
  await page.evaluateOnNewDocument(hooks);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const q = `${query}&phw=0&prp=off`;
  await page.goto(`${base}/?${q}`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  // K1682: and the reveal-front pool drained (appearFxAlive 0): a burn-smoke mote still fading at the pin stays frozen in the capture.
  if (INTRO) await page.waitForFunction(() => { const r = window.__knotRenderer(); return !r.fxLive && !r.revealOn && (typeof r.appearFxAlive !== "function" || r.appearFxAlive() === 0); }, { timeout: 300000, polling: 300 });
  await sleep(500);
  await alignFreezeParity(page, SIMT);
  const h = await page.evaluate(async (t, FT) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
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
const viewBefore = await page.evaluate(() => window.__knotView?.() ?? null);
for (let k = 0; k < 9; k++) {
  await page.mouse.move(k % 2 ? 3 : 2, 2);
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))));
}
await page.mouse.move(2, 2);
const still = await waitViewStill(page);
const viewAfter = await page.evaluate(() => window.__knotView?.() ?? null);
await sleep(1500);
const pre = await page.evaluate(() => ({ flowT: window.__knotRenderer().flowTime, gf: !!globalThis.__knotGf }));
console.log(T(), `${name}: hash ${h} still ${!!still} pre ${JSON.stringify(pre)}`);
await page.evaluate(() => { window.__k50cap = { got: {}, frames: 0 }; });
await page.waitForFunction(() => !!window.__k50cap.got.c3, { timeout: 600000, polling: 100 });
await sleep(2000);
await page.evaluate(() => { window.__k50cap.steady = true; });
await page.waitForFunction(() => !!window.__k50cap.got.steady, { timeout: 60000, polling: 100 });
const view = await page.evaluate(() => { const w = window.__knotRenderer().root.worldTransform; return [w.a, w.b, w.c, w.d, w.tx, w.ty].map((x) => x.toPrecision(17)).join(","); });
const meta = { name, hash: h, view, still: still ? still.v ?? still : null, viewBefore, viewAfter, pre, caps: {} };
for (const key of ["c1", "c2", "c3", "steady"]) {
  const b64 = await page.evaluate((k) => { const g = window.__k50cap.got[k]; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); }, key);
  const info = await page.evaluate((k) => { const g = window.__k50cap.got[k]; return { w: g.w, h: g.h, n: g.n, t: g.t }; }, key);
  writeFileSync(join(outDir, `${name}_${key}.rgba`), Buffer.from(b64, "base64"));
  meta.caps[key] = info;
}
writeFileSync(join(outDir, `${name}.json`), JSON.stringify(meta, null, 1));
console.log(T(), `${name}: done ${JSON.stringify(meta.caps)}`);
await browser.close();

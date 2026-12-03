// K1649 s2: the flow at fixed flow clocks, master vs branch. s1's pexact.mjs with the flow clock as the variable:
// loads a link (in-thread physics), freezes one state (hash-matched across builds), pins every clock (paintClock
// 100, pulseBorn 0), refits the view, then for each flow clock in FLOWS: sets r.flowTime, waits until gf has
// installed builds of it (master bakes the sway into the samples and builds; the branch draws it in the shader and
// builds nothing: the wait ends at WAITFR frames), lets FR frames pass and reads the canvas back in the rAF after
// the app's frame. SFLOW=0 sets __knotGfOpts.sflow = false live (the branch then bakes the sway like master).
//   node pflow.mjs <base> <outDir> <profileDir> <query> <name>
//     env SIMT=60 INTRO=1 HASH=<target> TRIES=6 FLOWS=37,37.9,41.3 FR=4 WAITFR=90 SFLOW=1
//   writes <outDir>/<name>_<i>.rgba.gz (raw RGBA, bottom-up rows) and <name>.json
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { waitViewStill } from "../../view_still.mjs";
import { alignFreezeParity } from "../../freeze_parity.mjs";
const [, , base, outDir, profileDir, query, name] = process.argv;
const SIMT = +(process.env.SIMT ?? 60), TRIES = +(process.env.TRIES ?? 6), FR = +(process.env.FR ?? 4);
const WAITFR = +(process.env.WAITFR ?? 90);
const INTRO = process.env.INTRO === "1";
const SFLOW = process.env.SFLOW !== "0";
const FLOWS = (process.env.FLOWS ?? "37,37.9,41.3").split(",").map(Number);
const HASH = process.env.HASH ?? "";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(process.env.WATCHDOG === "0" ? ["--disable-gpu-watchdog"] : [])],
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
  window.__k49frames = 0;
  window.requestAnimationFrame = (cb) => raf((t) => {
    cb(t);
    window.__k49frames++;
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
    cap.st = s ? { passes: s.passes, rebuilds: s.rebuilds } : null;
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
  const h = await page.evaluate(async (t, sflow) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
    if (window.__knotPinClocks) window.__knotPinClocks(100);
    r.flowTime = 37;
    if (!sflow) window.__knotGfOpts = { ...(window.__knotGfOpts ?? {}), sflow: false };
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump();
    const hh = d?.hashes ?? d; return String(hh?.all ?? JSON.stringify(hh).slice(0, 80));
  }, SIMT, SFLOW);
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
const meta = { name, hash: h, still: !!still, sflow: SFLOW, caps: [] };
for (let i = 0; i < FLOWS.length; i++) {
  const before = await page.evaluate(() => ({ rebuilds: globalThis.__knotGf.stats.rebuilds, frames: window.__k49frames }));
  await page.evaluate((v) => { window.__knotRenderer().flowTime = v; }, FLOWS[i]);
  // master: wait for 3 installs after the change; the branch (no builds under shader flow): WAITFR frames
  await page.waitForFunction((b, wf) => globalThis.__knotGf.stats.rebuilds - b.rebuilds >= 3 || window.__k49frames - b.frames >= wf, { timeout: 120000, polling: 50 }, before, WAITFR);
  await page.evaluate((fr) => { window.__k49cap = { wait: fr - 1 }; }, FR);
  await page.waitForFunction(() => !!window.__k49cap.px, { timeout: 60000, polling: 50 });
  const b64 = await page.evaluate(() => { const g = window.__k49cap; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); });
  const info = await page.evaluate((b) => {
    const g = window.__k49cap, r = window.__knotRenderer(), s = globalThis.__knotGf.stats;
    return { w: g.w, h: g.h, st: g.st, built: s.rebuilds - b.rebuilds, frames: window.__k49frames - b.frames, flowTime: r.flowTime,
      flowStrength: r.style?.flowStrength ?? r.flowStrength ?? null, flowInShader: r.flowInShader ?? null, flowBaked: r.flowBaked ?? null };
  }, before);
  writeFileSync(join(outDir, `${name}_${i}.rgba.gz`), gzipSync(Buffer.from(b64, "base64"), { level: 6 }));
  meta.caps.push({ flow: FLOWS[i], ...info });
  console.log(T(), `${name} flow ${FLOWS[i]}: ${JSON.stringify(info)}`);
}
writeFileSync(join(outDir, `${name}.json`), JSON.stringify(meta, null, 1));
console.log(T(), `${name}: done hash ${h}`);
await browser.close();

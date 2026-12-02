// K1650 s2: the confetti's first frames, pixel for pixel, at a pinned seed and clock (master vs branch, and a
// same-build control). One headed Chrome per run (temp profile, removed), real GPU, no virtual time.
//   node pix.mjs <base> <query> <outPrefix>
// The page's clock is pinned once the scene is asleep: performance.now() and every rAF timestamp come from a counter
// that advances 1000/60 ms per real frame only while a frame budget is left, so pixi's ticker sees exactly 1/60 s per
// allowed frame and no update at all otherwise (the canvas keeps the last drawn frame). Physics frozen
// (__knotPhysFreeze), paint/background clocks pinned (__knotPinClocks(100)), DOM hidden except the canvas, Math.random
// seeded (mulberry32) only for the burst's call. Shots: pre (the scene, before the burst), f1, f30, f90 (frames after
// the burst) -> <outPrefix>_<shot>.png, plus <outPrefix>.json (confetti state at each shot).
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [, , base, query, prefix] = process.argv;
const vp = { width: 1600, height: 900 };
mkdirSync(dirname(prefix), { recursive: true });
const profileDir = `${dirname(prefix)}/pix_tmp_${Date.now()}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + "s", ...a);

const INIT = () => {
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  const C = (window.__clk = { on: false, t: 0, budget: 0, lastReal: -1, frames: 0, lost: 0 });
  performance.now = () => (C.on ? C.t : realNow());
  window.requestAnimationFrame = (cb) => realRaf((t) => {
    if (!C.on) return cb(t);
    if (t !== C.lastReal) { C.lastReal = t; if (C.budget > 0) { C.budget--; C.t += 1000 / 60; C.frames++; } }
    return cb(C.t);
  });
  addEventListener("webglcontextlost", () => { C.lost++; }, true);
};

const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1 }, protocolTimeout: 300000, args });
const out = { base, query, shots: {} };
try {
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await page.evaluateOnNewDocument(INIT);
  page.on("pageerror", (e) => log("pageerror", String(e).slice(0, 200)));
  await page.goto(`${base}/${query}`, { waitUntil: "load" });
  out.stamp = await page.evaluate(() => document.body.innerText.match(/P\d[^\n]*/)?.[0] ?? null);
  log("stamp", out.stamp);
  let ready = false;
  for (let i = 0; i < 240 && !ready; i++) {
    await sleep(500);
    ready = await page.evaluate(() => { const p = window.__knotPerf?.(1); return !!p && p.state !== "loading" && p.asleep === true; });
  }
  out.ready = ready; log("asleep", ready);
  await sleep(8000); // the branch's warm runs at idle after the load; let it finish
  out.preConfetti = await page.evaluate(() => window.__knotConfetti());
  await page.evaluate(async () => { await window.__knotPhysFreeze(true); window.__knotPinClocks(100); });
  await sleep(500);
  await page.evaluate(() => {
    const cv = document.querySelector("canvas");
    for (const el of document.querySelectorAll("body *")) if (el !== cv && !el.contains(cv)) el.style.visibility = "hidden";
    const C = window.__clk; C.t = performance.now(); C.on = true; C.budget = 3; // three pinned frames of the scene
  });
  await sleep(800);
  const shot = async (name) => {
    await sleep(500);
    const st = await page.evaluate(() => ({ clk: { ...window.__clk }, c: window.__knotConfetti() }));
    await page.screenshot({ path: `${prefix}_${name}.png` });
    out.shots[name] = { frames: st.clk.frames, budget: st.clk.budget, lost: st.clk.lost, active: st.c.active, rain: st.c.rain, spray: st.c.spray,
      cannon: st.c.cannon, streamers: st.c.streamers, stats: st.c.stats };
    log(name, JSON.stringify(out.shots[name]));
  };
  await shot("pre");
  await page.evaluate(() => {
    let a = 0x9e3779b9 >>> 0; // mulberry32
    const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const real = Math.random; Math.random = rnd;
    try { window.__knotConfettiBurst(); } finally { Math.random = real; }
    window.__clk.budget = 1;
  });
  await shot("f1");
  await page.evaluate(() => { window.__clk.budget = 29; });
  await sleep(700);
  await shot("f30");
  await page.evaluate(() => { window.__clk.budget = 60; });
  await sleep(1500);
  await shot("f90");
} catch (e) { out.error = String(e); log("ERROR", e); }
finally {
  writeFileSync(`${prefix}.json`, JSON.stringify(out, null, 1));
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}

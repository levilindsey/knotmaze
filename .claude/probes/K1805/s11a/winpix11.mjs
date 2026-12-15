// K1805 s11a (winpix11.mjs): K1650 s3's winpix.mjs plus the gf backend at the end (out.gfb: backend, why, WebGPU
// composites, fail, gf passes), for the finished maze with confetti under gfb=gl and gfb=auto.
// K1650 s3 part 1: the WIN's frames, pixel for pixel, DOM included (banner, mode badge, HUD), at a pinned clock.
// One headed Chrome per run (temp profile, removed), real GPU, no virtual time.
//   node winpix.mjs <base> <query-without-?> <outPrefix>
// Once the scene is asleep (in-thread physics, phw=0), physics is frozen, the paint/background clocks pinned
// (__knotPinClocks(100)), performance.now() and every rAF timestamp come from a counter set to 1e7 ms that advances
// 1000/60 ms per real frame only while a frame budget is left (pixi's ticker runs no update otherwise), and
// Math.random is a seeded mulberry32 from then on. The fewest-moves route is walked one pinned frame at a time
// (page-side, no round trips), so the solve clock, the dot and the camera see the same frames every run. The last
// move steps until __knotFabric().solved: that frame is win frame 1. Shots: pre (before the last move), w1, w2, w5,
// w30 -> <outPrefix>_<shot>.png, plus <outPrefix>.json (frames, banner text and rects, confetti state).
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [, , base, query, prefix] = process.argv;
const vp = { width: 1600, height: 900 };
mkdirSync(dirname(prefix), { recursive: true });
const profileDir = `${dirname(prefix)}/wpix_tmp_${Date.now()}`;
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
  // n pinned frames, then two idle real frames (the last budgeted frame's callbacks have all run)
  window.__step = (n) => new Promise((res) => {
    C.budget += n;
    const wait = () => realRaf(() => { if (C.budget > 0) return wait(); realRaf(() => realRaf(() => res(C.frames))); });
    wait();
  });
  window.__stepUntil = async (cond, max) => { for (let i = 0; i < max; i++) { await window.__step(1); if (cond()) return i + 1; } return -1; };
  addEventListener("webglcontextlost", () => { C.lost++; }, true);
};

const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { ...vp, deviceScaleFactor: 1 }, protocolTimeout: 300000, args });
const out = { base, query, shots: {}, moves: [] };
try {
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await page.evaluateOnNewDocument(INIT);
  page.on("pageerror", (e) => log("pageerror", String(e).slice(0, 200)));
  await page.goto(`${base}/?${query}`, { waitUntil: "load" });
  out.build = await page.evaluate(() => ({ script: document.querySelector("script[type=module]")?.getAttribute("src") ?? null,
    stamp: document.body.innerText.match(/P\d v\S+ \S+/)?.[0] ?? null }));
  log("build", JSON.stringify(out.build));
  let ready = false;
  for (let i = 0; i < 240 && !ready; i++) {
    await sleep(500);
    ready = await page.evaluate(() => { const p = window.__knotPerf?.(1); return !!p && p.state !== "loading" && p.asleep === true; });
  }
  out.ready = ready; log("asleep", ready);
  // s11a: a fresh profile's gf compile can outlast the sleep (WebGL cold ~14 s): wait for gf's first pass
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0)) break; await sleep(500); }
  out.gfWaitS = (Date.now() - T0) / 1000; log("gf passes > 0");
  await sleep(10000); // the warms (confetti, the branch's banner) run at idle after the load; let them finish
  out.hash = await page.evaluate(async () => { await window.__knotPhysFreeze(true); window.__knotPinClocks(100); return (await window.__knotPhysDump({})); });
  await page.evaluate(() => {
    let a = 0x9e3779b9 >>> 0; // mulberry32, from here on
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const C = window.__clk; C.t = 1e7; C.on = true;
  });
  await page.evaluate(() => window.__step(6));
  const shot = async (name) => {
    const st = await page.evaluate(() => {
      const r = (el) => { if (!el || el.hidden) return null; const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => +v.toFixed(2)); };
      const c = window.__knotConfetti();
      return { frames: window.__clk.frames, t: window.__clk.t, lost: window.__clk.lost, solved: window.__knotFabric()?.solved ?? null,
        banner: document.querySelector("#maze-banner")?.innerText ?? null, bannerRect: r(document.querySelector("#maze-banner")),
        badge: window.__knotDaily?.()?.badgeText ?? null, badgeRect: r(document.querySelector(".km-mode")),
        confetti: { active: c.active, rain: c.rain, spray: c.spray, cannon: c.cannon, streamers: c.streamers } };
    });
    await page.screenshot({ path: `${prefix}_${name}.png` });
    out.shots[name] = st; log(name, JSON.stringify(st).slice(0, 300));
  };
  for (let m = 0; m < 60; m++) {
    const ch = await page.evaluate(() => window.__knotFabric()?.choiceMoves);
    if (!ch?.length) { out.error = "no choices"; break; }
    ch.sort((a, b) => a.moves - b.moves);
    const last = ch[0].moves === 0;
    if (last) await shot("pre");
    const r = await page.evaluate(async (e, last) => {
      const ok = window.__knotTurnMove(e);
      const f = () => window.__knotFabric();
      const won = () => { const b = document.querySelector("#maze-banner"); return (!!b && !b.hidden) || !!window.__knotConfetti()?.active; };
      const n = await window.__stepUntil(last ? won : () => !f().animating, 900);
      return { ok, n };
    }, ch[0].edge, last);
    out.moves.push({ edge: ch[0].edge, ...r });
    if (last) break;
  }
  out.solved = await page.evaluate(() => window.__knotFabric()?.solved ?? null);
  if (out.solved) {
    await shot("w1");
    await page.evaluate(() => window.__step(1)); await shot("w2");
    await page.evaluate(() => window.__step(3)); await shot("w5");
    await page.evaluate(() => window.__step(25)); await shot("w30");
  } else out.error ??= "not solved";
  out.gfb = await page.evaluate(() => ({ backend: globalThis.__knotGfBackend ?? null, why: globalThis.__knotGfBackendWhy ?? null,
    comps: globalThis.__knotGfWg?.comps ?? null, fail: globalThis.__knotGfWg?.fail ?? null, passes: globalThis.__knotGf?.stats?.passes ?? null })); // s11a
} catch (e) { out.error = String(e); log("ERROR", e); }
finally {
  writeFileSync(`${prefix}.json`, JSON.stringify(out, null, 1));
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}

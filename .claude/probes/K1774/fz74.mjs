// K1774 s2 step 3: freeze one mid-drag moment. Loads <base>/<tag>/?<query>, settles to sleep, drags as K1771's k71
// (dragArc: 10 s arc from the sample nearest the centre), and at the first drawn frame whose sim time is >= the drag's
// start + <simOff> s stops drawing (requestAnimationFrame goes inert after that frame) and screenshots it. Writes
// <out>.png and <out>.json (sim time, install count, mouse point, the 40 crossings (tables kCx/kCy) nearest the mouse
// in screen px).   node fz74.mjs <baseUrl> <tag> <query> <simOff> <out>
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
const [, , base, tag, query, simOffArg, out] = process.argv;
const PLUCK = simOffArg.startsWith("p"); const SIM_OFF = +simOffArg.replace("p", ""); // pN: pluck mode, freeze N wall ms after a pluck at the point (the knot asleep)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + "s", ...a);
const prof = join(process.env.TEMP, `k1774s2_fz_${Date.now()}`);
const vp = { width: 1600, height: 900 };
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
  defaultViewport: { ...vp, deviceScaleFactor: 1.5 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const rest = async (page, capS) => {
  const t = Date.now();
  while (Date.now() - t < capS * 1000) {
    const p = await page.evaluate(() => { const p = window.__knotPerf?.(1); return p ? { asleep: p.asleep, state: p.state } : null; });
    if (p && p.asleep && p.state !== "loading") return true;
    await sleep(1000);
  }
  return false;
};
try {
  const page = await browser.newPage();
  await page.goto(`${base}/${tag}/?${query}`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  log("passes; asleep", await rest(page, 50));
  await sleep(1500);
  const pt = await page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) { const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) { const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y }; } } }
    return best;
  }, vp.width / 2, vp.height / 2);
  // the trap: after each frame's callbacks, read the sim time; past the target, rAF goes inert (that frame stays drawn)
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.__fz = { target: Infinity, hit: null, frames: 0 };
    window.requestAnimationFrame = (cb) => {
      if (window.__fz.hit) return 0;
      return raf((t) => {
        if (window.__fz.hit) return;
        cb(t); window.__fz.frames++;
        if (!window.__fz.pending) { window.__fz.pending = true; queueMicrotask(() => { window.__fz.pending = false;
          const s = window.__fz.wall ? performance.now() : window.__knotPhys?.()?.simTime;
          if (s != null && s >= window.__fz.target && !window.__fz.hit) window.__fz.hit = { sim: s, rebuilds: globalThis.__knotGf?.stats?.rebuilds, at: performance.now() };
        }); }
      });
    };
  });
  if (PLUCK) await page.evaluate(() => { window.__fz.wall = true; });
  const s0 = await page.evaluate(() => (window.__fz.wall ? performance.now() : window.__knotPhys?.()?.simTime));
  await page.evaluate((t) => { window.__fz.target = t; }, s0 + SIM_OFF);
  const r0 = await page.evaluate(() => globalThis.__knotGf?.stats?.rebuilds);
  const sc = vp.width / 1600; const steps = PLUCK ? 0 : 250; let mouse = PLUCK ? { x: pt.x, y: pt.y } : null;
  if (PLUCK) {
    const pk = await page.evaluate((px, py) => {
      const R = window.__knotRenderer(); const wt = R.root.worldTransform; const ps = window.__knotPS(); let best = null, bd = 1e18;
      for (let c = 0; c < R.chainSamples.length; c++) { const s = R.chainSamples[c]; if (!s) continue;
        for (let i = 2; i < s.count - 2; i++) { const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
          const d = (x - px) ** 2 + (y - py) ** 2; if (d < bd) { bd = d; best = { c, ctrl: Math.round(i * ps.chains[c].length / s.count) }; } } }
      const r = window.__knotPluck(best.c, best.ctrl); return { ...best, r: JSON.stringify(r ?? null).slice(0, 120) };
    }, pt.x, pt.y);
    console.log("pluck", JSON.stringify(pk));
    for (let k = 0; k < 50 && !(await page.evaluate(() => !!window.__fz.hit)); k++) await sleep(20);
  }
  if (!PLUCK) { await page.mouse.move(pt.x, pt.y); await page.mouse.down(); }
  for (let s = 1; s <= steps; s++) {
    const u = s / steps; mouse = { x: pt.x + sc * 150 * u, y: pt.y + sc * (95 * Math.sin(u * Math.PI * 0.9) + 30 * u) };
    await page.mouse.move(mouse.x, mouse.y); await sleep(40);
    if (await page.evaluate(() => !!window.__fz.hit)) break;
  }
  await sleep(300);
  const hit = await page.evaluate(() => window.__fz.hit);
  await page.screenshot({ path: out + ".png" });
  const keys = await page.evaluate((mx, my) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; const T = globalThis.__knotGf.tables; const a = [];
    for (let k = 0; k < T.nK; k++) { const x = wt.a * T.kCx[k] + wt.c * T.kCy[k] + wt.tx, y = wt.b * T.kCx[k] + wt.d * T.kCy[k] + wt.ty; a.push({ k, x, y, d: Math.hypot(x - mx, y - my) }); }
    return a.sort((p, q) => p.d - q.d).slice(0, 40);
  }, mouse.x, mouse.y);
  if (!PLUCK) await page.mouse.up();
  writeFileSync(out + ".json", JSON.stringify({ tag, query, simOff: SIM_OFF, s0, hit, r0, mouse, pt, keys }));
  log(`${tag} hit sim ${hit ? (hit.sim - s0).toFixed(3) : "none"} installs ${hit ? hit.rebuilds - r0 : "-"} mouse ${mouse.x.toFixed(0)},${mouse.y.toFixed(0)}`);
} finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }

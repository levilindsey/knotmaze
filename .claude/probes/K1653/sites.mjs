// K1653 s1: a recorded song run's site answers, for a diff between builds. One frozen rest state (K1648
// pluckshot's recipe: phw=0, snd=none, align the freeze parity, __knotStepUntil(SIMT), __knotPinClocks), then ONE
// synchronous page.evaluate plays FRAMES frames in the frame loop's order: the clocks (flowTime += DT), on every
// NOTE_EVERY-th frame a note (renderer.pluckSiteTester(), its answer for every chain at every STEP ctrl, then the
// song's pick with a seeded Math.random and window.__knotPluck there), the plucks' tick, then renderer.update().
// Output: out/<name>.json, one row per note (flowTime, answers, pick), plus R.leanSkips (the fix's counter; null
// on master) and R.lean.
//   node sites.mjs <base url> <out.json> <profileDir> <query>   env: SIMT FRAMES NOTE_EVERY DT STEP FLOW SEED
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { alignFreezeParity } from "../freeze_parity.mjs";

const [, , base, outFile, profileDir, query] = process.argv;
const E = process.env;
const SIMT = +(E.SIMT ?? 20), FRAMES = +(E.FRAMES ?? 120), NOTE_EVERY = +(E.NOTE_EVERY ?? 6);
const DT = +(E.DT ?? 1 / 30), STEP = +(E.STEP ?? 0.25), FLOW = E.FLOW === undefined ? null : +E.FLOW;
const SEED = +(E.SEED ?? 1653);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: false,
  userDataDir: profileDir,
  protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    "--window-size=1660,1060", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const out = { query, simT: SIMT, frames: FRAMES, noteEvery: NOTE_EVERY, dt: DT, step: STEP, flow: FLOW, seed: SEED };
try {
  const page = await browser.newPage();
  const logs = [];
  page.on("pageerror", (e) => logs.push(`pageerror ${e.message.slice(0, 300)}`));
  await page.evaluateOnNewDocument(() => {
    window.__knotLoopMode = "continuous";
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  out.url = `${base}/?${query}&phw=0&snd=none&prp=off`;
  await page.goto(out.url, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 300 });
  const f0 = await page.evaluate(() => window.__knotLoop().frames);
  await page.waitForFunction((f) => window.__knotLoop().frames > f + 20, { timeout: 240000, polling: 300 }, f0);
  await alignFreezeParity(page, SIMT);
  out.hash = await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    window.__knotPinClocks(100);
    const d = await window.__knotPhysDump();
    const h = d?.hashes ?? d; return String(h?.all ?? JSON.stringify(h).slice(0, 80));
  }, SIMT);
  Object.assign(out, await page.evaluate((o) => {
    const R = window.__knotRenderer();
    let s = o.SEED;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x80000000; };
    const real = Math.random;
    Math.random = rnd;
    const rows = [];
    const skips0 = R.leanSkips ?? null;
    try {
      if (o.FLOW !== null) R.flowStrength = o.FLOW;
      const t0 = 100;
      R.flowTime = t0;
      R.update();
      const chains = R.ps.chains.length;
      for (let f = 0; f < o.FRAMES; f++) {
        R.flowTime = t0 + (f + 1) * o.DT;
        if (f % o.NOTE_EVERY === 0) {
          const test = R.pluckSiteTester();
          const ans = [];
          for (let c = 0; c < chains; c++) {
            const n = R.ps.chains[c].length;
            let b = "";
            for (let k = 0; k < n; k += o.STEP) b += test(c, k) ? "1" : "0";
            ans.push(b);
          }
          let pick = null;
          for (let tries = 0; tries < 20 && !pick; tries++) {
            const c = Math.floor(rnd() * chains);
            const n = R.ps.chains[c].length;
            const k0 = rnd() * n;
            for (let j = 0; j < n && !pick; j += 0.5) {
              const k = (k0 + j) % n;
              if (test(c, k)) pick = [c, k];
            }
          }
          const plucked = pick ? !!window.__knotPluck(pick[0], pick[1], { side: rnd() < 0.5 ? -1 : 1, gain: 1 }) : null;
          rows.push({ f, flowTime: R.flowTime, ans, pick, plucked });
        }
        R.tickPlucks(o.DT);
        R.update();
      }
    } finally {
      Math.random = real;
    }
    return { rows, lean: R.lean, flowStrength: R.flowStrength, leanSkips: skips0 === null ? null : R.leanSkips - skips0, updateCount: R.updateCount };
  }, { SEED, FLOW, FRAMES, NOTE_EVERY, DT, STEP }));
  out.logs = logs;
} finally {
  await browser.close();
}
writeFileSync(outFile, JSON.stringify(out));
const ones = out.rows.reduce((a, r) => a + r.ans.join("").split("1").length - 1, 0);
console.log(`notes ${out.rows.length} plucked ${out.rows.filter((r) => r.plucked).length} trues ${ones} skips ${out.leanSkips} lean ${out.lean} hash ${out.hash}`);

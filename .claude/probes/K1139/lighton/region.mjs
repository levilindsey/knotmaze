// K1139 light-on stage 2, task 4: K1649's region-only redraw and the physics' sleep at rest under rp=gf, per build.
//   node region.mjs <base> <out.json> [profileDir]
// Loads run_all's perf link (A_4, rp=gf), waits for gf's first pass and three asleep stamps, lets 3 s pass, then
// counts over a 6 s rest window: gf passes, region passes, region misses (K1649 s1's stats), the loop's frames and
// flags (__knotLoop), and __knotPerf().asleep. Then __knotGf.regionCheck() three times, 1 s apart (each resets the
// pass's signature, so the next frame draws whole; the wait lets region passes resume): the kept target against a
// whole draw of the same state (diff px, inside the clip, whether the last draw was a region one).
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , BASE, OUTF, PROF] = process.argv;
const Q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&rp=gf&gfh=1&snd=none";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, protocolTimeout: 600000,
  userDataDir: PROF || join(process.env.TEMP, "k1139lo-region"),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const out = { base: BASE, query: Q };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.goto(`${BASE}/?${Q}`, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  const stamp = () => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
  await page.waitForFunction(() => globalThis.__knotGf && globalThis.__knotGf.stats && globalThis.__knotGf.stats.passes > 0, { timeout: 180000, polling: 250 });
  for (let n = 0, s0 = Date.now(); Date.now() - s0 < 90000; await sleep(300)) { if (/asleep/.test(await stamp())) { if (++n >= 3) break; } else n = 0; }
  out.stamp = (await stamp()).slice(0, 120);
  await sleep(3000);
  const read = () => page.evaluate(() => {
    const s = globalThis.__knotGf.stats, p = window.__knotPerf ? window.__knotPerf() : {};
    return { passes: s.passes, regionPasses: s.regionPasses ?? null, regionMisses: s.regionMisses ?? null, rebuilds: s.rebuilds, asleep: p.asleep ?? null };
  });
  const a = await read();
  await page.evaluate(() => window.__knotLoop && window.__knotLoop({ reset: true }));
  await sleep(6000);
  const b = await read();
  const loop = await page.evaluate(() => {
    const L = window.__knotLoop ? window.__knotLoop() : null;
    if (!L) return null;
    const fl = {}; for (const [k, v] of Object.entries(L.flags || {})) if (v && v.frames) fl[k] = v.frames;
    return { mode: L.mode, stopped: L.stopped, frames: L.frames, empty: L.empty, flags: fl };
  });
  out.rest = { seconds: 6, passes: b.passes - a.passes, regionPasses: b.regionPasses - a.regionPasses, regionMisses: b.regionMisses - a.regionMisses, rebuilds: b.rebuilds - a.rebuilds, asleep: [a.asleep, b.asleep], loop };
  out.clip = await page.evaluate(() => globalThis.__knotGf.pulseClip ?? null);
  out.checks = [];
  for (let i = 0; i < 3; i++) {
    await sleep(1000);
    out.checks.push(await page.evaluate(() => (globalThis.__knotGf.regionCheck ? globalThis.__knotGf.regionCheck() : null)));
  }
  console.log(`${BASE} rest 6s: passes ${out.rest.passes} region ${out.rest.regionPasses} misses ${out.rest.regionMisses} rebuilds ${out.rest.rebuilds} asleep ${out.rest.asleep} loop ${JSON.stringify(loop)}`);
  console.log(`checks ${JSON.stringify(out.checks)}`);
} finally {
  writeFileSync(OUTF, JSON.stringify(out, null, 1));
  await browser.close();
}

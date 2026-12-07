// K1424 s1 (copied to s2): gf's pass time (GPU TIME_ELAPSED, __knotGf.gpuMs) on one maze with its route walked.
//   node time_pass.mjs <origin> <maze> <out.json> [moves=8] [sec=8]
// cap.mjs's walk and pins (rp=gf), then __knotGfOpts {redraw, freeze}: the pass draws every frame on the
// same tables. Reports the pass ms over <sec> s (n, p50, p95, mean). Run under the perf lock; BIG=1 as cap.mjs.
import puppeteer from "puppeteer-core";
import { join } from "node:path";
import { writeFileSync, rmSync } from "node:fs";

const [, , origin, maze, outp, movesArg, secArg] = process.argv;
const MAZES = {
  s7: "7&am=instant&mt=hunter&snd=none&fw=0&phw=0&pr=0&bgs=0",
  A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none&fw=0&phw=0&pr=0&bgs=0",
  L: "3.FCBQ1H6L4-6NPbeg8HHN09w&xp=off&am=instant&snd=none&fw=0&phw=0&pr=0&bgs=0",
};
const moves = movesArg === undefined ? 8 : Number(movesArg);
const SEC = secArg === undefined ? 8 : Number(secArg);
const BIG = process.env.BIG === "1" && maze !== "s7";
const VW = BIG ? 2400 : 1200, VH = BIG ? 1600 : 800;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = `${origin}/?${MAZES[maze]}&rp=gf`;
const profileDir = process.env.PROFILE || join(process.env.TEMP, `k1424s2-prof-t${process.pid}`);
const browser = await puppeteer.launch({
  protocolTimeout: 600000,
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: false,
  userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    `--window-size=${VW + 40},${VH + 160}`, "--disable-gpu-watchdog", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const R = { maze, url, moves, sec: SEC, errs: [], walk: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  page.on("pageerror", (e) => R.errs.push(e.message));
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  const asleep = async () => {
    for (let i = 0; i < 120; i++) {
      const ok = await page.evaluate(() => { const p = window.__knotPerf?.(); return !!(p && p.state !== "loading" && p.asleep === true); }).catch(() => false);
      if (ok) return;
      await sleep(1000);
    }
    throw new Error("asleep timeout");
  };
  await asleep();
  await page.evaluate(() => window.__knotLoop?.({ continuous: true }));
  for (let i = 0; i < moves; i++) {
    const step = await page.evaluate(() => {
      const f = window.__knotFabric();
      if (f.solved || !f.choices.length) return null;
      const c = [...f.choices].sort((a, b) => a.cost - b.cost || a.edge - b.edge)[0];
      return { edge: c.edge, ok: window.__knotTurnMove(c.edge) };
    });
    if (!step) break;
    R.walk.push(step.edge);
    await page.waitForFunction(() => !window.__knotFabric().animating, { timeout: 30000, polling: 50 });
    await sleep(150);
  }
  await asleep();
  await page.evaluate(() => window.__knotPinClocks(100));
  await page.evaluate(() => { const F = window.__knotFabricRenderer?.(); if (F) F.update = () => {}; });
  for (let i = 0; i < 240; i++) {
    const ok = await page.evaluate(() => { const g = globalThis.__knotGf?.stats; return !!(g && g.passes > 0 && !g.fallback); }).catch(() => false);
    if (ok) break;
    if (i === 239) throw new Error("gf never drew a pass");
    await sleep(1000);
  }
  await page.evaluate(() => { window.__knotRenderer().update(); window.__knotGf?.redraw?.(); });
  await sleep(3000);
  await page.mouse.move(5, 5);
  R.routes = await page.evaluate(() => window.__knotRenderer().routesByJn.size);
  await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true, freeze: true }; });
  await sleep(1500);
  const g0 = await page.evaluate(() => window.__knotGf.gpuMs.length);
  await sleep(SEC * 1000);
  const v = await page.evaluate((a) => { const g = window.__knotGf.gpuMs; const o = []; for (let i = a; i < g.length; i++) o.push(g[i]); return o; }, g0);
  const b = v.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  const q = (f) => +b[Math.min(b.length - 1, Math.floor(f * b.length))].toFixed(3);
  R.pass = b.length ? { n: b.length, p50: q(0.5), p95: q(0.95), mean: +(b.reduce((s, x) => s + x, 0) / b.length).toFixed(3) } : null;
  R.stamp = await page.evaluate(() => window.__knotBuild?.() ?? document.title);
} catch (e) {
  R.error = String(e);
} finally {
  await browser.close();
  if (!process.env.PROFILE) try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
writeFileSync(outp, JSON.stringify(R, null, 1));
console.log(`${maze} routes ${R.routes} pass ${JSON.stringify(R.pass)} errs ${R.errs.length} ${R.error ?? ""}`);

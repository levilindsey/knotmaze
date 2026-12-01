// K1643 s5: a walked trail drawn mid-drag, channel against posted, same page, same frozen state. uw_stale.mjs's
// recipe (rp=gf, physics worker, interpolation off, phone viewport, am=instant) with MOVES moves walked first (the
// yarn, markers and tunnels exist), then a touch drag held down and the physics frozen mid-drag:
//   S = the overlay redrawn on what the channel left (its last install), screenshot;
//   F = channel off, one main update() at the same frozen state, gf's posted build, the overlay redrawn, screenshot.
// Writes out/trail/<tag>_S.png and _F.png; compare with pxdiff.py.
//   node trail_px.mjs <base url> <tag> [link=4.FGH1HtvQeDjm6e4BII&xp=off] [gfOptsJSON={}]   (env MOVES, default 3)
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
const [, , base, tag, linkArg, optsArg] = process.argv;
const link = linkArg ?? "4.FGH1HtvQeDjm6e4BII&xp=off";
const gfOpts = JSON.parse(optsArg ?? "{}");
const outDir = join(import.meta.dirname, "out", "trail");
mkdirSync(outDir, { recursive: true });
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1643s5-trail-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=520,900",
    "--disable-gpu-watchdog",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (page, fn, arg, ms = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(50); }
  return false;
};
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = o; globalThis.__knotHostOpts = { interpolate: false }; }, gfOpts);
  await page.goto(`${base}/?${link}&am=instant&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  const sw = await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 240000);
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) { const p = await page.evaluate(() => window.__knotPerf?.(1)); if (p && p.asleep && p.state !== "loading") break; await sleep(200); }
  await sleep(800);
  // Keep the controller the overlay draws with, to redraw it on demand.
  await page.evaluate(() => {
    const f = window.__knotFabricRenderer(); const u = f.update;
    f.update = function (c) { globalThis.__fc = c; return u.call(this, c); };
  });
  for (let m = 0; m < +(process.env.MOVES ?? 3); m++) {
    const ch = await page.evaluate(() => window.__knotFabric?.()?.choiceMoves);
    if (!ch?.length) break;
    ch.sort((a, b) => a.moves - b.moves);
    await page.evaluate((e) => window.__knotTurnMove(e), ch[0].edge);
    const t1 = Date.now();
    await sleep(100);
    while (Date.now() - t1 < 8000) { if ((await page.evaluate(() => window.__knotFabric().animating)) === false) break; await sleep(100); }
  }
  await sleep(1500);
  const [x0, y0, x1, y1] = [150, 330, 265, 455];
  await page.touchscreen.touchStart(x0, y0);
  for (let i = 1; i <= 24; i++) { const u = i / 60; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
  await page.evaluate(async () => {
    await window.__knotPhysFreeze(true);
    const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; // cap_chan's pinned clocks
  });
  await sleep(+(process.env.WAIT_S ?? 6000)); // the overlay's own animations (yarn growth, hints) settle
  const redraw = () => { if (globalThis.__fc) window.__knotFabricRenderer().update(globalThis.__fc); return !!globalThis.__fc; };
  const hadFc = await page.evaluate(redraw);
  await sleep(400);
  const sS = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, builds: window.__knotGf.stats.chanBuilds }));
  await page.screenshot({ path: join(outDir, `${tag}_S.png`) });
  await page.evaluate(() => { window.__knotGfOpts.chan = false; window.__knotGf.redraw(); });
  await sleep(300);
  await page.evaluate(() => { window.__knotRenderer().update(); });
  await sleep(+(process.env.WAIT_S ?? 6000));
  await page.evaluate(redraw);
  await sleep(400);
  const sF = await page.evaluate(() => ({ chan: window.__knotGf.stats.chan, upd: window.__knotRenderer().updateCount }));
  await page.screenshot({ path: join(outDir, `${tag}_F.png`) });
  console.log(`switched ${sw} fc ${hadFc}; S chan "${sS.chan}" builds ${sS.builds}; F chan "${sF.chan}" updates ${sF.upd}`);
  await page.touchscreen.touchEnd();
} finally {
  await browser.close();
}

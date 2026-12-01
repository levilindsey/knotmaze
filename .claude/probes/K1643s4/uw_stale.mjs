// K1643 s4: do the maze overlays' under windows go stale while the snapshot channel is open? With the channel open
// main skips renderer.update() on awake frames, and only update() writes r.underWindows / chainCuts (the minotaur
// band, fire, teleport and explore keep-out read them through underClipBand / underGapVisibility / underCutCtrls).
// One page, rp=gf, the physics worker, interpolation off, phone viewport, am=instant. Drag, freeze mid-drag, then:
// S = the windows as the channel left them (leanFlushAll, then read), F = after one main update at the same frozen
// state (chan off, update(), leanFlushAll). Rest R is the control (the drag must move the windows).
//   node uw_stale.mjs <base url> [link=4.FGH1HtvQeDjm6e4BII&xp=off] [gfOptsJSON={}]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [, , base, linkArg, optsArg] = process.argv;
const link = linkArg ?? "4.FGH1HtvQeDjm6e4BII&xp=off";
const gfOpts = JSON.parse(optsArg ?? "{}");
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1643s4-uw-${process.pid}`);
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
const UW = () => {
  const r = window.__knotRenderer();
  r.leanFlushAll?.();
  const w = {};
  for (const [c, v] of r.underWindows) w[c] = Array.from(v);
  const st = window.__knotGf.stats;
  return { w, chan: st.chan, chanBuilds: st.chanBuilds, lean: r.lean, leanNow: r.leanNow };
};
const cmp = (a, b) => {
  let chains = 0, maxD = 0, n = 0;
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[c] ?? [], y = b[c] ?? [];
    let d = x.length !== y.length ? Infinity : 0;
    if (d === 0) for (let i = 0; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - y[i]));
    if (d > 0) chains++;
    if (d !== Infinity) maxD = Math.max(maxD, d);
    n++;
  }
  return `${chains} of ${n} chains differ (max |d| ${maxD.toFixed(4)} ctrl${chains && maxD === 0 ? ", some by count" : ""})`;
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
  // MOVES=n: walk n moves toward the exit first (k1643.mjs's game phase), so the yarn and tunnels exist.
  for (let m = 0; m < +(process.env.MOVES ?? 0); m++) {
    const ch = await page.evaluate(() => window.__knotFabric?.()?.choiceMoves);
    if (!ch?.length) break;
    ch.sort((a, b) => a.moves - b.moves);
    await page.evaluate((e) => window.__knotTurnMove(e), ch[0].edge);
    const t1 = Date.now();
    await sleep(100);
    while (Date.now() - t1 < 8000) { if ((await page.evaluate(() => window.__knotFabric().animating)) === false) break; await sleep(100); }
  }
  await sleep(1500);
  const R = await page.evaluate(UW);
  console.log(`switched ${sw}; rest: chan "${R.chan}" builds ${R.chanBuilds} lean ${R.lean}`);
  // Count the overlays' reads of the under windows from here on (the drag).
  await page.evaluate(() => {
    const r = window.__knotRenderer(); const n = (globalThis.__uwReads = {});
    for (const k of ["underGapVisibility", "underClipBand", "underCutCtrls"]) {
      const f = r[k]; if (typeof f !== "function") continue;
      r[k] = function (...a) { n[k] = (n[k] ?? 0) + 1; return f.apply(this, a); };
    }
  });
  const [x0, y0, x1, y1] = [150, 330, 265, 455];
  await page.touchscreen.touchStart(x0, y0);
  for (let i = 1; i <= 24; i++) { const u = i / 60; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
  await page.evaluate(async () => { await window.__knotPhysFreeze(true); });
  await sleep(500);
  const S = await page.evaluate(UW);
  console.log(`drag, as left: chan "${S.chan}" builds ${S.chanBuilds}; overlay reads in the drag ${JSON.stringify(await page.evaluate(() => globalThis.__uwReads))}`);
  await page.evaluate(() => { window.__knotGfOpts.chan = false; window.__knotGf.redraw(); });
  await sleep(300);
  await page.evaluate(() => { window.__knotRenderer().update(); });
  const F = await page.evaluate(UW);
  console.log(`drag, after a main update: chan "${F.chan}" leanNow ${F.leanNow}`);
  console.log(`stale (channel) vs fresh: ${cmp(S.w, F.w)}`);
  console.log(`control rest vs fresh drag: ${cmp(R.w, F.w)}`);
  await page.touchscreen.touchEnd();
} finally {
  await browser.close();
}

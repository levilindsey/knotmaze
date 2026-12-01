// K1643 s6: per-install check of the channel's worker-baked gap windows. With __knotGfOpts.chanGwVerify, every channel
// install that takes the worker's windows also bakes them on main (gwSnap) and pushes the count of differing floats
// (bits, over the table's texels) to stats.chanGwDiff (-1 main baked none, -2 gi/texels/nPos differ). Live, main's
// crossings can come from a newer snapshot than the channel's samples, so a live diff is not a failure by itself;
// FREEZE=1 holds physics mid-drag and forces channel installs at that one state, where 0 is required.
//   node gw_verify.mjs <base url> [link] [gfOptsJSON]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , base, linkArg, optsArg] = process.argv;
const link = linkArg ?? "4.FGH1HtvQeDjm6e4BII&xp=off";
const gfOpts = { chanGwVerify: true, ...JSON.parse(optsArg ?? "{}") };
const profileDir = process.env.PROFILE ?? join(tmpdir(), `k1643s6-gwv-${process.pid}`);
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
const read = (page) => page.evaluate(() => {
  const s = window.__knotGf.stats;
  const d = s.chanGwDiff, ms = s.chanGwMs, xs = s.chanGwXSame ?? [];
  // split by whether main's crossings were the bake's (xs 1): a diff there is a real failure; else snapshot skew
  const same = d.filter((_, i) => xs[i] === 1), skew = d.filter((_, i) => xs[i] !== 1);
  return { chan: s.chan, chanBuilds: s.chanBuilds, chanGw: s.chanGw, chanGwMain: s.chanGwMain, chanGwErr: s.chanGwErr, checked: d.length,
    sameX: same.length, sameXNonzero: same.filter((x) => x !== 0).length, skewX: skew.length, skewXZero: skew.filter((x) => x === 0).length,
    skewXMaxDiff: skew.length ? Math.max(...skew) : 0,
    nonzero: d.filter((x) => x !== 0).length, workerMsMean: ms.length ? +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(2) : null };
});
let bad = false;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = o; globalThis.__knotHostOpts = { interpolate: false }; }, gfOpts);
  await page.goto(`${base}/?${link}&am=instant&snd=none&rp=gf&gfh=1`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  const sw = await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 240000);
  await waitFor(page, () => window.__knotGf?.stats.chan === "open" && window.__knotGf.stats.chanBuilds > 0);
  await sleep(1000);
  const rest = await read(page);
  console.log(`switched ${sw}; at rest:`, JSON.stringify(rest));
  if (rest.sameXNonzero > 0) bad = true;
  const [x0, y0, x1, y1] = [150, 330, 265, 455];
  await page.touchscreen.touchStart(x0, y0);
  for (let i = 1; i <= 40; i++) { const u = i / 60; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
  const live = await read(page);
  console.log("live drag:", JSON.stringify(live));
  if (live.sameXNonzero > 0) bad = true;
  // Frozen mid-drag: clear the record, then ask for channel builds at this one state (a skel post makes the worker
  // build again from its last snapshot)
  await page.evaluate(async () => { await window.__knotPhysFreeze(true); });
  await sleep(400);
  await page.evaluate(() => { const s = window.__knotGf.stats; s.chanGwDiff.length = 0; s.chanGwXSame.length = 0; });
  const b0 = await page.evaluate(() => window.__knotGf.stats.chanBuilds);
  await page.evaluate(() => { window.__knotGfOpts.chan = false; window.__knotGf.redraw(); });
  await sleep(500);
  await page.evaluate(() => { delete window.__knotGfOpts.chan; window.__knotGf.redraw(); });
  await waitFor(page, (b) => window.__knotGf.stats.chanBuilds > b, b0, 5000);
  await sleep(500);
  const frozen = await read(page);
  console.log("frozen mid-drag:", JSON.stringify(frozen));
  if (!(frozen.checked > 0) || frozen.nonzero > 0) bad = true;
  await page.touchscreen.touchEnd();
  await page.evaluate(async () => { await window.__knotPhysFreeze(false); });
} catch (e) {
  console.log("ERROR", e?.message ?? e); bad = true;
} finally {
  await browser.close();
}
console.log(`CHECK gw_verify: ${bad ? "FAIL" : "pass"}`);
process.exit(bad ? 1 : 0);

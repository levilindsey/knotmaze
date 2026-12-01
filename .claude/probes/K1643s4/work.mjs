// K1643 s5: the gap window's inputs in a drag, channel on vs off: chains, sample counts, crossings, arc spacing.
// One page per run: load, rest, a 6 s touch drag; read them at rest and three times in the drag.
//   node work.mjs <base url> <link> [gfOptsJSON={}]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [, , base, link, optsArg] = process.argv;
const gfOpts = optsArg === "off" ? { chan: false } : JSON.parse(optsArg ?? "{}");
const profileDir = process.env.PROFILE ?? join(import.meta.dirname, "out", `prof-work-${process.pid}`);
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
const BENCH = () => {
  const r = window.__knotRenderer(); const s = r.chainSamples; let cnt = 0, len = 0;
  for (const x of s) if (x) { cnt += x.count; len += x.totalLength; }
  return { n: s.length, cnt, len: +len.toFixed(2), xs: r.ps.crossings.length, chan: window.__knotGf.stats.chan, upd: r.updateCount };
};try {
  const page = await browser.newPage();
  await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((o) => { globalThis.__knotGfOpts = o; }, gfOpts);
  await page.goto(`${base}/?${link}`, { waitUntil: "load", timeout: 60000 });
  await page.bringToFront();
  await waitFor(page, () => (window.__knotGf?.stats.switchedMs ?? -1) >= 0, undefined, 240000);
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) { const p = await page.evaluate(() => window.__knotPerf?.(1)); if (p && p.asleep && p.state !== "loading") break; await sleep(200); }
  await sleep(800);
  console.log("rest", JSON.stringify(await page.evaluate(BENCH)));
  const [x0, y0, x1, y1] = [150, 330, 265, 455];
  await page.touchscreen.touchStart(x0, y0);
  const out = [];
  for (let i = 1; i <= 120; i++) {
    const u = i / 120; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50);
    if (i === 40 || i === 80 || i === 110) out.push(await page.evaluate(BENCH));
  }
  await page.touchscreen.touchEnd();
  console.log("drag", JSON.stringify(out));
} finally {
  await browser.close();
}

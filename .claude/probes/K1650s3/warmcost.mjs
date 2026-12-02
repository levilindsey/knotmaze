// K1650 s3 part 1: what WinBanner.warm() costs where it runs (at idle after the load), and whether it lands in a
// long frame. One headed Chrome per load (a throwaway profile copied from a warmed one when PROFILE_SRC is set).
//   node warmcost.mjs <base> <query> <out.json> [loads=3]
// In-page: getBoundingClientRect on the warm's hidden .km-banner sample is timed (that call is the forced layout
// that shapes the banner's fonts); LoAF entries (>50 ms frames) and long tasks are recorded from navigation.
import puppeteer from "puppeteer-core";
import { writeFileSync, rmSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { dirname } from "node:path";

const [, , base, query, outFile, loadsArg = "3"] = process.argv;
const E = process.env;
const vp = { width: 1600, height: 900 };
mkdirSync(dirname(outFile), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INIT = () => {
  const W = (window.__wc = { warm: [], loaf: [], lt: [] });
  const gbcr = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    const hit = this.classList?.contains("km-banner") && this.style?.visibility === "hidden";
    const t0 = performance.now(); const r = gbcr.call(this);
    if (hit) W.warm.push({ at: +t0.toFixed(1), ms: +(performance.now() - t0).toFixed(2) });
    return r;
  };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) W.loaf.push({ st: +e.startTime.toFixed(1), dur: +e.duration.toFixed(1), blk: +e.blockingDuration.toFixed(1),
      forced: +(e.scripts ?? []).reduce((s, x) => s + (x.forcedStyleAndLayoutDuration ?? 0), 0).toFixed(1) }); })
      .observe({ type: "long-animation-frame", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) W.lt.push({ st: +e.startTime.toFixed(1), dur: +e.duration.toFixed(1) }); })
      .observe({ type: "longtask", buffered: true });
  } catch {}
};
const args = ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${vp.width + 120},${vp.height + 160}`,
  "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
const out = { base, query, loads: [] };
for (let k = 0; k < +loadsArg; k++) {
  const prof = `${dirname(outFile)}/wc_tmp_${Date.now()}`;
  if (E.PROFILE_SRC && existsSync(E.PROFILE_SRC)) cpSync(E.PROFILE_SRC, prof, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
    defaultViewport: { ...vp, deviceScaleFactor: 1 }, protocolTimeout: 300000, args });
  try {
    const page = await browser.newPage();
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
    await page.evaluateOnNewDocument(INIT);
    await page.goto(`${base}/?${query}`, { waitUntil: "load" });
    let r = null;
    for (let i = 0; i < 120; i++) { await sleep(500); r = await page.evaluate(() => window.__wc.warm.length); if (r > 0) break; }
    await sleep(3000);
    const res = await page.evaluate(() => {
      const W = window.__wc; const w = W.warm[0];
      const near = (a) => w ? a.filter((e) => e.st <= w.at && e.st + e.dur >= w.at) : [];
      return { warm: W.warm, loafAtWarm: near(W.loaf), ltAtWarm: near(W.lt), state: window.__knotPerf?.(1)?.state ?? null };
    });
    out.loads.push(res); console.log(k, JSON.stringify(res));
  } catch (e) { out.loads.push({ error: String(e) }); console.log(k, "ERROR", String(e)); }
  finally { await browser.close(); try { rmSync(prof, { recursive: true, force: true }); } catch {} }
}
writeFileSync(outFile, JSON.stringify(out, null, 1));

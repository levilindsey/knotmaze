// K1643 s7: with no physics worker, gf takes the posted path (the channel never opens). Three loads of A_4 (rp=gf,
// am=instant, phone viewport), each waits for gf's switch, then a 1.2 s drag:
//   default  - the physics worker: the channel opens (the control);
//   phw0     - &phw=0: in-thread physics, gfPort null, so posted builds only;
//   blocked  - the physics worker's script request aborted: the worker cannot start, the host falls back in-thread.
// Prints per case the host kind / reason and gf's chan, chanOpens, chanBuilds, rebuilds over the drag. Exit 1 when a
// fallback case opened the channel or built nothing, or the control did not open it.
//   node s7_fallback.mjs <base url> [link=4.FGH1HtvQeDjm6e4BII&xp=off]
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , base, linkArg] = process.argv;
const link = linkArg ?? "4.FGH1HtvQeDjm6e4BII&xp=off";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = false;
for (const kase of ["default", "phw0", "blocked"]) {
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false,
    userDataDir: process.env.PROFILE ?? join(tmpdir(), `k1643s7-fb-${process.pid}`),
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=520,900",
      "--disable-gpu-watchdog",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const blocked = [];
    if (kase === "blocked") {
      await page.setRequestInterception(true);
      page.on("request", (req) => { if (/physics_worker/.test(req.url())) { blocked.push(req.url()); req.abort(); } else req.continue(); });
    }
    const warns = [];
    page.on("console", (m) => { if (/physics worker off/.test(m.text())) warns.push(m.text()); });
    await page.goto(`${base}/?${link}&am=instant&snd=none&rp=gf&gfh=1${kase === "phw0" ? "&phw=0" : ""}`, { waitUntil: "load", timeout: 60000 });
    await page.bringToFront();
    const t0 = Date.now();
    let sw = false;
    while (Date.now() - t0 < 240000) {
      sw = await page.evaluate(() => (window.__knotGf?.stats.switchedMs ?? -1) >= 0).catch(() => false);
      if (sw) break;
      await sleep(300);
    }
    await sleep(1500);
    const read = () => page.evaluate(() => {
      const s = window.__knotGf.stats, p = window.__knotPerf?.(1);
      return { kind: p?.host?.kind, chan: s.chan, chanOpens: s.chanOpens, chanBuilds: s.chanBuilds, rebuilds: s.rebuilds };
    });
    const a = await read();
    const [x0, y0, x1, y1] = [150, 330, 265, 455];
    await page.touchscreen.touchStart(x0, y0);
    for (let i = 1; i <= 24; i++) { const u = i / 60; await page.touchscreen.touchMove(x0 + (x1 - x0) * u, y0 + (y1 - y0) * Math.sin(u * Math.PI)); await sleep(50); }
    const b = await read();
    await page.touchscreen.touchEnd();
    const drag = { chanBuilds: b.chanBuilds - a.chanBuilds, rebuilds: b.rebuilds - a.rebuilds };
    console.log(`${kase}: switched ${sw} after ${((Date.now() - t0) / 1000).toFixed(1)} s | host ${b.kind} | chan "${b.chan}" opens ${b.chanOpens} | drag: chanBuilds ${drag.chanBuilds} rebuilds ${drag.rebuilds}` +
      (blocked.length ? ` | aborted ${blocked.length} worker request(s)` : "") + (warns.length ? ` | "${warns[0]}"` : ""));
    if (kase === "default") { if (!(b.kind === "worker" && b.chanOpens > 0 && drag.chanBuilds > 0)) bad = true; }
    else if (!(sw && b.kind === "in-thread" && b.chanOpens === 0 && b.chanBuilds === 0 && drag.rebuilds > 0)) bad = true;
  } catch (e) {
    console.log(`${kase}: ERROR ${e?.message ?? e}`); bad = true;
  } finally {
    await browser.close();
  }
}
console.log(`CHECK fallback: ${bad ? "FAIL" : "pass"}`);
process.exit(bad ? 1 : 0);

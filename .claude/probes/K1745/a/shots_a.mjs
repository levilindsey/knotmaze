// K1745 a: scripts/diag_screenshot.mjs's capture (headed, hardware GPU, real time, 1600x900 at DSF 1.5, its facts:
// stamp, sim/wall, frames) on ONE kept profile, for several links in turn, each waiting for gf's first pass
// (`__knotGf.stats.passes > 0`) and the loader gone before its settle, so a shot is gf's look and never the hold.
// diag_screenshot.mjs itself makes a fresh profile per run, where gf's cold compile outlasts any fixed settle.
//   node shots_a.mjs <outDir> <profileDir> <base> <name=query> [<name=query>...]   (env SETTLE_MS, default 12000)
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , outDir, profileDir, base, ...pairs] = process.argv;
const SETTLE = +(process.env.SETTLE_MS ?? 12000);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const all = [];
for (const pr of pairs) {
  const [name, q] = pr.split(/=(.*)/s);
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
  await page.evaluateOnNewDocument(() => {
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    const t = []; window.__diagFrames = t; const loop = (now) => { t.push(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    window.__k1745lost = 0;
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) {
      if (!this.__k1745h && this.isConnected) { this.__k1745h = 1; this.addEventListener("webglcontextlost", () => window.__k1745lost++); }
      return gc.apply(this, a);
    };
  });
  const t0 = Date.now();
  await page.goto(`${base}/${q}`, { waitUntil: "load", timeout: 120000 });
  await page.bringToFront();
  let gfAt = -1;
  for (;;) {
    const s = await page.evaluate(() => {
      const ld = document.getElementById("knot-loading");
      const up = !!ld && getComputedStyle(ld).display !== "none" && +getComputedStyle(ld).opacity > 0;
      return { p: globalThis.__knotGf?.stats?.passes ?? 0, up };
    });
    if (s.p > 0 && !s.up) { gfAt = (Date.now() - t0) / 1000; break; }
    if (Date.now() - t0 > 240000) break;
    await sleep(100);
  }
  await sleep(SETTLE);
  const facts = await page.evaluate(() => {
    const stamp = [...document.querySelectorAll("div")].map((d) => d.textContent ?? "").find((t) => /^P\d/.test(t)) ?? "STAMP MISSING";
    const r = window.__knotRenderer?.();
    const t = window.__diagFrames ?? []; const d = [];
    for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]);
    d.sort((a, b) => a - b);
    const g = globalThis.__knotGf?.stats ?? {};
    return {
      stamp: stamp.slice(0, 220), frameMedian: d.length ? +d[d.length >> 1].toFixed(1) : null, idle: window.__knotLoop?.()?.stopped === true,
      ribbon: r ? `root ${r.root.visible ? 1 : 0} kids ${r.root.children.slice(0, 2).map((c) => (c.visible ? 1 : 0)).join("")} lean ${r.lean}` : "none",
      gf: { passes: g.passes, fallback: g.fallback ?? "", worker: g.worker, compileWorker: g.compileWorker }, lost: window.__k1745lost,
    };
  });
  await page.screenshot({ path: join(outDir, `${name}.png`) });
  const rec = { name, q, gfAt, facts, errs };
  all.push(rec);
  console.log(`${name} gf+loaderOff ${gfAt}s | ${facts.ribbon} | passes ${facts.gf.passes} fb '${facts.gf.fallback}' lost ${facts.lost} | frame ${facts.frameMedian}ms idle ${facts.idle} | errs ${errs.length} | ${facts.stamp.replace(/\s+/g, " ").slice(0, 150)}`);
  await page.close();
}
writeFileSync(join(outDir, "shots.json"), JSON.stringify(all, null, 1));
await browser.close();

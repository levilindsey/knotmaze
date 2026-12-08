// K1709: a settled golden picture at x1 and an x3 crop around one WORLD point, from ONE load.
// Launch and viewport are scripts/diag_screenshot.mjs's (headed, hardware GPU, off-screen, throwaway
// profile, real time, 1600x900 at dsf 1.5); it waits settleMs, then up to 30 s more for sleep and a
// still view, then shoots. The crop maps the world point through this page's own view (root x, y, s).
//   node .claude/probes/K1709/gshot.mjs <url> <outPrefix> <worldX> <worldY> [settleMs=12000]
// Writes <outPrefix>_x1.png, <outPrefix>_x3.png, <outPrefix>.json (stamp, asleep, sim, view, crop).
import puppeteer from "puppeteer-core";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , url, prefix, wxA, wyA, settleA] = process.argv;
const wx = +wxA, wy = +wyA, settleMs = +(settleA ?? 12000);
const profileDir = join(tmpdir(), `k1709-gshot-profile-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: false,
  userDataDir: profileDir,
  args: [
    "--use-angle=d3d11", "--no-first-run", "--no-default-browser-check",
    "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
  ],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.5 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.evaluateOnNewDocument(() => {
    window.addEventListener("load", () => {
      for (const c of document.querySelectorAll("canvas")) c.addEventListener("webglcontextlost", () => { window.__k1709Lost = (window.__k1709Lost ?? 0) + 1; });
    });
  });
  await page.goto(url, { waitUntil: "load", timeout: 30000 });
  await page.bringToFront();
  await sleep(settleMs);
  const t0 = Date.now();
  let still = 0, last = "", asleep = false;
  while (Date.now() - t0 < 30000) {
    const s = await page.evaluate(() => {
      const v = window.__knotView?.();
      return { asleep: window.__knotPerf?.(1)?.asleep ?? false, v: v ? `${v.x}|${v.y}|${v.s}` : "" };
    });
    asleep = s.asleep;
    still = s.v === last ? still + 1 : 0; last = s.v;
    if (asleep && still >= 5) break;
    await sleep(200);
  }
  const facts = await page.evaluate(() => {
    const divs = [...document.querySelectorAll("div")].map((d) => d.textContent ?? "");
    const stamp = divs.find((t) => /^P\d/.test(t)) ?? "STAMP MISSING";
    const v = window.__knotView();
    return { stamp, view: { x: v.x, y: v.y, s: v.s }, perf: window.__knotPerf?.(1) ?? null, lost: window.__k1709Lost ?? 0, kind: window.__knotPerf?.(1)?.kind };
  });
  const sx = wx * facts.view.s + facts.view.x, sy = wy * facts.view.s + facts.view.y;
  const W = 260, H = 170;
  const clip = { x: Math.max(0, Math.round(sx - W / 2)), y: Math.max(0, Math.round(sy - H / 2)), width: W, height: H, scale: 3 };
  await page.screenshot({ path: `${prefix}_x1.png` });
  await page.screenshot({ path: `${prefix}_x3.png`, clip });
  // s2b: env PTS="x,y;x,y" shoots more x3 crops from the same load: <prefix>_p<k>_x3.png.
  const extra = (process.env.PTS ?? "").split(";").filter((t) => t.includes(",")).map((t) => t.split(",").map(Number));
  for (let k = 0; k < extra.length; k++) {
    const ex = extra[k][0] * facts.view.s + facts.view.x, ey = extra[k][1] * facts.view.s + facts.view.y;
    await page.screenshot({ path: `${prefix}_p${k + 1}_x3.png`, clip: { x: Math.max(0, Math.round(ex - W / 2)), y: Math.max(0, Math.round(ey - H / 2)), width: W, height: H, scale: 3 } });
  }
  const out = { url, asleep, still, stamp: facts.stamp, view: facts.view, sim: facts.perf?.simTime ?? null, kind: facts.kind, lost: facts.lost, world: [wx, wy], screen: [Math.round(sx), Math.round(sy)], clip, errors };
  writeFileSync(`${prefix}.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ prefix, asleep, still, stamp: facts.stamp.slice(0, 80), screen: out.screen, lost: facts.lost, errors: errors.length }));
} finally {
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* the profile can stay locked a moment */ }
}

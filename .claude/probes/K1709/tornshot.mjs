// K1709 s3b: x3 crops of a Node rest state's torn crossings, drawn by the real page. Loads <url> (an in-thread
// link, `&phw=0`, of the same scene torn.ts built), waits for sleep, freezes the physics, writes torn.ts's
// DUMPTO state into __knotPS() (positions, prev, zPos, each pass's ctrl and displayF), lets one render pass
// run, checks the page's own crossing separations against the dump, then shoots x1 and an x3 crop around
// each torn crossing's world point. Launch as gshot.mjs (headed, hardware GPU, off-screen, throwaway profile).
//   node .claude/probes/K1709/tornshot.mjs <url> <dump.json> <outPrefix> [settleMs=8000]
// Writes <outPrefix>_x1.png, <outPrefix>_X<c>_x3.png per torn crossing, <outPrefix>.json.
import puppeteer from "puppeteer-core";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , url, dumpPath, prefix, settleA] = process.argv;
const settleMs = +(settleA ?? 8000);
const dump = JSON.parse(readFileSync(dumpPath, "utf8"));
const profileDir = join(tmpdir(), `k1709-tornshot-profile-${process.pid}`);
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
  const inj = await page.evaluate(async (d) => {
    await window.__knotPhysFreeze(true);
    const ps = window.__knotPS();
    if (ps.particleCount !== d.n || ps.crossings.length !== d.crossings) {
      return { err: `scene ${ps.particleCount}/${ps.crossings.length} vs dump ${d.n}/${d.crossings}` };
    }
    ps.positions.set(d.positions);
    ps.prev.set(d.prev);
    ps.zPos.set(d.zPos);
    ps.crossings.forEach((X, k) => {
      X.over.ctrl = d.passes[k * 4];
      if (d.passes[k * 4 + 1] !== null) X.over.displayF = d.passes[k * 4 + 1];
      X.under.ctrl = d.passes[k * 4 + 2];
      if (d.passes[k * 4 + 3] !== null) X.under.displayF = d.passes[k * 4 + 3];
    });
    await window.__knotPhysFreeze(true);
    for (let k = 0; k < 6; k++) await new Promise((r) => requestAnimationFrame(r));
    const ph = window.__knotPhys();
    return { ok: true, seps: d.torn.map((t) => ({ c: t.c, dump: t.d, page: +ph.crossings[t.c].sep.toFixed(3) })) };
  }, dump);
  if (inj.err) throw new Error(inj.err);
  await sleep(500);
  const facts = await page.evaluate(() => {
    const divs = [...document.querySelectorAll("div")].map((d) => d.textContent ?? "");
    const stamp = divs.find((t) => /^P\d/.test(t)) ?? "STAMP MISSING";
    const v = window.__knotView();
    return { stamp, view: { x: v.x, y: v.y, s: v.s } };
  });
  await page.screenshot({ path: `${prefix}_x1.png` });
  const W = 200, H = 130;
  const crops = [];
  for (const t of dump.torn) {
    const sx = t.x * facts.view.s + facts.view.x, sy = t.y * facts.view.s + facts.view.y;
    const clip = { x: Math.max(0, Math.round(sx - W / 2)), y: Math.max(0, Math.round(sy - H / 2)), width: W, height: H, scale: 3 };
    await page.screenshot({ path: `${prefix}_X${t.c}_x3.png`, clip });
    crops.push({ c: t.c, d: t.d, world: [t.x, t.y], screen: [Math.round(sx), Math.round(sy)] });
  }
  const out = { url, dump: dumpPath, asleep, still, stamp: facts.stamp, view: facts.view, seps: inj.seps, crops, errors };
  writeFileSync(`${prefix}.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ prefix, asleep, stamp: facts.stamp.slice(0, 60), seps: inj.seps, errors: errors.length }));
} finally {
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* the profile can stay locked a moment */ }
}

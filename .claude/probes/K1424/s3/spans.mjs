// K1424 s1 (copied to s2): per route junction, its arms and the declared gold (spans, caps) on their chains near the joint.
//   node spans.mjs <origin> <maze> <out.json> [moves]
// Same walk as cap.mjs (today's renderer). Not pixel-exact; still hold the perf lock beside captures.
import puppeteer from "puppeteer-core";
import { join } from "node:path";
import { writeFileSync, rmSync } from "node:fs";

const [, , origin, maze, outp, movesArg] = process.argv;
const MAZES = {
  s7: "7&am=instant&mt=hunter&snd=none&fw=0&phw=0&pr=0&bgs=0",
  A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none&fw=0&phw=0&pr=0&bgs=0",
  L: "3.FCBQ1H6L4-6NPbeg8HHN09w&xp=off&am=instant&snd=none&fw=0&phw=0&pr=0&bgs=0",
};
const moves = movesArg === undefined ? 8 : Number(movesArg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profileDir = join(process.env.TEMP, `k1424s3-prof-spans-${process.pid}`);
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1240,960",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
let out = {};
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
  await page.goto(`${origin}/?${MAZES[maze]}`, { waitUntil: "load", timeout: 60000 });
  for (let i = 0; i < 120; i++) {
    const ok = await page.evaluate(() => { const p = window.__knotPerf?.(); return !!(p && p.state !== "loading" && p.asleep === true); }).catch(() => false);
    if (ok) break;
    await sleep(1000);
  }
  await page.evaluate(() => window.__knotLoop?.({ continuous: true }));
  for (let i = 0; i < moves; i++) {
    const ok = await page.evaluate(() => {
      const f = window.__knotFabric();
      if (f.solved || !f.choices.length) return false;
      const c = [...f.choices].sort((a, b) => a.cost - b.cost || a.edge - b.edge)[0];
      return window.__knotTurnMove(c.edge);
    });
    if (!ok) break;
    await page.waitForFunction(() => !window.__knotFabric().animating, { timeout: 30000, polling: 50 });
    await sleep(150);
  }
  await sleep(1500);
  out = await page.evaluate(() => {
    const r = window.__knotRenderer();
    const ps = r.paintState;
    const res = [];
    for (const [ji, list] of r.routesByJn) {
      const arms = r.junctionArms[ji].arms.map((a) => {
        const smp = r.chainSamples[a.chain];
        const cal = smp.controlArcLengths;
        const sp = ps.paintSpans.filter((s) => s.chain === a.chain).map((s) => [s.c0, s.c1, s.p0 ?? 1, s.p1 ?? 1]);
        const cp = ps.paintCaps.filter((c) => c.chain === a.chain && Math.abs(c.ctrl - a.slot) < 3).map((c) => [c.ctrl, c.radius, c.p ?? 1]);
        return { chain: a.chain, slot: a.slot, dir: a.dir, nCtrl: cal.length, spans: sp, caps: cp, routed: ps.routedArms.has(a.chain + ":" + a.slot) };
      });
      res.push({ ji, routes: list.map((x) => ({ a: `${x.a.chain}:${x.a.slot}:${x.a.dir}`, b: x.b ? `${x.b.chain}:${x.b.slot}:${x.b.dir}` : null })), arms, full: ps.fullJn.has(ji) });
    }
    return { res, tw: r.style.threadWidth };
  });
} finally {
  await browser.close();
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
writeFileSync(outp, JSON.stringify(out, null, 1));
console.log(`wrote ${outp} jn ${out.res?.length}`);

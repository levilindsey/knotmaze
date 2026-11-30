// K1653 s1: which of the refresh stamp's parts differs at the update() after a note (why a skip did not happen).
// sites.mjs's load and freeze, then one note's sequence with the stamp compared after each step.
//   node skipwhy.mjs <base> <profileDir> <query>   env: SIMT FLOW DT
import puppeteer from "puppeteer-core";
import { alignFreezeParity } from "../freeze_parity.mjs";

const [, , base, profileDir, query] = process.argv;
const E = process.env;
const SIMT = +(E.SIMT ?? 20), DT = +(E.DT ?? 1 / 30), FLOW = E.FLOW === undefined ? null : +E.FLOW;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: false,
  userDataDir: profileDir,
  protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    "--window-size=1660,1060", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    window.__knotLoopMode = "continuous";
    try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${base}/?${query}&phw=0&snd=none&prp=off`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: 300000, polling: 300 });
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); window.__knotPinClocks(100); }, SIMT);
  const res = await page.evaluate((o) => {
    const R = window.__knotRenderer();
    const why = () => {
      const d = [];
      if (!R.freshValid) d.push("invalid");
      if (!R.lean) d.push("notLean");
      if (R.fxLive) d.push("fxLive");
      if (R.explorePieces !== null) d.push("explorePieces");
      if (R.exploreUpdatePending) d.push("exploreUpdatePending");
      const rf = R.revealFx;
      if (rf.revealOn) d.push("revealOn");
      if (rf.revealWas) d.push("revealWas");
      if (rf.revealAnim !== null && !rf.revealAnim.done) d.push("revealAnim");
      const now = new Float64Array(15); R.freshNums(now);
      for (let i = 0; i < 15; i++) if (!Object.is(now[i], R.freshNum[i])) d.push(`num${i}:${R.freshNum[i]}->${now[i]}`);
      const objs = R.freshObjs();
      for (let i = 0; i < objs.length; i++) if (objs[i] !== R.freshObj[i]) d.push(`obj${i}${i >= 6 ? ":" + Object.keys(R.style)[i - 6] : ""}`);
      const em = R.freshEmRows();
      let emd = em.length !== R.freshEm.length ? 1 : 0;
      for (let i = 0; i < em.length && !emd; i++) if (!Object.is(em[i], R.freshEm[i])) emd = 1;
      if (emd) d.push("emergent");
      const p = R.ps.positions; let pd = 0;
      for (let i = 0; i < p.length; i++) if (p[i] !== R.freshPos[i]) pd++;
      if (pd) d.push(`pos${pd}`);
      return d.join(",") || "SKIP";
    };
    if (o.FLOW !== null) R.flowStrength = o.FLOW;
    R.flowTime = 100; R.update();
    const out = [];
    for (let f = 0; f < 3; f++) {
      R.flowTime = 100 + (f + 1) * o.DT;
      const test = R.pluckSiteTester();
      out.push(`f${f} after tester: ${why()}`);
      let pick = null;
      for (let c = 0; c < R.ps.chains.length && !pick; c++) for (let k = 0; k < R.ps.chains[c].length && !pick; k += 0.5) if (test(c, k)) pick = [c, k];
      window.__knotPluck(pick[0], pick[1], { side: 1, gain: 1 });
      out.push(`f${f} after pluck: ${why()}`);
      R.tickPlucks(o.DT);
      out.push(`f${f} after tick: ${why()}`);
      const s0 = R.leanSkips; R.update();
      out.push(`f${f} update skipped ${R.leanSkips - s0}`);
    }
    return out;
  }, { FLOW, DT });
  console.log(res.join("\n"));
} finally {
  await browser.close();
}

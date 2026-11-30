// K1653 s1: why the skip does not fire in the LIVE frame loop (the A B A B pages read leanSkips 0 while the
// scripted sites.mjs run skipped 20 of 20). Wraps update(): when a note's stamp is still valid at update()'s
// entry, records which stamp part differs (skipwhy.mjs's why()). The song plays (no snd=none).
//   node livewhy.mjs <base> <profileDir> <query> [seconds=12]
import puppeteer from "puppeteer-core";

const [, , base, profileDir, query, secs] = process.argv;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: false,
  userDataDir: profileDir,
  protocolTimeout: 600000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    "--window-size=1660,1060", "--disable-features=CalculateNativeWinOcclusion",
    "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 600000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 600000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 300000, polling: 300 });
  await page.evaluate(() => {
    const R = window.__knotRenderer();
    const why = () => {
      const d = [];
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
      for (let i = 0; i < objs.length; i++) if (objs[i] !== R.freshObj[i]) d.push(`obj${i}${i >= 9 ? ":" + Object.keys(R.style)[i - 9] : ""}`);
      const em = R.freshEmRows();
      let emd = em.length !== R.freshEm.length ? 1 : 0;
      for (let i = 0; i < em.length && !emd; i++) if (!Object.is(em[i], R.freshEm[i])) emd = 1;
      if (emd) d.push("emergent");
      const p = R.ps.positions; let pd = 0;
      for (let i = 0; i < p.length; i++) if (p[i] !== R.freshPos[i]) pd++;
      if (pd) d.push(`pos${pd}`);
      return d.join(",") || "MATCH";
    };
    window.__lw = { valid: 0, skips0: R.leanSkips, list: [] };
    const orig = R.update.bind(R);
    R.update = function (...a) {
      if (R.freshValid) { window.__lw.valid++; if (window.__lw.list.length < 12) window.__lw.list.push(why()); }
      return orig(...a);
    };
  });
  await new Promise((r) => setTimeout(r, (+secs || 12) * 1000));
  const out = await page.evaluate(() => {
    const R = window.__knotRenderer();
    return { valid: window.__lw.valid, skips: R.leanSkips - window.__lw.skips0, plucks: window.__knotPerf?.()?.plucks,
      host: window.__knotPerf?.()?.kind, list: window.__lw.list };
  });
  console.log(JSON.stringify(out, null, 1));
} finally {
  await browser.close();
}

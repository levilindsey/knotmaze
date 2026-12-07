// K1139 light-on stage 2: which pulse declaration moved pulseShift during a load (no move).
// Needs the TEMP trace in paint_state.matchPulseRows (globalThis.__k1139Trace) - a dev server build.
//   node votes.mjs <base> <link A_4|L> <today|gf> <out.json>
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , BASE, LINK, MODE, OUT] = process.argv;
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1", L: "3.FCBQ1H6L4-6NPbeg8HHN09w&am=instant" };
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false,
  userDataDir: join(process.env.TEMP, `k1139lo-votes-${Date.now()}`), protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--window-position=2200,50", "--window-size=1620,950",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { globalThis.__k1139Trace = []; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  const url = `${BASE}/?${LINKQ[LINK]}&prp=off&phw=0&fw=0&bg=none&snd=none` + (MODE === "gf" ? "&rp=gf&gfh=1" : "");
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 300000, polling: 300 });
  const res = await page.evaluate(async () => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(20);
    await new Promise((r) => setTimeout(r, 1500));
    const tr = globalThis.__k1139Trace;
    const ps = window.__knotRenderer().paintState;
    return { n: tr.length, shift: ps.pulseShift, head: window.__knotFabric?.().head, trace: tr };
  });
  writeFileSync(OUT, JSON.stringify(res, null, 1));
  const moved = res.trace.map((t, i) => ({ i, ...t })).filter((t) => Math.abs(t.after - t.before) > 1e-9);
  console.log(`declarations ${res.n} shift-changing ${moved.length} final shift ${res.shift} head ${res.head}`);
  for (const t of moved.slice(0, 6)) {
    console.log(`#${t.i} clock ${t.clock.toFixed(3)} ${t.before.toFixed(4)} -> ${t.after.toFixed(4)}`);
    console.log(`  old: ${t.old.slice(0, 400)}`);
    console.log(`  new: ${t.next.slice(0, 400)}`);
    console.log(`  at: ${t.stack.slice(0, 400)}`);
  }
} finally { await browser.close(); }

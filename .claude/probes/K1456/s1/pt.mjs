// K1456 S1c: interleaved gf pass-time A/B at rest (call under scripts/perf_lock.ps1).
// One Chrome, one throwaway profile. Warm: every build x look loaded once (discarded). Then REPS rounds; each
// round loads every build once per look, the build order flipping each round (ABBA). Each load: stills_tlk's
// rest recipe (fw=0, frozen at SIMT, clocks pinned, view still), then __knotGfOpts.redraw so every frame is a
// full pass; collects N passes of __knotGf.gpuMs and prints min / median / p90.
//   node pt.mjs <outDir> <profileDir> m=http://localhost:5970 b=http://localhost:5971
//     env LINK=A_4  LOOKS=fill,border  REPS=4  N=90  SIMT=20  DSF=2  WARM=1
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: pt.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 20), DSF = +(process.env.DSF ?? 2), N = +(process.env.N ?? 90), REPS = +(process.env.REPS ?? 4);
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1", L: "3.FCBQ1H6L4-6NPbeg8HHN09w&am=instant", D_1: "1&xp=off&am=instant&gfh=1&tlk=border" };
const LINK = process.env.LINK ?? "A_4";
const LOOKS = (process.env.LOOKS ?? "fill,border").split(",").filter(Boolean);
mkdirSync(outDir, { recursive: true });
const csv = join(outDir, "pt.csv");
writeFileSync(csv, "phase,round,look,tag,min,med,p90,mean,n,view,stamp\n");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
async function load(b, look, phase, round) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[${b.tag} ${look}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const lq = LINKQ[LINK].replace(/&tlk=\w+/, "") + "&tlk=" + look;
  const url = `${b.base}/?${lq}&prp=off&phw=0&fw=0&bg=none&snd=none&rp=gf&gfh=1`;
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 900000 });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 });
  const tReady = Date.now() - t0;
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  }, SIMT);
  await sleep(2500);
  const view = await waitViewStill(page);
  const n0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.gpuMs.length; });
  // skip the first 10 passes after redraw turns on, then take N
  await page.waitForFunction((c, n) => globalThis.__knotGf.gpuMs.length >= c + 10 + n, { timeout: 300000, polling: 100 }, n0, N);
  const info = await page.evaluate((c, n) => {
    const g = globalThis.__knotGf.gpuMs; const v = g.slice(c + 10, c + 10 + n);
    globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: false };
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    return { v, stamp: stamp?.slice(0, 60) ?? "" };
  }, n0, N);
  await page.close();
  const v = info.v.filter((x) => Number.isFinite(x));
  const r = { min: Math.min(...v), med: q(v, 0.5), p90: q(v, 0.9), mean: v.reduce((a, x) => a + x, 0) / v.length, n: v.length };
  const vs = view ? `${view.x}/${view.y}/${view.s}` : "none";
  appendFileSync(csv, `${phase},${round},${look},${b.tag},${r.min.toFixed(3)},${r.med.toFixed(3)},${r.p90.toFixed(3)},${r.mean.toFixed(3)},${r.n},${vs},"${info.stamp.replace(/"/g, "'")}"\n`);
  console.log(`${phase} r${round} ${look} ${b.tag}: min ${r.min.toFixed(2)} med ${r.med.toFixed(2)} p90 ${r.p90.toFixed(2)} mean ${r.mean.toFixed(2)} n ${r.n} ready ${(tReady / 1000).toFixed(1)}s view ${vs}`);
  writeFileSync(join(outDir, `${phase}_r${round}_${look}_${b.tag}.json`), JSON.stringify({ url, view, stamp: info.stamp, v }));
}
try {
  if ((process.env.WARM ?? "1") === "1") for (const look of LOOKS) for (const b of B) await load(b, look, "warm", 0);
  for (let r = 1; r <= REPS; r++) {
    const order = r % 2 ? B : [...B].reverse();
    for (const look of LOOKS) for (const b of order) await load(b, look, "ab", r);
  }
} finally { await browser.close(); }

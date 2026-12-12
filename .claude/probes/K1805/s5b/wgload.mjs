// K1805 s5b item 4 probe: repeated WebGPU loads of one scene, as cap.mjs makes them (a new page, a preload navigation
// and the load navigation, both waiting for gf's first pass), recording per navigation what run1's L wg2 lacked: the
// console (every warning and error), __knotGfWg (fail, adapterAt, deviceAt, comps), __knotGfBackend and gf's passes.
// Chrome logs to <profile>/chrome_debug.log (--enable-logging --v=0), copied next to the results before the profile
// (the kit's own, by exact name) is deleted.
//   node wgload.mjs <base> <outDir> fresh|same <n> [label]
//     fresh: a new browser and profile per load (the app alone); same: one browser, n loads in a row (cap.mjs's case)
//   env SCENE=L  LIMIT=300 (s per wait)  DEADLINE=<epoch ms: start no load after it>  W=1200 H=800 DSF=2
import puppeteer from "puppeteer-core";
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const [, , base, outDir, mode, nArg, label = mode] = process.argv;
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", D_1: "1&tlk=border", daily: "daily=1" };
const SCENE = process.env.SCENE ?? "L", LIMIT = 1000 * +(process.env.LIMIT ?? 300), DEADLINE = +(process.env.DEADLINE ?? Infinity);
const W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800), DSF = +(process.env.DSF ?? 2), N = +nArg;
mkdirSync(outDir, { recursive: true });
const T0 = Date.now();
const logF = join(outDir, `${label}.log`);
const say = (m) => { const l = `${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`; console.log(l); appendFileSync(logF, l + "\n"); };
const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, "");
const profOf = (i) => join(tmpdir(), `gfsame-k1805s5b-wgload-${label}-${stamp}${mode === "fresh" ? `-${i}` : ""}`);
const launch = (prof) => puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    "--enable-logging", "--v=0"],
});
const state = (page) => page.evaluate(() => {
  const w = globalThis.__knotGfWg;
  return { backend: globalThis.__knotGfBackend ?? null, passes: globalThis.__knotGf?.stats?.passes ?? null, fail: w?.fail ?? null,
    adapterAt: w?.adapterAt ?? null, deviceAt: w?.deviceAt ?? null, comps: w?.comps ?? null, wg: !!w, gpu: !!navigator.gpu };
}).catch((e) => ({ evalError: String(e).slice(0, 200) }));
async function nav(page, url, which) {
  const t = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: LIMIT });
  let ok = true;
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: LIMIT, polling: 300 }).catch(() => { ok = false; });
  const s = await state(page);
  const r = { which, ok, s: +((Date.now() - t) / 1000).toFixed(1), ...s };
  say(`  ${which}: ${JSON.stringify(r)}`);
  return r;
}
const results = [];
let browser = null, prof = null;
const finishBrowser = async (i) => {
  if (!browser) return;
  await browser.close().catch(() => {});
  browser = null;
  await new Promise((r) => setTimeout(r, 2000));
  const dl = join(prof, "chrome_debug.log");
  if (existsSync(dl)) copyFileSync(dl, join(outDir, `${label}_chrome_debug${mode === "fresh" ? `_${i}` : ""}.log`));
  try { rmSync(prof, { recursive: true, force: true }); } catch (e) { say(`profile ${prof} not deleted: ${e}`); }
};
try {
  for (let i = 1; i <= N; i++) {
    if (Date.now() > DEADLINE) { say(`deadline: load ${i} not started`); break; }
    if (!browser) { prof = profOf(i); browser = await launch(prof); say(`browser up, profile ${prof}`); }
    const page = await browser.newPage();
    const cons = [];
    page.on("console", (m) => { const t = m.text(); if (m.type() !== "log" || /WebGPU|K1805|gpu/i.test(t)) cons.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${m.type()} ${t.slice(0, 300)}`); });
    page.on("pageerror", (e) => cons.push(`${((Date.now() - T0) / 1000).toFixed(1)}s pageerror ${e.message.slice(0, 300)}`));
    await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
    await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
    // env SEQ=gl,gl,wgpu,...: load i's backend (gl = the plain link, as cap.mjs's gl tags); unset = every load wgpu
    const be = (process.env.SEQ ?? "").split(",")[i - 1] ?? "wgpu";
    const url = `${base}/?${LINKQ[SCENE]}&snd=none&phw=0&prp=off&fw=0${be === "gl" ? "" : "&gfb=wgpu"}`;
    say(`load ${i} (${mode}) ${url}`);
    const rec = { i, mode, navs: [] };
    try {
      rec.navs.push(await nav(page, url, "preload"));
      if (rec.navs[0].ok) rec.navs.push(await nav(page, url, "load"));
    } catch (e) { rec.err = String(e?.message ?? e).slice(0, 300); say(`  error ${rec.err}`); }
    rec.console = cons;
    for (const c of cons) say(`    console ${c}`);
    results.push(rec);
    writeFileSync(join(outDir, `${label}.json`), JSON.stringify(results, null, 1));
    await page.close().catch(() => {});
    if (mode === "fresh") await finishBrowser(i);
  }
} finally {
  await finishBrowser(N);
}
say(`done: ${results.length} loads; failed navs ${results.flatMap((r) => r.navs).filter((n) => !n.ok || n.fail).length}`);

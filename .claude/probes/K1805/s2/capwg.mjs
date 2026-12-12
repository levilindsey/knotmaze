// K1805 s2 (capwg.mjs): K1803's cap.mjs cut to its at-rest shot (`_pre`), for WebGPU against WebGL on ONE build: a tag
// ending in "wg" loads the link plus `&gfb=wgpu`, any other tag the plain link. Same load as cap.mjs (PRELOAD=1 takes the
// warm program on a second load, freeze at SIMT through the parity aligner, the intro waited out, clocks pinned, a
// bit-still view, three gf redraws), and the json also keeps the backend, __knotGfWg and the physics hash, so a pair is
// compared only at one state (hash) and one view (view_gate.mjs).
//   node capwg.mjs <outDir> <profileDir> <tag>=<base> [...]      env LINKS=A_4,D_1,L,daily  SIMT=40  W=1200 H=800 DSF=2  PRELOAD=1
// writes <outDir>/<link>_<tag>_pre.png + <link>_<tag>.json
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: capwg.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 40), DSF = +(process.env.DSF ?? 2), W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800);
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", D_1: "1&tlk=border", daily: "daily=1" };
const LINKS = (process.env.LINKS ?? "A_4").split(",").filter(Boolean);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
async function redraws(page) {
  for (let k = 0; k < 3; k++) {
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
    await sleep(600);
  }
}
async function shot(page, file) {
  await page.evaluate(() => { window.__knotRenderer().update(); });
  await redraws(page);
  await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) if (el.tagName !== "CANVAS" && !el.querySelector("canvas")) el.style.visibility = "hidden"; });
  await sleep(300);
  writeFileSync(file, await page.screenshot({ type: "png" }));
}
async function shoot(base, link, tag) {
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", (e) => { errs.push(e.message); console.log(`[${link} ${tag}] pageerror ${e.message}`); });
  page.on("console", (m) => { const t = m.text(); if (/K1805/.test(t) || m.type() === "error") console.log(`[${link} ${tag}] console.${m.type()} ${t.slice(0, 300)}`); });
  await page.evaluateOnNewDocument((clear) => { window.__knotLoopMode = "continuous"; try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} }, link === "daily");
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link]}&snd=none&phw=0&prp=off&fw=0${tag.endsWith("wg") ? "&gfb=wgpu" : ""}`;
  const t0 = Date.now(); const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${tag} ${link} ${m}`);
  if (process.env.PRELOAD === "1") {
    await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("preload loaded");
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("preload gf pass");
  }
  await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("loaded");
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("gf pass");
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); }, SIMT);
  await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
  const revealDoneAt = await page.evaluate(() => performance.now()); // the reveal seen done (200 ms poll), page clock
  await page.evaluate(() => {
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  });
  await sleep(2500);
  const still0 = await waitViewStill(page);
  const view0 = await page.evaluate(() => window.__knotView());
  await page.mouse.move(W - 2, H - 2);
  await shot(page, join(outDir, `${link}_${tag}_pre.png`));
  const info = await page.evaluate(async (dsf) => {
    const d = await window.__knotPhysDump({});
    const g = globalThis.__knotGf; const wg = globalThis.__knotGfWg ?? null;
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    return { hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), stamp: stamp?.slice(0, 90), backend: globalThis.__knotGfBackend ?? null,
      gf: g ? { passes: g.stats?.passes, composites: g.stats?.composites, fallback: g.stats?.fallback ?? null } : null,
      wg: wg ? { fail: wg.fail ?? null, draws: wg.draws, comps: wg.comps, jobs: (wg.jobs ?? []).map((j) => ({ kind: j.kind, at: j.at, translatedAt: j.translatedAt, readyAt: j.readyAt })) } : null, dsf };
  }, DSF);
  const lost = await page.evaluate(() => globalThis.__k1805lost ?? 0);
  writeFileSync(join(outDir, `${link}_${tag}.json`), JSON.stringify({ url, view0, still0, errs, lost, revealDoneAt, ...info }));
  console.log(`[${link}_${tag}] backend ${info.backend} hash ${info.hash} sim ${info.simTime} view ${JSON.stringify(info.view)} gf ${info.gf?.passes}/${info.gf?.composites} wg ${JSON.stringify(info.wg)} stamp ${info.stamp}`);
  await page.close();
}
try {
  for (const link of LINKS) for (const b of B) await shoot(b.base, link, b.tag);
} finally { await browser.close(); }

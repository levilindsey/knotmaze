// K1456 S26: S18's drag18.mjs, unchanged. S18: one drag frame per build, same state (K1745 cap_a.mjs's load: phw=0, PRELOAD, freeze at SIMT, the intro
// waited out, clocks pinned, a still view). Then a rest shot, then a press on the thread sample nearest the canvas
// centre, a move of (DX, DY) css px with the sim frozen, and __knotStepUntil(SIMT + DT) through the class's own step
// with the thread held, then a drag shot (button still down). The physics dump's hashes before and after say the
// state moved and is the same state on every build. Env ANGLE (d3d11 | gl), GFOPTS (JSON merged into __knotGfOpts
// before load, e.g. {"ubo":true}), XQ (appended to the link, e.g. &gfx=nokhr), LINKS (default A_4).
//   node drag26.mjs <outDir> <profileDir> <tag>=<base> [...]
// writes <outDir>/<link>_<tag>_{rest,drag}.png + <link>_<tag>_drag.json
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: drag26.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 40), DSF = +(process.env.DSF ?? 2), W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800);
const DX = +(process.env.DX ?? 90), DY = +(process.env.DY ?? 60), DT = +(process.env.DT ?? 0.5);
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", D_1: "1&tlk=border", daily: "daily=1" };
const LINKS = (process.env.LINKS ?? "A_4").split(",").filter(Boolean);
const XQ = process.env.XQ ?? "", ANGLE = process.env.ANGLE ?? "d3d11";
const GFOPTS = process.env.GFOPTS ? JSON.parse(process.env.GFOPTS) : null;
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: [`--use-angle=${ANGLE}`, "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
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
  const png = await page.screenshot({ type: "png" });
  writeFileSync(file, png);
  await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) el.style.visibility = ""; });
  return createHash("sha1").update(png).digest("hex").slice(0, 12);
}
async function shoot(base, link, tag) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[${link} ${tag}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument((clear, o) => {
    window.__knotLoopMode = "continuous"; try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
    if (o) globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), ...o };
  }, link === "daily", GFOPTS);
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link]}&snd=none&phw=0&prp=off&fw=0${XQ}`;
  const t0 = Date.now(); const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${tag} ${link} ${m}`);
  await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("preload loaded");
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("preload gf pass");
  await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("loaded");
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("gf pass");
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); }, SIMT);
  await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
  await page.evaluate(() => {
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  });
  await sleep(2500);
  const still0 = await waitViewStill(page);
  const view0 = await page.evaluate(() => window.__knotView());
  await page.mouse.move(W - 2, H - 2);
  const restHash = await shot(page, join(outDir, `${link}_${tag}_rest.png`));
  const d0 = await page.evaluate(async () => (await window.__knotPhysDump({})).hashes.all);
  // the thread sample nearest the canvas centre (k1643.mjs dragPoint), css px
  const pt = await page.evaluate((cx, cy) => {
    const R = window.__knotRenderer(); const wt = R.root.worldTransform; let best = null, bd = 1e18;
    for (let c = 0; c < R.chainSamples.length; c++) {
      const s = R.chainSamples[c]; if (!s) continue;
      for (let i = 2; i < s.count - 2; i += 3) {
        const x = wt.a * s.positions[2 * i] + wt.c * s.positions[2 * i + 1] + wt.tx, y = wt.b * s.positions[2 * i] + wt.d * s.positions[2 * i + 1] + wt.ty;
        const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = { x, y, c, i }; }
      }
    }
    return best;
  }, W / 2, H / 2);
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  for (let s = 1; s <= 6; s++) { await page.mouse.move(pt.x + DX * s / 6, pt.y + DY * s / 6); await sleep(60); }
  await sleep(300);
  await page.evaluate(async (t) => { await window.__knotStepUntil(t); }, SIMT + DT);
  await sleep(1500);
  const still1 = await waitViewStill(page);
  const dragHash = await shot(page, join(outDir, `${link}_${tag}_drag.png`));
  const info = await page.evaluate(async () => {
    const d = await window.__knotPhysDump({}); const g = globalThis.__knotGf;
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    return { hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), stamp: stamp?.slice(0, 90),
      gf: g ? { passes: g.stats?.passes, fallback: g.stats?.fallback ?? null, ubo: g.ubo ?? "n/a", gpu: g.stats?.gpu ?? null } : null };
  });
  await page.mouse.up();
  writeFileSync(join(outDir, `${link}_${tag}_drag.json`), JSON.stringify({ url, angle: ANGLE, gfopts: GFOPTS, view0, still0, still1, pt, restHash, dragHash, d0, ...info }));
  console.log(`[${link}_${tag}] rest ${restHash} drag ${dragHash} phys ${d0} -> ${info.hash} sim ${info.simTime} ubo ${JSON.stringify(info.gf?.ubo)} gf ${info.gf?.passes} fb ${JSON.stringify(info.gf?.fallback)} pt ${pt?.c}:${pt?.i} view ${JSON.stringify(info.view)} stamp ${info.stamp}`);
  await page.close();
}
try {
  for (const link of LINKS) for (const b of B) await shoot(b.base, link, b.tag);
} finally { await browser.close(); }

// K1745 b: cap_a.mjs with stage a's mode list as links (knot, explore, fire, mino), no rp=/gfh= (gone), and PF=1:
// per build one load of the link, a pluck (PCHAIN, PCTRL) and a walk to the finish (fewest choiceMoves), page chrome shown
// (pf_<link>_<tag>_{pluck1,pluck2,fin1,fin2}.png). Before that:
// K1745 a: K1456 S12's cap12.mjs; tags starting with "m" load `&rp=gf&gfh=1` (master), the rest the bare link (the flip),
// and the daily (`daily`) starts from cleared storage each load (no resumed attempt). Before that:
// K1456 S12: a copy of K1734's cap.mjs with D_1 (?1&tlk=border) in LINKQ and its import paths moved two levels up.
// K1734 s1: one walk per link, same-state stills of the traveled path (rp=gf gfh=1), page chrome hidden.
// K1729's load (PRELOAD=1 second load takes the warm program, freeze at SIMT, pinned clocks, a still view,
// three gf redraws) + a walk of MOVES moves (farthest-choice first, never straight back except at move TB,
// which turns back; a dead end turns back too), chosen on the first build and replayed on the others (WALK file).
//   node cap.mjs <outDir> <profileDir> <tag>=<base> [...]
//     env LINKS=A_4,D4,L  SIMT=40  W=1200 H=800 DSF=2  PRELOAD=1  MOVES=22  TB=9  XQ=""
// writes <outDir>/<link>_<tag>_{pre,on,nogold}.png + <link>_<tag>.json {url, view, walk, head, stamp, gf}
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: cap.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 40), DSF = +(process.env.DSF ?? 2), W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800);
const MOVES = +(process.env.MOVES ?? 22), TB = +(process.env.TB ?? 9);
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", D4: "4", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", D_1: "1&tlk=border", daily: "daily=1", knot: "7&mf=0", explore: "4&xp=threads&am=instant", fire: "4&fi=fuse&am=instant", mino: "4&mt=hunter&am=instant" };
const LINKS = (process.env.LINKS ?? "A_4").split(",").filter(Boolean);
const XQ = process.env.XQ ?? "";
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
  // page chrome hidden: every element that is not a canvas and holds none
  await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) if (el.tagName !== "CANVAS" && !el.querySelector("canvas")) el.style.visibility = "hidden"; });
  await sleep(300);
  writeFileSync(file, await page.screenshot({ type: "png" }));
}
async function shoot(base, link, tag) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[${link} ${tag}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument((clear) => { window.__knotLoopMode = "continuous"; try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} }, link === "daily");
  // K1734 s2: a tag ending in "_1p" runs gf's one-program path (K1456 S6's two-pass split off)
  if (tag.endsWith("_1p")) await page.evaluateOnNewDocument(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), halves: false }; });
  // which form the main thread compiled: pass A writes gfHA, pass B reads uHA (gf_halves.ts)
  await page.evaluateOnNewDocument(() => {
    const H = (globalThis.__k1734halves = { a: 0, b: 0, n: 0 }); const o = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function (s, src) { H.n++; if (src.includes("gfHA")) H.a++; if (src.includes("texelFetch(uHA")) H.b++; return o.call(this, s, src); };
  });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link]}&snd=none&phw=0&prp=off&fw=0${XQ}`;
  const t0 = Date.now(); const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${tag} ${link} ${m}`);
  if (process.env.PRELOAD === "1") {
    await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("preload loaded");
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("preload gf pass");
  }
  await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("loaded");
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("gf pass");
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
  }, SIMT);
  // K1745 a: the appearance intro (the daily's trace + burn) ticks on wall time whether or not the sim is frozen, so
  // a shot taken mid-intro depends on timing; wait (sim frozen) until it is done and its motes are gone, then pin.
  const rv0 = await page.evaluate(() => window.__knotReveal?.() ?? null);
  await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
  const rv1 = await page.evaluate(() => window.__knotReveal?.() ?? null);
  st(`intro ${rv0 ? `${rv0.mode} done ${rv0.done} clock ${(+rv0.clock).toFixed(2)}/${(+rv0.duration).toFixed(2)}` : "none"} -> ${rv1 ? `done ${rv1.done} fx ${rv1.fxAlive}` : "none"}`);
  await page.evaluate(async (t) => {
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  }, SIMT);
  if (link === "fire" && process.env.FXPIN === "1") await page.evaluate(async () => {
    const F = window.__knotFabricRenderer?.(); if (!F) return;
    F.tickFireFx = function () {}; F.fireFx?.clear();
    for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
  });
  await sleep(2500);
  const still0 = await waitViewStill(page);
  const view0 = await page.evaluate(() => window.__knotView());
  await page.mouse.move(W - 2, H - 2);
  await shot(page, join(outDir, `${link}_${tag}_pre.png`));
  // undo the hide for the walk (HUD state is not drawn by gf)
  await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) el.style.visibility = ""; });
  const wf = join(outDir, `${link}_walk.json`);
  const given = existsSync(wf) ? JSON.parse(readFileSync(wf, "utf8")) : null;
  const walk = [];
  for (let i = 0; i < MOVES; i++) {
    const step = await page.evaluate((i, TB, given, prev) => {
      const f = window.__knotFabric();
      if (!f || f.solved || !f.choices.length) return null;
      let e;
      if (given) { if (i >= given.length) return null; e = given[i]; }
      else {
        const back = f.choices.find((c) => c.edge === prev);
        if (i === TB && back) e = back.edge;
        else {
          const cand = f.choices.filter((c) => c.edge !== prev && !(c.cost === 0));
          const pool = cand.length ? cand : f.choices;
          e = [...pool].sort((a, b) => b.cost - a.cost || a.edge - b.edge)[0].edge;
        }
      }
      return { edge: e, ok: window.__knotTurnMove(e) };
    }, i, TB, given, walk.length ? walk[walk.length - 1] : -1);
    if (!step) break;
    walk.push(step.edge);
    await page.waitForFunction(() => !window.__knotFabric().animating, { timeout: 30000, polling: 50 });
    await sleep(120);
  }
  if (!given) writeFileSync(wf, JSON.stringify(walk));
  st(`walked ${walk.length}`);
  await page.evaluate(() => { if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; } });
  if (link === "fire" && process.env.FXPIN === "1") await page.evaluate(async () => {
    const F = window.__knotFabricRenderer?.(); if (!F) return;
    F.tickFireFx = function () {}; F.fireFx?.clear();
    for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
  });
  await sleep(1500);
  const still1 = await waitViewStill(page);
  await page.evaluate(() => { const F = window.__knotFabricRenderer?.(); if (F) F.update = () => {}; });
  await page.mouse.move(W - 2, H - 2);
  await shot(page, join(outDir, `${link}_${tag}_on.png`));
  await page.evaluate(() => {
    const r = window.__knotRenderer(); const ps = r.paintState;
    window.__k1734saved = { spans: ps.paintSpans, pulses: ps.paintPulses, caps: ps.paintCaps, routes: ps.paintRoutes, traveled: ps.paintTraveled };
    r.setPaint([], ps.paintPulses, [], [], []); r.update();
  });
  await shot(page, join(outDir, `${link}_${tag}_nogold.png`));
  const info = await page.evaluate(async (dsf) => {
    const d = await window.__knotPhysDump({});
    const v = window.__knotView(); const f = window.__knotFabric();
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    const g = globalThis.__knotGf;
    return { hash: d.hashes.all, simTime: d.simTime, view: v, head: f?.head, solved: f?.solved, stamp: stamp?.slice(0, 90),
      gf: g ? { passes: g.stats?.passes, fallback: g.stats?.fallback ?? null, halves: globalThis.__k1734halves ?? null } : null, dsf };
  }, DSF);
  writeFileSync(join(outDir, `${link}_${tag}.json`), JSON.stringify({ url, view0, still0, still1, walk, ...info }));
  console.log(`[${link}_${tag}] halves ${JSON.stringify(info.gf?.halves)} hash ${info.hash} walk ${walk.length} head ${info.head} view0 ${JSON.stringify(view0)} view ${JSON.stringify(info.view)} gf ${info.gf?.passes} stamp ${info.stamp}`);
  await page.close();
}
async function pf(base, link, tag) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[pf ${link} ${tag}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link]}&snd=none&phw=0&prp=off&fw=0${XQ}`;
  const t0 = Date.now(); const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s pf ${tag} ${link} ${m}`);
  await page.goto(url, { waitUntil: "load", timeout: 900000 });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 }); st("gf pass");
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); }, SIMT);
  await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
  await sleep(2500); await page.mouse.move(W - 2, H - 2);
  const PC = +(process.env.PCHAIN ?? 2), PT = +(process.env.PCTRL ?? 4);
  const pk = await page.evaluate((c, t) => { try { return JSON.stringify(window.__knotPluck(c, t)) ?? "undefined"; } catch (e) { return "ERR " + e.message; } }, PC, PT);
  st(`pluck ${String(pk).slice(0, 160)}`);
  await sleep(150); writeFileSync(join(outDir, `pf_${link}_${tag}_pluck1.png`), await page.screenshot({ type: "png" }));
  await sleep(350); writeFileSync(join(outDir, `pf_${link}_${tag}_pluck2.png`), await page.screenshot({ type: "png" }));
  await sleep(4000);
  let n = 0, last = null;
  for (; n < 400; n++) {
    const s = await page.evaluate(() => { const f = window.__knotFabric(); if (!f || f.solved) return { done: true }; const cm = f.choiceMoves; const g = cm && cm.length ? [...cm].sort((x, y) => x.moves - y.moves || x.edge - y.edge)[0].edge : (f.aids?.goodArm ?? -1); if (g < 0) return { done: true, g }; return { g, ok: window.__knotTurnMove(g) }; });
    last = s; if (s.done) break;
    await page.waitForFunction(() => !window.__knotFabric().animating, { timeout: 30000, polling: 50 });
  }
  const fin = await page.evaluate(() => { const f = window.__knotFabric(); return { solved: f?.solved, head: f?.head, walked: f?.walked, optimal: f?.optimal }; });
  st(`finish moves ${n} last ${JSON.stringify(last)} ${JSON.stringify(fin)}`);
  await sleep(1000); writeFileSync(join(outDir, `pf_${link}_${tag}_fin1.png`), await page.screenshot({ type: "png" }));
  await sleep(2000); writeFileSync(join(outDir, `pf_${link}_${tag}_fin2.png`), await page.screenshot({ type: "png" }));
  await page.close();
}
try {
  for (const link of LINKS) for (const b of B) await (process.env.PF === "1" ? pf : shoot)(b.base, link, b.tag);
} finally { await browser.close(); }

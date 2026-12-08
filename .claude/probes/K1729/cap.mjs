// K1729 s1: stills at the phone's size (411 x 753, dsf 2) under rp=gf, with a census of every junction
// (joinery fieldProbe center -> device px). K1725's stills_a4.mjs recipe: PRELOAD=1 (second load takes the
// warm program), freeze at SIMT, pinned clocks, a still view, three gf redraws.
//   node cap.mjs <outDir> <profileDir> <tag>=<base> [...]
//     env LINKS=A_4,S7,L  SIMT=40  W=411 H=753 DSF=2  PRELOAD=1  XQ="" (extra query)
// writes <outDir>/<link>_<tag>.png + .json {url, view, census:[{ji, c:[wx,wy], pt:[dx,dy], arms}], gf, asleep, stamp}
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../freeze_parity.mjs";
import { waitViewStill } from "../view_still.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: cap.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 40), DSF = +(process.env.DSF ?? 2), W = +(process.env.W ?? 411), H = +(process.env.H ?? 753);
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", S7: "7.FGH1HtvQeDjm6e4BII", L: "3.FCBQ1H6L4-6NPbeg8HHN09w" };
const LINKS = (process.env.LINKS ?? "A_4").split(",").filter(Boolean);
const XQ = process.env.XQ ?? "";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=900,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
async function shoot(base, link, tag) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[${link} ${tag}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link]}&rp=gf&snd=none&phw=0&prp=off&fw=0${XQ}`;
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
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  }, SIMT);
  await sleep(2500);
  let still = await waitViewStill(page);
  // ZOOM=x,y,n,dy: n ctrl+wheel steps of deltaY dy at CSS (x, y) (input_pointer.ts zoomAt, a fixed factor per
  // step, so the same steps give the same view on every load), then a still view again: Levi's pinch-zoom.
  if (process.env.ZOOM) {
    const [zx, zy, zn, zdy] = process.env.ZOOM.split(",").map(Number);
    await page.mouse.move(zx, zy);
    await page.keyboard.down("Control");
    for (let k = 0; k < zn; k++) { await page.mouse.wheel({ deltaY: zdy }); await sleep(120); }
    await page.keyboard.up("Control");
    await page.mouse.move(W - 2, H - 2);
    await sleep(2500);
    still = await waitViewStill(page);
    st(`zoomed ${JSON.stringify(await page.evaluate(() => window.__knotView()))}`.slice(0, 200));
  }
  for (let k = 0; k < 3; k++) {
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
    await sleep(600);
  }
  const info = await page.evaluate(async (dsf) => {
    const d = await window.__knotPhysDump({});
    const r = window.__knotRenderer(); const fp = r.fieldProbe; const v = window.__knotView();
    const census = [];
    let miss = 0;
    for (let ji = 0; ji < 5000 && miss < 200; ji++) {
      let c = null; try { c = fp ? fp.center(ji) : null; } catch { c = null; }
      if (!c) { miss++; continue; }
      miss = 0;
      let arms = -1; try { arms = fp.arms(ji).length; } catch {}
      census.push({ ji, c: [c[0], c[1]], pt: [Math.round((v.s * c[0] + v.x) * dsf), Math.round((v.s * c[1] + v.y) * dsf)], arms });
    }
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    const p = window.__knotPerf?.();
    return { hash: d.hashes.all, simTime: d.simTime, view: v, census, asleep: p?.asleep, stamp: stamp?.slice(0, 90),
      gf: globalThis.__knotGf ? { passes: globalThis.__knotGf.stats?.passes, fallback: globalThis.__knotGf.stats?.fallback ?? null, gpuMs: (() => { try { return Array.from(globalThis.__knotGf.gpuMs ?? []).slice(-24); } catch { return null; } })() } : null };
  }, DSF);
  const name = `${link}_${tag}`;
  // SCENE=1: the scene the field is built from (cap40pin.mjs's encoding) and world -> device px, for the CPU mirror (pix.mts)
  if (process.env.SCENE === "1") {
    const SC = await page.evaluate(async () => {
      const enc = (v) => { if (ArrayBuffer.isView(v)) return { __t: v.constructor.name, v: Array.from(v, (x) => (x === Infinity ? "Inf" : x === -Infinity ? "-Inf" : x !== x ? "NaN" : x)) }; if (v instanceof Map) return { __m: [...v.entries()].map(([k, x]) => [k, enc(x)]) }; if (Array.isArray(v)) return v.map(enc); if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = enc(x); return o; } if (typeof v === "number" && !Number.isFinite(v)) return v !== v ? "NaN" : v > 0 ? "Inf" : "-Inf"; return v; };
      const r = await window.__knotSceneExport({ name: "k1729" });
      const R = window.__knotRenderer(); const wt = R.root.worldTransform; const dpr = window.devicePixelRatio;
      return { scene: enc(r.scene), toDevA: [wt.a * dpr, wt.b * dpr, wt.c * dpr, wt.d * dpr, wt.tx * dpr, wt.ty * dpr], fadeLength: R.fadeLength };
    });
    writeFileSync(join(outDir, `${name}_scene.json`), JSON.stringify(SC.scene));
    info.toDevA = SC.toDevA; info.fadeLength = SC.fadeLength;
  }
  const png = await page.screenshot({ type: "png" });
  writeFileSync(join(outDir, `${name}.png`), png);
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ url, still, ...info }));
  console.log(`[${name}] hash ${info.hash} simT ${info.simTime} junctions ${info.census.length} view ${JSON.stringify(info.view)} gf passes ${info.gf?.passes} stamp ${info.stamp}`);
  await page.close();
}
try {
  for (const link of LINKS) for (const b of B) await shoot(b.base, link, b.tag);
} finally { await browser.close(); }

// K1762 s3: cap.mjs with a per-tag query (tag=base|&tcn=round) for sharp | round | mixed on one build. Before that:
// K1762 s1: gf stills (rp=gf&gfh=1) at a phone-like viewport, frozen at SIMT, pinned clocks, a still view, three gf
// redraws (K1729's cap.mjs recipe). One kept profile per run; builds alternate per link.
//   node cap.mjs <outDir> <profileDir> <tag>=<base> [...]
//     env LINKS=A_4,L,D_1,dy,S7  FW=on (the flow on: no fw=0)  SIMT=40  W=411 H=753 DSF=2  PRELOAD=1  ZOOM=x,y,n,dy (ctrl+wheel steps)  SCENE=1
// writes <outDir>/<link>_<tag>.png + .json {url, view, toDevA, hash, census:[{ji, c, pt, arms}], stamp, gf}
// toDevA maps world -> device px: [a, b, c, d, tx, ty] (x' = a x + c y + tx).
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: cap.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); const [base, xq = ""] = s.slice(i + 1).split("|"); return { tag: s.slice(0, i), base, xq }; });
const SIMT = +(process.env.SIMT ?? 40), DSF = +(process.env.DSF ?? 2), W = +(process.env.W ?? 411), H = +(process.env.H ?? 753);
const LINKQ = {
  A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant",
  L: "3.FCBQ1H6L4-6NPbeg8HHN09w&am=instant",
  D_1: "1&xp=off&am=instant&tlk=border",
  dy: "daily=1&xp=off&am=instant",
  S7: "7&xp=off&am=instant",
};
const LINKS = (process.env.LINKS ?? "A_4").split(",").filter(Boolean);
const TMO = +(process.env.TMO ?? 900000);
const XQ = process.env.XQ ?? "";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${Math.max(500, W + 60)},${Math.min(1400, H + 160)}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
async function shoot(base, link, tag, TQ) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[${link} ${tag}] pageerror ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") console.log(`[${link} ${tag}] consoleerror ${m.text().slice(0, 200)}`); });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link] ?? link}&rp=gf&gfh=1&snd=none&phw=0&prp=off${process.env.FW === "on" ? "" : "&fw=0"}${XQ}${TQ}`;
  const t0 = Date.now(); const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${tag} ${link} ${m}`);
  if (process.env.PRELOAD === "1") {
    await page.goto(url, { waitUntil: "load", timeout: TMO });
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: TMO, polling: 300 }); st("preload gf pass");
  }
  await page.goto(url, { waitUntil: "load", timeout: TMO });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: TMO, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 && ["", "gone", "none", undefined].includes(globalThis.__knotGf?.stats?.compileLite), { timeout: TMO, polling: 300 }); st("gf pass");
  if (process.env.REST === "1") {
    // the knot's own rest (Levi's phone state when untouched): wait for the sleep gate, then freeze there
    await page.waitForFunction(() => window.__knotPerf?.()?.asleep === true, { timeout: 300000, polling: 250 }); st("asleep");
  } else await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t, rest) => {
    await window.__knotPhysFreeze(true);
    if (!rest) await window.__knotStepUntil(t);
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  }, SIMT, process.env.REST === "1");
  await sleep(2500);
  let still = await waitViewStill(page);
  if (process.env.ZOOM) {
    const [zx, zy, zn, zdy] = process.env.ZOOM.split(",").map(Number);
    await page.mouse.move(zx, zy);
    await page.keyboard.down("Control");
    for (let k = 0; k < zn; k++) { await page.mouse.wheel({ deltaY: zdy }); await sleep(120); }
    await page.keyboard.up("Control");
    await page.mouse.move(W - 2, H - 2);
    await sleep(2500);
    still = await waitViewStill(page);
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
    const wt = r.root.worldTransform; const dpr = window.devicePixelRatio;
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    return { hash: d.hashes.all, simTime: d.simTime, view: v, census, stamp: stamp?.slice(0, 90), fadeLength: r.fadeLength, tcn: window.__knotParams?.()?.tightCorners ?? null,
      toDevA: [wt.a * dpr, wt.b * dpr, wt.c * dpr, wt.d * dpr, wt.tx * dpr, wt.ty * dpr],
      gf: globalThis.__knotGf ? { passes: globalThis.__knotGf.stats?.passes, fallback: globalThis.__knotGf.stats?.fallback ?? null } : null };
  }, DSF);
  const name = `${link}_${tag}`;
  if (process.env.SCENE === "1") {
    const SC = await page.evaluate(async () => {
      const enc = (v) => { if (ArrayBuffer.isView(v)) return { __t: v.constructor.name, v: Array.from(v, (x) => (x === Infinity ? "Inf" : x === -Infinity ? "-Inf" : x !== x ? "NaN" : x)) }; if (v instanceof Map) return { __m: [...v.entries()].map(([k, x]) => [k, enc(x)]) }; if (Array.isArray(v)) return v.map(enc); if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = enc(x); return o; } if (typeof v === "number" && !Number.isFinite(v)) return v !== v ? "NaN" : v > 0 ? "Inf" : "-Inf"; return v; };
      const r = await window.__knotSceneExport({ name: "k1762" });
      return { scene: enc(r.scene) };
    });
    writeFileSync(join(outDir, `${name}_scene.json`), JSON.stringify(SC.scene));
  }
  const png = await page.screenshot({ type: "png" });
  writeFileSync(join(outDir, `${name}.png`), png);
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ url, still, ...info }));
  console.log(`[${name}] hash ${info.hash} simT ${info.simTime} junctions ${info.census.length} view ${JSON.stringify({ x: info.view.x, y: info.view.y, s: info.view.s, zoom: info.view.zoom })} gf ${JSON.stringify(info.gf)} stamp ${info.stamp} tcn ${info.tcn}`);
  await page.close();
}
try {
  // TMO (ms, default 900000) bounds each wait; a load that times out is logged with what the page reported
// (gf stats, perf state) and the run goes on to the next shot. K1762 s3 saw two loads never reach a gf pass.
for (const link of LINKS) for (const b of B) {
  try { await shoot(b.base, link, b.tag, b.xq); }
  catch (e) {
    let why = null;
    try { why = await browser.pages().then((ps) => ps[ps.length - 1].evaluate(() => ({ gf: globalThis.__knotGf?.stats ?? null, perf: window.__knotPerf?.()?.state ?? null }))); } catch (e2) { why = String(e2).slice(0, 120); }
    console.log(`[${link}_${b.tag}] FAILED ${String(e).slice(0, 120)} | page ${JSON.stringify(why).slice(0, 600)}`);
    try { const ps = await browser.pages(); if (ps.length > 1) await ps[ps.length - 1].close(); } catch {}
  }
}
} finally { await browser.close(); }

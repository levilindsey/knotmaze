// K1718 (copied from K1715's shots.mjs, k1715-diag 35a1a2654): cold/warm rp=gf loads, every gf input dumped.
// K1718 adds: links L and S4 (default ?4), SEQ (the loads of one browser, in order), RB defaults off.
// K1715's header follows.
// K1715: cold against warm rp=gf loads of A_4 (no move), with every gf input dumped at capture.
// K1139 lighton's stills.mjs recipe (fw=0, phw=0, aligned freeze at SIMT, __knotPinClocks(100), bit-still view,
// three gf redraws) plus glspy.js (texture shadows + program uniforms), __knotGf.tables / gw hashes, the gf
// stats' scalars and the renderer's clocks. Then, on the same page, __knotGf.rebuild() + redraws and a second
// shot and dump ("rb"), which says whether a fresh build from the frozen state lands on the warm picture.
//   node shots.mjs <base> <outDir> <rounds> [profileRoot]
//   env LINK=A_4 SIMT=20 DSF=2 RB=1 COLD=1 WARM=1
// Each round launches Chrome on a NEW profile (<profileRoot>/r<i>): load 1 is cold (no gf programs cached),
// load 2 (same browser) warm. Writes <outDir>/<link>_<c|w><i>[_rb].png + .json, prints one line per shot.
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { alignFreezeParity } from "../freeze_parity.mjs";
import { waitViewStill } from "../view_still.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SPY = readFileSync(join(HERE, "..", "K1715", "glspy.js"), "utf8");
const [, , base, outDir, roundsArg = "1", profileRoot = join(process.env.TEMP, "k1718-prof")] = process.argv;
const ROUNDS = +roundsArg, SIMT = +(process.env.SIMT ?? 20), DSF = +(process.env.DSF ?? 2), RB = process.env.RB === "1";
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1", D_1: "1&xp=off&am=instant&gfh=1&tlk=border", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", S4: "4" };
const LINK = process.env.LINK ?? "A_4";
const LOADS = [process.env.COLD !== "0" ? "c" : null, process.env.WARM !== "0" ? "w" : null].filter(Boolean);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function redraws(page) {
  for (let k = 0; k < 3; k++) {
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
    await sleep(600);
  }
}
async function info(page) {
  return page.evaluate(async () => {
    const d = await window.__knotPhysDump({});
    const r = window.__knotRenderer();
    const G = globalThis.__knotGf;
    const fnv = window.__k1715.fnv;
    const hv = (v) => (ArrayBuffer.isView(v) ? fnv(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) : undefined);
    const tables = {};
    if (G?.tables) for (const [k, v] of Object.entries(G.tables)) {
      if (ArrayBuffer.isView(v)) tables[k] = `${hv(v)}:${v.length}`;
      else if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") tables[k] = v;
      else if (Array.isArray(v)) tables[k] = `arr${v.length}:${fnv(new TextEncoder().encode(JSON.stringify(v, (_, x) => (ArrayBuffer.isView(x) ? Array.from(x) : x))))}`;
      else if (v && typeof v === "object") tables[k] = `obj:${fnv(new TextEncoder().encode(JSON.stringify(v, (_, x) => (ArrayBuffer.isView(x) ? Array.from(x) : x))))}`;
    }
    const gw = G?.gw ? { V: fnv(new Uint8Array(G.gw.V.buffer, G.gw.V.byteOffset, Math.min(G.gw.V.byteLength, 16 * G.gw.texels))), gi: G.gw.gi, texels: G.gw.texels, nPos: G.gw.nPos } : null;
    const stats = {};
    if (G) for (const [k, v] of Object.entries(G.stats)) {
      if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") stats[k] = v;
      else if (Array.isArray(v)) stats[k + "#"] = v.length;
      else if (v && typeof v.length === "number") stats[k + "#"] = v.length;
      else if (v && typeof v === "object") stats[k] = JSON.stringify(v).slice(0, 200);
    }
    const rk = {};
    for (const k of ["paintClock", "pulseBorn", "flowTime", "flowStrength", "flowInShader", "flowBaked", "fxLive", "flowSeed"]) rk[k] = r?.[k];
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    let settle = null; try { settle = JSON.stringify(window.__knotSettle?.()).slice(0, 400); } catch { }
    return { hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), stamp: stamp?.slice(0, 120), settle, rk, tables, gw,
      gf: { home: G?.home, rect: G?.rect }, stats, spy: window.__k1715.dump(), cam: globalThis.__k1715cam?.get?.() ?? null };
  });
}
async function shoot(browser, name, link = LINK) {
  const page = await browser.newPage();
  const lost = [];
  page.on("pageerror", (e) => console.log(`[${name}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(SPY);
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[link]}&prp=off&phw=0&fw=0&bg=none&snd=none&rp=gf&gfh=1`;
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 900000 });
  await page.evaluate(() => { const c = document.querySelector("canvas"); window.__k1715lost = 0; c?.addEventListener("webglcontextlost", () => window.__k1715lost++); });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 900000, polling: 300 });
  const gfWaitS = (Date.now() - t0) / 1000;
  const pre = await page.evaluate(() => ({ sim: window.__knotPS?.()?.simTime, settle: JSON.stringify(window.__knotSettle?.()).slice(0, 300) }));
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  }, SIMT);
  // RESIZE=1: the capture rule under test, no hook needed: a window resize event runs the app's resize listener,
  // whose fitToScreen() snaps the fit camera onto the frozen state's target (camera.ts fitToScreen).
  if (process.env.RESIZE === "1") await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await sleep(2500);
  const still = await waitViewStill(page);
  await redraws(page);
  const out = [];
  const snap = async (tag) => {
    const i = await info(page);
    i.lost = await page.evaluate(() => window.__k1715lost);
    const png = await page.screenshot({ type: "png" });
    writeFileSync(join(outDir, `${tag}.png`), png);
    writeFileSync(join(outDir, `${tag}.json`), JSON.stringify({ url, still, gfWaitS, pre, ...i }));
    console.log(`[${tag}] hash ${i.hash} simT ${i.simTime} preSim ${pre.sim?.toFixed?.(2)} gfWait ${gfWaitS.toFixed(1)}s lost ${i.lost} rebuilds ${i.stats.rebuilds} passes ${i.stats.passes} stamp ${i.stamp}`);
    if (i.cam) console.log(`[${tag}] cam ${JSON.stringify(i.cam)}`);
    out.push(tag);
  };
  await snap(name);
  if (RB) {
    await page.evaluate(() => globalThis.__knotGf.rebuild());
    await sleep(1500);
    await redraws(page);
    await snap(`${name}_rb`);
  }
  // SNAP=1 (needs the camdebug.patch build): snap the fit camera onto a fresh target, redraw, shoot "_snap".
  if (process.env.SNAP === "1") {
    const r = await page.evaluate(() => globalThis.__k1715cam?.snap?.() ?? null);
    console.log(`[${name}] snap -> ${JSON.stringify(r)}`);
    await sleep(600);
    await redraws(page);
    await snap(`${name}_snap`);
  }
  await page.close();
  return out;
}
for (let i = 1; i <= ROUNDS; i++) {
  const prof = join(profileRoot, `r${i}`);
  if (existsSync(prof)) rmSync(prof, { recursive: true, force: true });
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
  });
  // SEQ="A_4:c,A_4:w,L:w": the loads of each round's browser, in order (tag c/w names the expected class).
  const seq = process.env.SEQ ? process.env.SEQ.split(",").map((e) => e.split(":")) : LOADS.map((l) => [LINK, l]);
  try { for (const [lk, l] of seq) await shoot(browser, `${lk}_${l}${i}`, lk); }
  finally { await browser.close(); }
}

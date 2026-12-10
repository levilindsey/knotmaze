// K1456 S10 check 9: a copy of s5/stills_tlk.mjs whose ANGLE backend is env ANGLE (default d3d11), and which also
// reports the GL renderer, every RGBA32UI texImage2D (size) and the uint clears by kind: [0,0,0,0xffffffff] = a pass A
// target (only the split draws it), [0,0,0,0] = the main target or pass C's carrier.
// K1456 S2 copy of s1/stills_tlk.mjs: every wait for gf's first pass also waits for the lite first program to hand over (compileLite gone or none).
// K1456 S1b: K1139's stills.mjs with env TLK (the look: replaces a link's own tlk) and gf's gpuMs in the json.
// K1139 light-on: stills with no move, branch against master, both renderers
// (pulses pinned). K1544's recipe (repro.mjs): fw=0, one fixed aligned sim
// time, __knotPinClocks(100), a bit-still view, gf's warm redraws after a
// first pass. One kept profile; builds alternate per link and renderer.
//
//   node stills.mjs <outDir> <profileDir> <tag=base>... (e.g. m=http://localhost:5931 b=http://localhost:5930)
//     env LINKS=A_4,L  RENDERERS=today,gf  SIMT=20  DSF=2
// writes <outDir>/<link>_<renderer>_<tag>.png + .json (hash, view, stamp), and
// prints one line per pair: px differing (any channel) and px over 24.
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
import { viewGate } from "../../view_gate.mjs";

const [, , outDir, profileDir, ...builds] = process.argv;
if (!outDir || !profileDir || builds.length < 1) { console.error("usage: stills.mjs <outDir> <profileDir> tag=base ..."); process.exit(2); }
const B = builds.map((s) => { const i = s.indexOf("="); return { tag: s.slice(0, i), base: s.slice(i + 1) }; });
const SIMT = +(process.env.SIMT ?? 20), DSF = +(process.env.DSF ?? 2);
const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1", L: "3.FCBQ1H6L4-6NPbeg8HHN09w&am=instant", D_1: "1&xp=off&am=instant&gfh=1&tlk=border" };
const LINKS = (process.env.LINKS ?? "A_4,L").split(",").filter(Boolean);
const RENDERERS = (process.env.RENDERERS ?? "today,gf").split(",").filter(Boolean);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: [`--use-angle=${process.env.ANGLE ?? "d3d11"}`, "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const results = [];
async function shoot(base, link, mode, tag) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`[${link} ${mode} ${tag}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => {
    const S = (globalThis.__gl10 = { u32: [], clr0: 0, clrF: 0 });
    const P = WebGL2RenderingContext.prototype;
    const t0 = P.texImage2D; P.texImage2D = function (...a) { S.g = this; if (a[2] === this.RGBA32UI) S.u32.push(`${a[3]}x${a[4]}`); return t0.apply(this, a); };
    const c0 = P.clearBufferuiv; P.clearBufferuiv = function (bf, d, v, o) { if (v && v.length >= 4 && v[0] === 0 && v[1] === 0 && v[2] === 0) { if (v[3] === 0xffffffff) S.clrF++; else if (v[3] === 0) S.clr0++; } return o === undefined ? c0.call(this, bf, d, v) : c0.call(this, bf, d, v, o); };
  });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const TLK = process.env.TLK ?? ""; const lq = TLK ? LINKQ[link].replace(/&tlk=\w+/, "") + "&tlk=" + TLK : LINKQ[link];
  const url = `${base}/?${lq}&prp=off&phw=0&fw=0&bg=none&snd=none` + (mode === "gf" ? "&rp=gf&gfh=1" : "");
  // K1456 S1e: timestamped stages, and the page's state every 30 s while a load waits (what a capped load waited for)
  const t0 = Date.now(); const st = (m) => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${tag} ${link} ${m}`);
  const wd = setInterval(() => page.evaluate(() => {
    const g = globalThis.__knotGf; const p = window.__knotPerf?.();
    let gs = null; try { gs = g ? { stats: g.stats, cw: g.compileWorker ?? g.stats?.compileWorker, sw: g.switchedMs, fb: g.fallback } : null; } catch (e) { gs = String(e); }
    return JSON.stringify({ state: p?.state, settle: window.__knotSettle?.()?.phase, frames: window.__knotLoop?.()?.frames, gf: gs }).slice(0, 600);
  }).then((s) => st(`WAIT ${s}`), (e) => st(`WAIT eval failed ${e.message}`)), 30000);
  try {
    // K1456 S1e: PRELOAD=1 loads the page to its first gf pass, then loads it again, so every shot takes the warm
    // path (program from the profile cache). A shot whose first pass came after a cold compile (settle lag 18-30 s on
    // the stamp) and one that came from the cache (lag 1.0 s) differ by 12 px on A_4 fill on master alone.
    if (process.env.PRELOAD === "1" && mode === "gf") {
      await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("preload loaded");
      await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 && ["", "gone", "none", undefined].includes(globalThis.__knotGf?.stats?.compileLite), { timeout: 900000, polling: 300 }); st("preload gf pass");
    }
    await page.goto(url, { waitUntil: "load", timeout: 900000 }); st("loaded");
    await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 }); st("state ready");
    if (mode === "gf") { await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 && ["", "gone", "none", undefined].includes(globalThis.__knotGf?.stats?.compileLite), { timeout: 900000, polling: 300 }); st("gf pass"); }
  } finally { clearInterval(wd); }
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  }, SIMT);
  await sleep(2500);
  const still = await waitViewStill(page);
  if (mode === "gf") {
    for (let k = 0; k < 3; k++) {
      const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
      await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
      await sleep(600);
    }
  } else {
    const f0 = await page.evaluate(() => window.__knotLoop().frames);
    await page.waitForFunction((f) => window.__knotLoop().frames > f + 6, { timeout: 120000, polling: 200 }, f0);
    await sleep(600);
  }
  const info = await page.evaluate(async () => {
    const d = await window.__knotPhysDump({});
    const r = window.__knotRenderer();
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    const gl10 = (() => { const S = globalThis.__gl10; const g = S.g; const x = g?.getExtension('WEBGL_debug_renderer_info'); return { renderer: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : null, u32: [...new Set(S.u32)], u32n: S.u32.length, clr0: S.clr0, clrF: S.clrF }; })();
    return { gl10, hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), paintClock: r?.paintClock, stamp: stamp?.slice(0, 80),
      gf: globalThis.__knotGf ? { passes: globalThis.__knotGf.stats?.passes, composites: globalThis.__knotGf.stats?.composites, gpuMs: (() => { const g = globalThis.__knotGf.gpuMs; try { return Array.from(g ?? []).slice(-24); } catch { return String(g); } })() } : null };
  });
  const png = await page.screenshot({ type: "png" });
  const name = `${link}_${mode}_${process.env.TLK ?? "own"}_${tag}`;
  writeFileSync(join(outDir, `${name}.png`), png);
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ url, still, ...info }));
  console.log(`[${name}] GL10 ${JSON.stringify(info.gl10)}`); console.log(`[${name}] hash ${info.hash} simT ${info.simTime} gf ${JSON.stringify(info.gf)} stamp ${info.stamp}`);
  await page.close();
  return { name, hash: info.hash, view: info.view, file: join(outDir, `${name}.png`) };
}
function diff(fa, fb) {
  const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
  if (a.W !== b.W || a.H !== b.H) return { size: true };
  let any = 0, over = 0, max = 0;
  for (let i = 0; i < a.W * a.H; i++) {
    let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
    if (m > 0) any++;
    if (m > 24) over++;
    if (m > max) max = m;
  }
  return { any, over, max };
}
try {
  for (const link of LINKS) for (const mode of RENDERERS) {
    const shots = [];
    for (const b of B) shots.push(await shoot(b.base, link, mode, b.tag));
    for (let i = 1; i < shots.length; i++) {
      const why = viewGate(shots[0].view, shots[i].view);
      if (why) { const line = `REFUSED ${link} ${mode} ${shots[0].name} vs ${shots[i].name}: ${why}`; console.log(line); results.push(line); continue; }
      const d = diff(shots[0].file, shots[i].file);
      const line = `PAIR ${link} ${mode} ${shots[0].name} vs ${shots[i].name}: hash ${shots[0].hash === shots[i].hash ? "same" : "DIFF"} px ${d.any} over24 ${d.over} max ${d.max}`;
      console.log(line); results.push(line);
    }
  }
} finally { await browser.close(); writeFileSync(join(outDir, "pairs.txt"), results.join("\n") + "\n"); }

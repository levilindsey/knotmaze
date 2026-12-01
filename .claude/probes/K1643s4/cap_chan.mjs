// K1643 s4: cap40pin.mjs (K1482 s40) with WORKER=1: the physics worker (no &phw=0), interpolation off, so rp=gf's
// snapshot channel can open; logs the channel's state at each shot. Otherwise unchanged.
// K1581 (Muse batch 27 Run Y): cap34.mjs (K1482 s34b, copied whole) plus ONE addition, env PINVIEW.
// Two builds of one maze can land their fit cameras at two scales a few 1e-6 apart (the eased fitCur
// stops inside the camera's 0.01 px converged band; which landing a load gets follows its frame
// history, not its build - viewprobe27y.mjs: identical bounds and hash, the warm landing bit-equal
// to fitPlacement of those bounds, a cold load 6.1e-05 of scale above it). A session therefore pins
// its first load's still view: with PINVIEW=<a;b;c;d;tx;ty> (the gf_b2view.txt first line, ; for , so
// cap40's comma-split env list carries it), after the view settles this script sets the camera root (the renderer root's parent)
// root's scale/position to the pin before every shot and again after the B2 redraw (at the shot the
// camera has converged, so no updateCamera call overwrites it), and writes the view the load itself
// landed on to <name>_landview.txt. Without PINVIEW it behaves as cap34.mjs. K1482 s34b's header:
// s33's cap28.mjs plus a cost line per load (COST below). K1482: one frozen rest state of a link under rp=gf AND today's renderer, at 1600x900 DSF 2, plus the scene's sites.
// The K868 recipe (load, freeze, __knotStepUntil(SIMT), clocks pinned); each page is reloaded until its physics hash
// is HASH (when given; else the gf page's first hash becomes the target), so today | gf compare one state.
//
//   node .claude/probes/K1482/cap.mjs <base> <outDir> <profileDir> [query=3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1]
//     env HASH=<target>  SIMT=20  DSF=2  TRIES=6  TODAY=1 (also shoot today's renderer)  GF=1  FL=<fade> (sets fadeLength
//     live after the freeze, no reload)  WARM=1 (load gf once, wait for composites, no capture)
//   writes <outDir>/gf.png, today.png, sites.json ({hash, view, sites:[{site, kind, x, y (device px), wx, wy}]})
//   K1511: gives up after 240 s without a frame (FRAME_TIMEOUT_MS) and prints the page console + shader
//     compile errors (window.__shaderErrors, getShaderInfoLog) - a bad PATCHF exits non-zero. K1509: a
//     today-only shot (GF=0,TODAY=1, no __knotGf) completes. K1508: the first shot waits for the view to
//     settle (two consecutive samples, 250 ms apart, with the same physics hash and view transform).
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../view_still.mjs";
import { alignFreezeParity } from "../freeze_parity.mjs";
const [, , base, outDir, profileDir, query = "3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1"] = process.argv;
const SIMT = +(process.env.SIMT ?? 20), DSF = +(process.env.DSF ?? 2), TRIES = +(process.env.TRIES ?? 6);
const FRAME_TIMEOUT_MS = +(process.env.FRAME_TIMEOUT_MS ?? 240000);
let HASH = process.env.HASH ?? "";
// K1482 s5: PATCH=<json [[find, replace], ...]> rewrites the gf look program's source (probe-only term switches)
// K1482 s7: PATCHF=<json> does the same to the field programs (sources holding "#define MAXP")
const PATCHF = process.env.PATCHF ? JSON.parse((await import("node:fs")).readFileSync(process.env.PATCHF, "utf8")) : [];
const PATCH = process.env.PATCH ? JSON.parse((await import("node:fs")).readFileSync(process.env.PATCH, "utf8")) : [];
const PINVIEW = (process.env.PINVIEW ?? "").trim();
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", ...(process.env.PATCH || process.env.PATCHF ? ["--disable-gpu-watchdog"] : []), "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
async function load(gf) {
  const page = await browser.newPage();
  page.__capDiags = [];
  page.on("console", (m) => { const line = `[console.${m.type()}] ${m.text().slice(0, 500)}`; page.__capDiags.push(line); if (m.type() === "error") console.log(line.slice(0, 500)); });
  page.on("pageerror", (e) => { const line = `pageerror ${e.message.slice(0, 500)}`; page.__capDiags.push(line); console.log(line.slice(0, 200)); });
  await page.evaluateOnNewDocument(() => { window.__shaderErrors = []; if (window.__capCompileHooked) return; window.__capCompileHooked = true; if (typeof WebGL2RenderingContext === "undefined") return; const cs = WebGL2RenderingContext.prototype.compileShader; WebGL2RenderingContext.prototype.compileShader = function (sh) { cs.call(this, sh); try { if (!this.getShaderParameter(sh, this.COMPILE_STATUS)) { const log = this.getShaderInfoLog(sh) || "(empty shader info log)"; let srcHead = ""; try { srcHead = (this.getShaderSource(sh) || "").slice(0, 600); } catch {} (window.__shaderErrors ??= []).push({ log, srcHead }); } } catch {} }; });
  await page.evaluateOnNewDocument(() => { window.__srcs = []; if (typeof WebGL2RenderingContext === "undefined" || window.__srcHooked) return; window.__srcHooked = 1; const ss = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (sh, src) { if (src.includes("#define MAXP")) window.__srcs.push({ n: src.length, t: Math.round(performance.now()) }); return ss.call(this, sh, src); }; }); // K1482 s34b: the field programs' source sizes
  await page.evaluateOnNewDocument((POOL0) => { window.__knotLoopMode = "continuous"; window.__lost = 0; if (POOL0) globalThis.__knotGfOpts = { pool: false }; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (...a) { if (!this.__h) { this.__h = 1; this.addEventListener("webglcontextlost", () => { if (this.isConnected) window.__lost++; }); } return gc.apply(this, a); }; }, process.env.POOL === "0");
  if (PATCH.length || PATCHF.length) await page.evaluateOnNewDocument((PT, PF) => { const ss = WebGL2RenderingContext.prototype.shaderSource; window.__patchHits = {}; WebGL2RenderingContext.prototype.shaderSource = function (sh, src) { for (const [a, b] of src.includes("#define MAXP") ? PF : []) { const n = src.split(a).length - 1; window.__patchHits["F:" + a.slice(0, 40)] = (window.__patchHits["F:" + a.slice(0, 40)] ?? 0) + n; src = src.split(a).join(b); } if (src.includes("lkGap")) for (const [a, b] of PT) { const n = src.split(a).length - 1; window.__patchHits[a.slice(0, 40)] = (window.__patchHits[a.slice(0, 40)] ?? 0) + n; src = src.split(a).join(b); } return ss.call(this, sh, src); }; }, PATCH, PATCHF);
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  if (process.env.WORKER === "1") await page.evaluateOnNewDocument(() => { globalThis.__knotHostOpts = { interpolate: false }; });
  let q = `${query}${process.env.WORKER === "1" ? "" : "&phw=0"}&snd=none&prp=off`;
  if (gf) q += "&rp=gf"; else q = q.replace(/&gfh=1/, "");
  await page.goto(`${base}/?${q}`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  if (gf) { try { await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? -1) > 0 && (globalThis.__knotGf?.stats?.composites ?? 0) > 0, { timeout: FRAME_TIMEOUT_MS, polling: 300 }); } catch (e) { const diags = await collectDiags(page); console.error(`cap: no gf frame after ${FRAME_TIMEOUT_MS / 1000}s (switchedMs/composites never ready)`); for (const d of diags) console.error(d); const err = new Error(`cap: no gf frame after ${FRAME_TIMEOUT_MS}ms`); err.isFrameTimeout = true; throw err; } }
  const f0 = await page.evaluate(() => window.__knotLoop().frames);
  await page.waitForFunction((f) => window.__knotLoop().frames > f + 20, { timeout: FRAME_TIMEOUT_MS, polling: 300 }, f0);
  return page;
}
async function redraw(page, gf) {
  if (gf) {
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: FRAME_TIMEOUT_MS, polling: 200 }, c0);
  } else {
    const f0 = await page.evaluate(() => window.__knotLoop().frames);
    await page.waitForFunction((f) => window.__knotLoop().frames > f + 6, { timeout: 900000, polling: 200 }, f0);
  }
  await sleep(700);
}
async function collectDiags(page) {
  const out = [...(page.__capDiags ?? [])];
  try { const serr = await page.evaluate(() => (window.__shaderErrors ?? []).map((e) => `shader compile error: ${e.log}\nshader head: ${(e.srcHead ?? "").slice(0, 300)}`)); out.push(...serr); } catch {}
  return out;
}
async function waitViewSettled(page) {
  // K1529: the shared bit-still wait (10 equal world transforms, 200 ms apart; K1508's two
  // samples 250 ms apart could agree while the fit ease still crept below their resolution).
  const st = await waitViewStill(page);
  if (!st) { console.log(T(), "view settle timeout, shooting anyway"); return null; }
  const h = await page.evaluate(async () => { const d = await window.__knotPhysDump(); const hh = d?.hashes ?? d; return String(hh?.all ?? JSON.stringify(hh).slice(0, 80)); }).catch(() => "?");
  console.log(T(), `view settled ${h}`);
  return { h, still: st };
}
async function freeze(page) {
  return page.evaluate(async (t) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump();
    const h = d?.hashes ?? d; return String(h?.all ?? JSON.stringify(h).slice(0, 80));
  }, SIMT);
}
// K1482 s34b: the cost line: gf's switch time (first gf frame, ms from navigation), passes, every table build's ms
// (n, median, min, max) and the field programs' sources handed to shaderSource (count, total chars, sizes).
const COST = () => { const g = globalThis.__knotGf; const st = g?.stats ?? {}; const tm = [...(st.tablesMs ?? [])].sort((a, b) => a - b); const S = window.__srcs ?? []; return JSON.stringify({ switchedMs: st.switchedMs, passes: st.passes, tms: tm.length ? { n: tm.length, med: +tm[tm.length >> 1].toFixed(1), min: +tm[0].toFixed(1), max: +tm[tm.length - 1].toFixed(1) } : null, src: { n: S.length, chars: S.reduce((s, x) => s + x.n, 0), sizes: [...new Set(S.map((x) => x.n))] } }); };
async function shoot(gf, name) {
  for (let k = 0; k < TRIES; k++) {
    const page = await load(gf);
    if (process.env.WARM === "1") { console.log(T(), `warm ${gf ? "gf" : "today"} ok, lost ${await page.evaluate(() => window.__lost)}, cost ${await page.evaluate(COST)}`); await page.close(); return true; }
    await alignFreezeParity(page, SIMT);
    const h = await freeze(page);
    if (HASH && h !== HASH) { console.log(T(), `${name}: hash ${h} != ${HASH}, reload`); await page.close(); continue; }
    if (!HASH) HASH = h;
    await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }" });
    if (process.env.FL) await page.evaluate((v) => { window.__knotRenderer().fadeLength = v; }, +process.env.FL);
    await sleep(1500);
    await redraw(page, gf);
    await waitViewSettled(page);
    const applyPin = async () => { if (!PINVIEW) return; await page.evaluate((pin) => { const v = pin.split(";").map(Number); const R = window.__knotRenderer(); const cam = R.root.parent; cam.scale.set(v[0], v[3]); cam.position.set(v[4], v[5]); R.root.scale.set(1, 1); R.root.position.set(0, 0); }, PINVIEW); };
    await page.mouse.move(2, 2); // before the pin: a mouse move is input, and one updateCamera step would restore fitCur over the pin
    if (gf && PINVIEW) {
      const landed = await page.evaluate(() => { const w = window.__knotRenderer().root.worldTransform; return [w.a, w.b, w.c, w.d, w.tx, w.ty].map((x) => x.toPrecision(17)).join(","); });
      writeFileSync(join(outDir, `${name}_landview.txt`), `${landed}\n`);
      await applyPin();
      await redraw(page, gf);
      await applyPin();
    }
    await page.screenshot({ path: join(outDir, `${name}.png`) });
    console.log(T(), `${name}: chan ${await page.evaluate(() => { const s = globalThis.__knotGf?.stats ?? {}; return JSON.stringify({ chan: s.chan, opens: s.chanOpens, builds: s.chanBuilds, rebuilds: s.rebuilds }); })}`);
    if (process.env.FLS) for (const v of process.env.FLS.split("/")) { await page.evaluate((v) => { window.__knotRenderer().fadeLength = v; }, +v); await sleep(800); await redraw(page, gf); await page.screenshot({ path: join(outDir, `${name}_fls${v}.png`) }); console.log(T(), `fls ${v}: fadeLength ${await page.evaluate(() => window.__knotRenderer().fadeLength)}, home ${await page.evaluate(() => JSON.stringify(globalThis.__knotGf?.home ?? null))}`); }
    if (gf && process.env.FILL === "1") { await page.evaluate(() => { window.__knotRenderer().threadLook = 0; }); await applyPin(); await redraw(page, gf); await applyPin(); await page.screenshot({ path: join(outDir, `${name}_fill.png`) }); await page.evaluate(() => { window.__knotRenderer().threadLook = 1; }); await applyPin(); await redraw(page, gf); await applyPin(); }
    // K1482 s23: B2=1 shoots the border look again, last, as <name>_b2.png (the first shot can catch the load's last
    // transition: two loads of one build differed by 22183 px there, background speckle and marker rims, 0 px in fill)
    // It first waits for a bit-exact still view (the root's world transform equal over 10 polls 200 ms apart, frames
    // running: probes.md K431) and writes that view to <name>_b2view.txt.
    if (gf && process.env.B2 === "1") {
      await sleep(Number(process.env.B2MS ?? 3000));
      const vw = () => page.evaluate(() => { const w = window.__knotRenderer().root.worldTransform; return [w.a, w.b, w.c, w.d, w.tx, w.ty].map((x) => x.toPrecision(17)).join(","); });
      let last = "", same = 0; const tv = Date.now();
      while (same < 10 && Date.now() - tv < 60000) { const v = await vw(); same = v === last ? same + 1 : 0; last = v; await sleep(200); }
      await redraw(page, gf);
      let v2 = await vw();
      if (PINVIEW) {
        await applyPin();
        await redraw(page, gf);
        await applyPin();
        v2 = await vw();
        writeFileSync(join(outDir, `${name}_landview.txt`), (await import("node:fs")).readFileSync(join(outDir, `${name}_landview.txt`), "utf8") + `${last} (B2 poll, reverted landing)\n`);
      }
      await page.screenshot({ path: join(outDir, `${name}_b2.png`) });
      writeFileSync(join(outDir, `${name}_b2view.txt`), `${PINVIEW ? v2 : last}\n${v2}\nstill ${same >= 10} after ${Date.now() - tv} ms\n`);
      // K1643 s4: MAINSHOT=1 shoots the same frozen state again through main's path (the channel off, main's
      // update, a posted build) as <name>_main.png: a same-page A/B of the channel against the posted path.
      if (process.env.MAINSHOT === "1") {
        // The tables and main's samples, digested (chan_exact.mjs's CAP), channel shot against main shot.
        const DG = () => {
          const r = window.__knotRenderer(); const g = window.__knotGf;
          const fnv = (u8) => { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
          const bytes = (v) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
          const o = {};
          r.chainSamples.forEach((x, c) => { if (x) o[`s${c}`] = [x.count, x.totalLength, fnv(bytes(x.positions.subarray(0, x.count * 2)))].join(" "); });
          for (const [k, v] of Object.entries(g.tables ?? {})) if (k !== "ms") o[`T.${k}`] = ArrayBuffer.isView(v) ? fnv(bytes(v)) : JSON.stringify(v);
          for (const k of ["kd", "kcv"]) { const v = r[k]; o[`r.${k}`] = ArrayBuffer.isView(v) ? fnv(bytes(v)) : Array.isArray(v) ? fnv(new Uint8Array(Float64Array.from(v.flat(2).map(Number)).buffer)) : typeof v; }
          const gs = g.stats ?? {}; for (const k of Object.keys(gs)) if (/^(lk|pt|gw)/.test(k) && !Array.isArray(gs[k])) o[`g.${k}`] = JSON.stringify(gs[k]);
          for (const k of ["updateCount", "paintClock", "pulseBorn", "fadeLength", "threadLook", "revealOn", "fxLive", "lean"]) o[`r.${k}`] = JSON.stringify(r[k]);
          return o;
        };
        const dC = await page.evaluate(DG);
        const n0 = await page.evaluate(() => window.__knotGf.stats.rebuilds);
        await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), chan: false }; window.__knotGf.redraw(); });
        await sleep(300);
        await page.evaluate(() => { window.__knotRenderer().update(); window.__knotGf.rebuild(); });
        const t1 = Date.now();
        while (Date.now() - t1 < 10000 && (await page.evaluate(() => window.__knotGf.stats.rebuilds)) <= n0) await sleep(50);
        await sleep(1500);
        await applyPin(); await redraw(page, gf); await applyPin();
        await page.screenshot({ path: join(outDir, `${name}_main.png`) });
        console.log(`${name}: main-path shot, chan "${await page.evaluate(() => window.__knotGf.stats.chan)}", rebuilds ${n0} -> ${await page.evaluate(() => window.__knotGf.stats.rebuilds)}`);
        const dM = await page.evaluate(DG);
        const dk = Object.keys({ ...dC, ...dM }).filter((k) => dC[k] !== dM[k]);
        console.log(`${name}: channel vs main digests differ at ${dk.length}: ${dk.slice(0, 12).map((k) => `${k} ${String(dC[k]).slice(0, 24)} | ${String(dM[k]).slice(0, 24)}`).join("; ")}`);
      }
    }
    if (gf || !process.env.GF || process.env.GF === "0") {
      const S = await page.evaluate(async () => {
        const R = window.__knotRenderer(); const root = R.root; let o = root; // world -> CSS through the root's transform
        const wt = root.worldTransform; const dpr = window.devicePixelRatio;
        const toDev = (x, y) => [(wt.a * x + wt.c * y + wt.tx) * dpr, (wt.b * x + wt.d * y + wt.ty) * dpr];
        const sites = [];
        const ps = window.__knotPS?.() ?? null;
        const pos = (c, i) => { const s = R.chainSamples[c]; return [s.positions[2 * i], s.positions[2 * i + 1]]; };
        (R.junctionArms ?? []).forEach((j, k) => {
          let sx = 0, sy = 0, n = 0;
          for (const a of j.arms) { const ss = R.chainSamples[a.chain]; if (!ss) continue;  }
          sites.push({ site: `j${k}`, kind: "junction", arms: j.arms.length, nA: n, wx: n ? sx / n : null, wy: n ? sy / n : null, particles: [...j.particles] });
        });
        const fused = R.chainTipFused ?? [];
        fused.forEach((f, c) => { const s = R.chainSamples[c]; if (!s || !f) return; if (f[0]) { const p = pos(c, 0); sites.push({ site: `t${c}s`, kind: "tail", wx: p[0], wy: p[1] }); } if (f[1]) { const p = pos(c, s.count - 1); sites.push({ site: `t${c}e`, kind: "tail", wx: p[0], wy: p[1] }); } });
        return { sites, toDevA: [wt.a * dpr, wt.b * dpr, wt.c * dpr, wt.d * dpr, wt.tx * dpr, wt.ty * dpr], dpr, scale: root.scale.x, h: R.style.threadWidth / 2, fade: R.fadeLength, lost: window.__lost };
      });
      // junction centres from the physics particles when the samples did not give one
      const ex = await page.evaluate(() => ({ pos: Array.from(window.__knotPS?.()?.positions ?? []) }));
      for (const s of S.sites) if (s.kind === "junction" && (s.wx == null) && ex.pos.length) { let x = 0, y = 0; for (const p of s.particles) { x += ex.pos[2 * p]; y += ex.pos[2 * p + 1]; } s.wx = x / s.particles.length; s.wy = y / s.particles.length; }
      const A = S.toDevA;
      for (const s of S.sites) { s.x = A[0] * s.wx + A[2] * s.wy + A[4]; s.y = A[1] * s.wx + A[3] * s.wy + A[5]; delete s.particles; }
      if (gf && process.env.TABLES === "1") { const TT = await page.evaluate(() => { const T = globalThis.__knotGf.tables; const o = {}; for (const [k, v] of Object.entries(T)) { if (ArrayBuffer.isView(v)) o[k] = { __t: v.constructor.name, v: Array.from(v, (x) => (x === Infinity ? "Inf" : x === -Infinity ? "-Inf" : x !== x ? "NaN" : x)) }; else o[k] = v; } return o; }); writeFileSync(join(outDir, `tables_${name}.json`), JSON.stringify(TT)); }
      if (gf && process.env.SCENE === "1") { const SC = await page.evaluate(async () => { const enc = (v) => { if (ArrayBuffer.isView(v)) return { __t: v.constructor.name, v: Array.from(v, (x) => (x === Infinity ? "Inf" : x === -Infinity ? "-Inf" : x !== x ? "NaN" : x)) }; if (Array.isArray(v)) return v.map(enc); if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = enc(x); return o; } if (typeof v === "number" && !Number.isFinite(v)) return v !== v ? "NaN" : v > 0 ? "Inf" : "-Inf"; return v; }; const r = await window.__knotSceneExport({ name: "k1482s4" }); return enc(r.scene); }); writeFileSync(join(outDir, `scene_${name}.json`), JSON.stringify(SC)); }
      // K1482 s8: DUMPGW=1 writes GfGapTable's source (gf_app.ts gwSnap's fields) and today's chainCuts / underWindows
      if (process.env.DUMPGW === "1") { const GW = await page.evaluate(() => { const enc = (v) => { if (ArrayBuffer.isView(v)) return { __t: v.constructor.name, v: Array.from(v, (x) => (x === Infinity ? "Inf" : x === -Infinity ? "-Inf" : x !== x ? "NaN" : x)) }; if (v instanceof Map) return { __m: [...v.entries()].map(([k, x]) => [k, enc(x)]) }; if (Array.isArray(v)) return v.map(enc); if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = enc(x); return o; } if (typeof v === "number" && !Number.isFinite(v)) return v !== v ? "NaN" : v > 0 ? "Inf" : "-Inf"; return v; }; const r = window.__knotRenderer(); return enc({ kd: r.kd, kcv: r.kcv, chainSamples: r.chainSamples.map((s) => (s ? { positions: s.positions, count: s.count } : null)), crossings: r.ps.crossings.map((c) => ({ overChain: c.over.chain, overCtrl: r.renderCtrl(c.over), underChain: c.under.chain, underCtrl: r.renderCtrl(c.under) })), style: { threadWidth: r.style.threadWidth, casingWidth: r.style.casingWidth }, fadeLength: r.fadeLength, FILLET_REACH_PER_HALF: r.FILLET_REACH_PER_HALF, cuspRadius: r.cuspRadius, junctionArcCtrls: r.junctionArcCtrls, chainCuts: r.chainCuts, underWindows: r.underWindows }); }); writeFileSync(join(outDir, `gw_${name}.json`), JSON.stringify(GW)); }
      writeFileSync(join(outDir, `sites_${name}.json`), JSON.stringify({ hash: h, query, simT: SIMT, ...S }, null, 1));
    }
    let poolInfo = ""; try { poolInfo = await page.evaluate(() => { const g = globalThis.__knotGf; if (!g) return JSON.stringify({ hits: window.__patchHits ?? null, tms: [], wms: null, pool: null, home: null, homeOn: null }); return JSON.stringify({ hits: window.__patchHits, tms: (g.stats?.tablesMs ?? []).slice(-4).map((v) => +v.toFixed(1)), wms: Array.isArray(g.stats?.workMs) ? g.stats.workMs.slice(-4).map((v) => +v.toFixed(1)) : g.stats?.workMs, pool: g.stats?.pool, home: g.home, homeOn: g.tables?.homeOn }); }); } catch (e) { poolInfo = `(pool info unavailable: ${(e.message ?? String(e)).slice(0, 120)})`; }
    console.log(T(), `${name}: hash ${h}, lost ${await page.evaluate(() => window.__lost)}, pool ${poolInfo}, cost ${await page.evaluate(COST)}`);
    await page.close();
    return true;
  }
  console.log(T(), `${name}: no load reached ${HASH}`);
  return false;
}
try {
  if (process.env.GF !== "0") await shoot(true, process.env.FL ? `gf_fl${process.env.FL}` : "gf");
  if (process.env.TODAY === "1") await shoot(false, process.env.FL ? `today_fl${process.env.FL}` : "today");
} finally { await browser.close(); }
console.log(T(), "done", HASH);

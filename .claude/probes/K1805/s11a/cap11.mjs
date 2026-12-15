// K1805 s11a (cap11.mjs): scripts/gf_same/cap.mjs with a third tag kind, au (&gfb=auto), for the drag pose under
// auto; run it directly (node cap11.mjs <outDir> <profileDir> <base> gl,au) and compare with scripts/gf_same/cmp.mjs.
// K1805 s5 (the sameness kit, capture half): loads each scene on one build per backend tag, freezes it at rest and in
// one drag pose, and writes, per scene x pose x tag, gf's packed targets raw (cj, half, out: Uint32 RGBA, gzipped) and
// the final canvas (a page screenshot with the DOM chrome hidden). hooks.js finds and reads the targets; nothing in
// src/ changes, so any build works (master's WebGL, s2's `gfb=wgpu`).
//   node scripts/gf_same/cap.mjs <outDir> <profileDir> <base> <tag>[,<tag>...]
//     tag: gl, gl2, ... loads the plain link (WebGL); wg, wg2, ... adds &gfb=wgpu. A second tag of one backend is a
//     second load (the control: a backend against itself must come out 0).
//   env SCENES=A_4,D_1,L,daily  POSES=rest,drag  SIMT=40  W=1200 H=800 DSF=2  PRELOAD=1  CHROME_LOG=0
// The load is s2's capwg.mjs (K1803 cap.mjs's at-rest shot): warm second load, freeze at SIMT through the parity
// aligner, intro waited out, clocks pinned, a bit-still view, three gf redraws. The drag pose (plan 4.5): grab the
// particle at a third of the count, move it +2.5 ctrl in x twice, stepping to SIMT+0.25 and SIMT+0.5 (30 frames),
// keep it held, frozen. Every capture's json keeps the physics hash and the view, so cmp.mjs compares a pair only at
// one state and one view (view_gate.mjs).
import puppeteer from "puppeteer-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { alignFreezeParity } from "../../freeze_parity.mjs";
import { waitViewStill } from "../../view_still.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [, , outDir, profileDir, base, tagList] = process.argv;
if (!outDir || !profileDir || !base || !tagList) { console.error("usage: cap.mjs <outDir> <profileDir> <base> <tag>[,<tag>...]"); process.exit(2); }
const TAGS = tagList.split(",").filter(Boolean);
const SIMT = +(process.env.SIMT ?? 40), DSF = +(process.env.DSF ?? 2), W = +(process.env.W ?? 1200), H = +(process.env.H ?? 800);
export const LINKQ = { A_4: "4.FGH1HtvQeDjm6e4BII", L: "3.FCBQ1H6L4-6NPbeg8HHN09w", D_1: "1&tlk=border", daily: "daily=1" };
const SCENES = (process.env.SCENES ?? "A_4,D_1,L,daily").split(",").filter(Boolean);
const POSES = (process.env.POSES ?? "rest,drag").split(",").filter(Boolean);
// The tags whose captures also dump gf's tables (`__knotGf.tables`, typed arrays raw + a json of the rest) and the
// world-to-device transform, for ref.mjs's float64 evaluation (eval.ts GfEval). Default: the first WebGL tag.
const TABLES = (process.env.TABLES ?? TAGS.find((t) => !t.startsWith("wg")) ?? "").split(",").filter(Boolean);
const HOOKS = readFileSync(join(here, "../../../../scripts/gf_same/hooks.js"), "utf8");
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const say = (m) => console.log(`${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", `--window-size=${W + 60},${H + 200}`,
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    // CHROME_LOG=1: Chrome's own log (GPU process, Dawn) to <profileDir>/chrome_debug.log; copy it out before the
    // profile is deleted (s5b item 4: run1's "Failed to create WebGPU Context Provider" left no Chrome-side record)
    ...(process.env.CHROME_LOG === "1" ? ["--enable-logging", "--v=0"] : [])],
});

async function redraws(page) {
  for (let k = 0; k < 3; k++) {
    const c0 = await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await page.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
    await sleep(600);
  }
}

// Pull one gzipped blob out of the page in 8 MB slices.
async function pull(page, key) {
  const n = await page.evaluate((k) => globalThis.__gfSame.blobs[k].length, key);
  const parts = [];
  for (let at = 0; at < n; at += 8 << 20) parts.push(Buffer.from(await page.evaluate((k, a, m) => globalThis.__gfSame.slice(k, a, m), key, at, 8 << 20), "base64"));
  await page.evaluate((k) => globalThis.__gfSame.drop(k), key);
  return Buffer.concat(parts);
}

// Which uint texture is cj, half and out on this page, from the hooks' logs.
async function roles(page, wg) {
  return page.evaluate((isWg) => {
    const S = globalThis.__gfSame;
    if (isWg) {
      const live = S.wg.tex.filter((t) => !t.dead);
      const tri = live.slice(-3);
      const last = S.wg.passes.filter((p) => p.uint).slice(-3).map((p) => p.tex);
      const sc = S.wg.passes.filter((p) => p.uint && p.scissor).slice(-1)[0]?.scissor ?? null;
      return { cj: tri[0]?.id ?? 0, half: tri[1]?.id ?? 0, out: tri[2]?.id ?? 0, sizes: tri.map((t) => [t.w, t.h]), lastPasses: last, scissor: sc, nTex: S.wg.tex.length, nLive: live.length };
    }
    const d = S.gl.draws;
    const lastOf = (r) => { for (let k = d.length - 1; k >= 0; k--) if (d[k].role === r) return d[k]; return null; };
    const C = lastOf("C"), A = lastOf("A"), B = lastOf("B");
    // The last frame's uint draws: everything after the last composite but one.
    const comps = d.map((x, k) => (x.role === "comp" ? k : -1)).filter((k) => k >= 0);
    const from = comps.length >= 2 ? comps[comps.length - 2] + 1 : 0;
    const frame = d.slice(from, comps.length ? comps[comps.length - 1] + 1 : d.length).map((x) => `${x.role}:${x.tex}${x.scissor ? "@" + x.scissor.join(",") : ""}`);
    return { cj: C?.tex ?? 0, half: A?.tex ?? 0, out: B?.tex ?? 0, sizes: S.gl.tex.map((t) => [t.id, t.w, t.h]), frame: frame.slice(-40), scissor: B?.scissor ?? null, nTex: S.gl.tex.length };
  }, wg);
}

async function capture(page, scene, pose, tag, wg) {
  const stem = `${scene}_${pose}_${tag}`;
  await page.evaluate(() => { window.__knotRenderer().update(); });
  await redraws(page);
  await page.evaluate(() => { for (const el of document.body.querySelectorAll("*")) if (el.tagName !== "CANVAS" && !el.querySelector("canvas")) el.style.visibility = "hidden"; });
  await sleep(300);
  writeFileSync(join(outDir, `${stem}.png`), await page.screenshot({ type: "png" }));
  const ro = await roles(page, wg);
  const files = {};
  for (const r of ["cj", "half", "out"]) {
    if (!ro[r]) { files[r] = null; continue; }
    const meta = await page.evaluate(async (isWg, id, key) => {
      const S = globalThis.__gfSame;
      const g = isWg ? await S.wg.read(id) : S.gl.read(id);
      const n = await S.stash(key, g.data);
      return { w: g.w, h: g.h, rows: g.rows, gz: n };
    }, wg, ro[r], `${stem}_${r}`);
    const buf = await pull(page, `${stem}_${r}`);
    writeFileSync(join(outDir, `${stem}_${r}.u32.gz`), buf);
    files[r] = meta;
  }
  if (TABLES.includes(tag)) {
    const tm = await page.evaluate(async (key) => {
      const T = globalThis.__knotGf?.tables; if (!T) return null;
      const r = window.__knotRenderer(), wt = r.root.worldTransform, dpr = devicePixelRatio;
      const keys = {}, parts = []; let off = 0;
      for (const [k, v] of Object.entries(T)) {
        if (ArrayBuffer.isView(v)) {
          const pad = (8 - (off % 8)) % 8; if (pad) { parts.push(new Uint8Array(pad)); off += pad; }
          keys[k] = { t: v.constructor.name, off, n: v.length }; parts.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); off += v.byteLength;
        } else if (typeof v === "number") keys[k] = { num: Number.isFinite(v) ? v : String(v) };
        else if (v === null || typeof v === "boolean" || typeof v === "string") keys[k] = { v };
        else if (v !== undefined) keys[k] = { skipped: Object.prototype.toString.call(v) };
      }
      const all = new Uint8Array(off); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
      const gz = await globalThis.__gfSame.stash(key, all);
      return { keys, bytes: off, gz, A: [wt.a * dpr, wt.b * dpr, wt.c * dpr, wt.d * dpr, wt.tx * dpr, wt.ty * dpr], fadeLength: r.fadeLength,
        home: globalThis.__knotGf.home ?? null, gfHome: globalThis.__knotGfHome ?? null };
    }, `${stem}_tables`);
    if (tm) {
      writeFileSync(join(outDir, `${stem}_tables.bin.gz`), await pull(page, `${stem}_tables`));
      writeFileSync(join(outDir, `${stem}_tables.json`), JSON.stringify(tm, null, 1));
      const sk = Object.entries(tm.keys).filter(([, v]) => v.skipped).map(([k, v]) => `${k}:${v.skipped}`);
      say(`${stem}: tables ${tm.bytes} B (gz ${tm.gz})${sk.length ? `; not dumped: ${sk.join(", ")}` : ""}`);
    } else say(`${stem}: no gf tables to dump`);
  }
  const info = await page.evaluate(async () => {
    const d = await window.__knotPhysDump({});
    const g = globalThis.__knotGf; const w = globalThis.__knotGfWg ?? null;
    const stamp = [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? "")) ?? null;
    return { hash: d.hashes.all, simTime: d.simTime, view: window.__knotView(), stamp: stamp?.slice(0, 90), backend: globalThis.__knotGfBackend ?? null,
      gf: g ? { passes: g.stats?.passes, composites: g.stats?.composites, fallback: g.stats?.fallback ?? null } : null,
      wg: w ? { fail: w.fail ?? null, draws: w.draws, comps: w.comps, adapter: w.adapter ?? null } : null,
      lost: globalThis.__gfSame.gl.lost ?? 0, dpr: devicePixelRatio };
  });
  const still = await waitViewStill(page, { polls: 3, gapMs: 100, timeoutMs: 5000 });
  writeFileSync(join(outDir, `${stem}.json`), JSON.stringify({ scene, pose, tag, wg, roles: ro, files, still: still?.v ?? null, ...info }, null, 1));
  say(`${stem}: backend ${info.backend} hash ${info.hash} sim ${info.simTime} view ${JSON.stringify(info.view)} roles ${ro.cj}/${ro.half}/${ro.out} ${JSON.stringify(files.out)} wg ${JSON.stringify(info.wg)}`);
}

async function drag(page) {
  const g = await page.evaluate(async (t) => {
    const ps = window.__knotPS();
    const K = Math.floor(ps.particleCount / 3);
    const x = ps.positions[2 * K], y = ps.positions[2 * K + 1];
    const gi = ps.grab(x, y, 0.7);
    const step = async (dx, tt) => { const gg = ps.grabbed; ps.dragTo(ps.positions[2 * gg] + dx, ps.positions[2 * gg + 1]); await window.__knotStepUntil(tt); };
    if (gi >= 0) { await step(2.5, t + 0.25); await step(2.5, t + 0.5); }
    return { K, gi, grabbed: ps.grabbed, x, y };
  }, SIMT);
  if (g.gi < 0) throw new Error(`drag: no particle under ${g.x},${g.y}`);
  await sleep(1500);
  await waitViewStill(page);
  return g;
}

let curPage = null; // the load in progress, so a failed one can be closed and the run go on
async function load(scene, tag) {
  const wg = /^(wg|au)/.test(tag); // s11a: au = &gfb=auto (a profile with no record: WebGPU, "auto")
  const page = await browser.newPage();
  curPage = page;
  const errs = [];
  page.on("pageerror", (e) => { errs.push(e.message); say(`[${scene} ${tag}] pageerror ${e.message}`); });
  page.on("console", (m) => { const t = m.text(); if (/K1805|webgpu|WebGPU/.test(t) || m.type() === "error") say(`[${scene} ${tag}] console.${m.type()} ${t.slice(0, 300)}`); });
  await page.evaluateOnNewDocument(HOOKS);
  await page.evaluateOnNewDocument((clear) => { window.__knotLoopMode = "continuous"; try { if (clear) localStorage.clear(); localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} }, scene === "daily");
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF });
  const url = `${base}/?${LINKQ[scene]}&snd=none&phw=0&prp=off&fw=0${/^au/.test(tag) ? "&gfb=auto" : wg ? "&gfb=wgpu" : ""}`;
  if (process.env.PRELOAD !== "0") {
    await page.goto(url, { waitUntil: "load", timeout: 900000 });
    await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 900000, polling: 300 });
    say(`${scene} ${tag} preload gf pass`);
  }
  await page.goto(url, { waitUntil: "load", timeout: 900000 });
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 900000, polling: 300 });
  if (wg) await page.waitForFunction(() => (globalThis.__knotGfWg?.comps ?? 0) > 0 || !!globalThis.__knotGfWg?.fail, { timeout: 900000, polling: 300 }).catch(() => say(`${scene} ${tag}: no WebGPU composite in 900 s`));
  say(`${scene} ${tag} gf pass`);
  await alignFreezeParity(page, SIMT);
  await page.evaluate(async (t) => { await window.__knotPhysFreeze(true); await window.__knotStepUntil(t); }, SIMT);
  await page.waitForFunction(() => { const r = window.__knotReveal?.(); return !r || (r.done && !r.fxAlive); }, { timeout: 120000, polling: 200 });
  await page.evaluate(() => {
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  });
  await sleep(2500);
  await waitViewStill(page);
  await page.mouse.move(W - 2, H - 2);
  return { page, wg, url, errs };
}

const summary = [];
try {
  for (const scene of SCENES) for (const tag of TAGS) try {
    const { page, wg, url, errs } = await load(scene, tag);
    const rec = { scene, tag, url, poses: {} };
    for (const pose of POSES) {
      if (pose === "drag") rec.drag = await drag(page);
      await capture(page, scene, pose, tag, wg);
      rec.poses[pose] = true;
    }
    if (wg) {
      rec.compile = await page.evaluate(async () => { const S = globalThis.__gfSame; return { mods: await S.wg.compileInfo(), pipes: S.wg.pipes.map((p) => ({ vs: p.vs, fs: p.fs, state: p.state, err: p.err, ms: p.t1 ? +(p.t1 - p.t0).toFixed(1) : null })), adapter: S.wg.adapter ?? null }; });
      say(`${scene} ${tag} modules ${rec.compile.mods.length} (errors ${rec.compile.mods.reduce((a, m) => a + m.errors, 0)}, warnings ${rec.compile.mods.reduce((a, m) => a + m.warnings, 0)}), pipelines ${rec.compile.pipes.length} (rejected ${rec.compile.pipes.filter((p) => p.state === "rejected").length}, pending ${rec.compile.pipes.filter((p) => p.state === "pending").length})`);
    }
    rec.errs = errs;
    writeFileSync(join(outDir, `${scene}_${tag}_load.json`), JSON.stringify(rec, null, 1));
    summary.push(rec);
    await page.close();
  } catch (e) {
    // One failed load (a timeout, a WebGPU context that never came up) is recorded and the run goes on.
    const st = await curPage?.evaluate(() => ({ wgFail: globalThis.__knotGfWg?.fail ?? null, backend: globalThis.__knotGfBackend ?? null, passes: globalThis.__knotGf?.stats?.passes ?? null, comps: globalThis.__knotGfWg?.comps ?? null })).catch((x) => ({ evalError: String(x).slice(0, 200) }));
    say(`${scene} ${tag} LOAD FAILED: ${String(e?.message ?? e).slice(0, 300)}; page ${JSON.stringify(st)}`);
    writeFileSync(join(outDir, `${scene}_${tag}_load.json`), JSON.stringify({ scene, tag, failed: String(e?.message ?? e), page: st }, null, 1));
    process.exitCode = 1;
    await curPage?.close().catch(() => {});
  }
} finally {
  await browser.close();
}
say(`done: ${summary.length} loads`);

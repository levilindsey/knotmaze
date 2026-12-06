// diag1206 coldload: one load of a link, cold (fresh profile) or warm (PROFILE=<kept dir>), and where its time goes.
// Built on K1673 s2's cwdiag.mjs (the gf compile worker's messages, the per-link seconds, CONT=1) plus:
//  - a light WebGL2 wrapper on the page's contexts (not the workers'): per program its fragment length and
//    SHADER_NAME, link issue time, the first LINK_STATUS read (and how long that call blocked), the first
//    COMPLETION_STATUS true, the first draw (and how long it blocked); every wrapped call over 50 ms;
//  - main-thread blocks: PerformanceObserver longtask entries, setInterval(50) gaps over 250 ms, rAF gaps over
//    250 ms (rAF also stalls when the GPU process does not ack frames, so rAF gap - interval gap = a GPU stall);
//  - webglcontextlost / restored on any canvas in the document (capture on window: Pixi's detached test canvas
//    is not seen);
//  - __knotPerf().state changes (100 ms poll in the page);
//  - TRACE=1: a CDP trace (gpu categories only) reduced by trace_sum.mjs.
//   node cold.mjs <base> <query> <outDir> <name> [seconds=180]
//   env PROFILE (kept profile = warm), KEEP=1 (keep a fresh profile), CONT=1 (run on after the switch until the
//   compile worker posts all/error), VP=phone|desk (default phone), WD=0 (--disable-gpu-watchdog), SHOT=1 (screenshots at 3 s, 30 s and 3 s after the switch; SHOTS=30,60,75 sets the pre-switch times, w<s> names, with the sleep state), TRACE=1
import puppeteer from "puppeteer-core";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";

const [, , base, query, outDir, name, sArg] = process.argv;
const LIMIT = +(sArg ?? 180) * 1000;
const fresh = !process.env.PROFILE;
const profileDir = process.env.PROFILE ?? join(tmpdir(), `diag-coldload-${name}-${process.pid}`);
const VP = process.env.VP ?? "phone";
mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: false, userDataDir: profileDir,
  protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
    VP === "phone" ? "--window-size=520,900" : "--window-size=1660,1060", "--enable-logging", "--v=0",
    ...(process.env.WD === "0" ? ["--disable-gpu-watchdog"] : []),
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const out = { base, query, name, vp: VP, profile: profileDir, fresh, polls: [], errs: [], cw: null };
let gpuPids = new Set();
const gpuPid = async () => {
  try {
    const { execSync } = await import("node:child_process");
    const tag = profileDir.split(/[\\/]/).pop();
    const s = execSync(`pwsh -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name='chrome.exe'\\" | Where-Object { $_.CommandLine -like '*type=gpu-process*' -and $_.CommandLine -like '*${tag}*' } | ForEach-Object { $_.ProcessId }"`, { encoding: "utf8", timeout: 20000 });
    return s.split(/\s+/).filter(Boolean).map(Number);
  } catch { return []; }
};
try {
  const page = await browser.newPage();
  if (VP === "phone") await page.setViewport({ width: 411, height: 753, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  else await page.setViewport({ width: 1600, height: 960, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    globalThis.__knotHostOpts = { interpolate: false };
    const now = performance.now.bind(performance);
    const D = (globalThis.__dg = { progs: [], slow: [], lt: [], ig: [], rg: [], ctx: [], st: [], firstDraw: -1 });
    // the compile worker's messages (cwdiag)
    const W = globalThis.Worker;
    const rec = { log: [], sources: null, created: -1, workers: [] };
    globalThis.__cw = rec;
    globalThis.Worker = class extends W {
      constructor(url, opts) {
        super(url, opts);
        rec.workers.push({ t: now(), name: opts?.name ?? "", url: String(url).slice(-60) });
        if (opts?.name !== "knot-gf-compile") return;
        rec.created = now();
        const pm = this.postMessage.bind(this);
        this.postMessage = (m, t) => {
          if (m?.sources) { rec.sources = m.sources; rec.log.push({ t: now(), dir: "in", n: m.sources.length }); }
          if (m?.order) rec.log.push({ t: now(), dir: "in", order: m.order.slice() });
          return pm(m, t);
        };
        this.addEventListener("message", (e) => rec.log.push({ t: now(), dir: "out", ...e.data }));
        this.addEventListener("error", (e) => rec.log.push({ t: now(), dir: "err", msg: String(e.message) }));
        const term = this.terminate.bind(this);
        this.terminate = () => { rec.log.push({ t: now(), dir: "terminate" }); return term(); };
      }
    };
    // the light GL wrapper
    const P = globalThis.WebGL2RenderingContext?.prototype;
    if (P) {
      const sh = new WeakMap(), pr = new WeakMap();
      let cur = null;
      const nm = (s) => { const m = /#define SHADER_NAME\s+(\S+)/.exec(s); return m ? m[1] : ""; };
      const wrap = (name, after) => {
        const f = P[name];
        P[name] = function (...a) {
          const s = now(); const r = f.apply(this, a); const dt = now() - s;
          try { after?.call(this, a, r, s, dt); } catch { /* ignore */ }
          if (dt > 50) D.slow.push([+s.toFixed(0), +dt.toFixed(0), name, cur?.id ?? -1]);
          return r;
        };
      };
      wrap("shaderSource", (a) => sh.set(a[0], { len: a[1].length, name: nm(a[1]), fs: /gl_FragColor|out\s+(highp\s+|mediump\s+|lowp\s+)?vec4|#version/.test(a[1]) && !/gl_Position\s*=/.test(a[1]) }));
      wrap("attachShader", (a) => {
        let p = pr.get(a[0]);
        if (!p) { p = { id: D.progs.length, fsLen: 0, vsLen: 0, name: "", draws: 0 }; pr.set(a[0], p); D.progs.push(p); }
        const x = sh.get(a[1]); if (!x) return;
        if (x.fs) { p.fsLen = x.len; p.name = x.name || p.name; } else { p.vsLen = x.len; p.name = p.name || x.name; }
      });
      wrap("linkProgram", (a, r, s, dt) => { const p = pr.get(a[0]); if (p && p.linkT === undefined) { p.linkT = +s.toFixed(0); p.linkMs = +dt.toFixed(1); } });
      wrap("getProgramParameter", (a, r, s, dt) => {
        const p = pr.get(a[0]); if (!p) return;
        if (a[1] === 0x8b82 && p.statusT === undefined) { p.statusT = +s.toFixed(0); p.statusMs = +dt.toFixed(0); p.ok = !!r; }
        if (a[1] === 0x91b1 && r && p.doneT === undefined) p.doneT = +(s + dt).toFixed(0);
      });
      wrap("useProgram", (a) => { cur = a[0] ? pr.get(a[0]) ?? null : null; });
      for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
        wrap(n, (a, r, s, dt) => {
          if (D.firstDraw < 0) D.firstDraw = +s.toFixed(0);
          if (!cur) return;
          if (cur.firstDrawT === undefined) { cur.firstDrawT = +s.toFixed(0); cur.firstDrawMs = +dt.toFixed(0); }
          cur.draws++;
        });
      }
    }
    // main-thread blocks
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) D.lt.push([+e.startTime.toFixed(0), +e.duration.toFixed(0)]); }).observe({ type: "longtask", buffered: true }); } catch { /* none */ }
    let li = now();
    setInterval(() => { const t = now(); if (t - li > 250) D.ig.push([+li.toFixed(0), +(t - li).toFixed(0)]); li = t; }, 50);
    let lr = -1;
    const raf = (t) => { const n = now(); if (lr >= 0 && n - lr > 250) D.rg.push([+lr.toFixed(0), +(n - lr).toFixed(0)]); lr = n; requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    for (const ev of ["webglcontextlost", "webglcontextrestored"]) window.addEventListener(ev, (e) => D.ctx.push([+now().toFixed(0), ev, e.target?.id ?? e.target?.tagName ?? "?"]), true);
    let ls = "";
    setInterval(() => { let s = ""; try { s = globalThis.__knotPerf?.(1)?.state ?? ""; } catch { s = "err"; } if (s !== ls) { D.st.push([+now().toFixed(0), s]); ls = s; } }, 100);
  });
  page.on("pageerror", (e) => out.errs.push(`${((Date.now() - T0) / 1000).toFixed(1)}s pageerror ${String(e).slice(0, 300)}`));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") out.errs.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${m.type()}: ${m.text().slice(0, 300)}`); });
  if (process.env.TRACE === "1") await page.tracing.start({ path: join(outDir, `${name}.trace.json`), categories: ["gpu", "gpu.angle", "disabled-by-default-gpu.service", "gpu.shader_cache", "__metadata"] });
  const tNav = Date.now();
  await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 120000 });
  out.navToLoadS = +((Date.now() - tNav) / 1000).toFixed(1);
  await page.bringToFront();
  gpuPids = new Set(await gpuPid());
  out.gpuPids = [[0, [...gpuPids]]];
  let lastLog = 0; const shots = {};
  while (Date.now() - T0 < LIMIT) {
    let p;
    try {
      p = await page.evaluate(() => {
        const s = globalThis.__knotGf?.stats ?? {};
        return { now: performance.now(), compileWorker: s.compileWorker, warmed: s.compileWarmed, issued: s.compileIssued, ready: s.compileReady,
          firstMs: s.compileFirstMs, switchedMs: s.switchedMs, passes: s.passes, fallback: s.fallback ?? null, worker: s.worker };
      });
    } catch (e) { out.errs.push(`poll failed ${String(e).slice(0, 200)}`); break; }
    p.wall = +((Date.now() - T0) / 1000).toFixed(1);
    out.polls.push(p);
    if (process.env.SHOT === "1") for (const [k, at] of (process.env.SHOTS ? process.env.SHOTS.split(",").map((s) => ["w" + s, +s]) : [["t3", 3], ["wait", 30]])) if (p.wall >= at && !shots[k] && !(p.switchedMs >= 0)) { shots[k] = p.wall; await page.screenshot({ path: join(outDir, `${name}_${k}.png`) }); try { console.log(`state at ${k}: ` + JSON.stringify(await page.evaluate(() => { const f = globalThis.__knotPerf?.(); return { asleep: f?.asleep, sim: f?.simTime ?? f?.sim, lagS: f?.lagS, state: f?.state }; }))); } catch {} console.log(`shot ${k} at ${p.wall} s`); }
    const cwl = await page.evaluate((k) => globalThis.__cw.log.slice(k).map((e) => ({ ...e, order: e.order ? e.order.join(",") : undefined })), lastLog);
    for (const e of cwl) if (e.dir !== "in" || e.n) console.log(`  cw ${(e.t / 1000).toFixed(1)}s ${JSON.stringify({ ...e, t: undefined })}`);
    lastLog += cwl.length;
    if (out.polls.length % 10 === 1) {
      const ids = await gpuPid();
      if (ids.join() !== [...gpuPids].join()) { out.gpuPids.push([p.wall, ids]); console.log(`${p.wall}s GPU process pids ${ids.join(",")}`); gpuPids = new Set(ids); }
    }
    if (p.switchedMs >= 0 && !out.switchedAt) { out.switchedAt = p.switchedMs; console.log(`switched at page ${(p.switchedMs / 1000).toFixed(1)} s (wall ${p.wall} s)`); if (process.env.SHOT === "1") { await sleep(3000); await page.screenshot({ path: join(outDir, `${name}_gf.png`) }); console.log("shot gf"); } if (process.env.CONT !== "1") { await sleep(3000); break; } }
    if (process.env.CONT === "1" && await page.evaluate(() => globalThis.__cw.log.some((e) => e.all || e.error))) { console.log("worker all/error"); break; }
    if (query.indexOf("rp=gf") < 0 && p.wall > LIMIT / 1000 - 1) break;
    await sleep(2000);
  }
  if (process.env.TRACE === "1") await page.tracing.stop();
  out.cw = await page.evaluate(() => ({ log: globalThis.__cw.log.map((e) => ({ ...e, order: e.order ? e.order.join(",") : undefined })), created: globalThis.__cw.created,
    workers: globalThis.__cw.workers, lens: (globalThis.__cw.sources ?? []).map((s) => [s[0].length, s[1].length]) }));
  out.dg = await page.evaluate(() => globalThis.__dg);
  out.perf = await page.evaluate(() => { try { const p = globalThis.__knotPerf(60); return { state: p.state, loadMs: p.loadMs, p50: p.p50, p95: p.p95, max: p.max }; } catch { return null; } });
  const srcs = await page.evaluate(() => globalThis.__cw.sources ?? []);
  if (srcs.length) {
    const sd = join(outDir, `${name}_src`);
    mkdirSync(sd, { recursive: true });
    srcs.forEach((s, i) => { writeFileSync(join(sd, `${i}.frag`), s[1]); writeFileSync(join(sd, `${i}.vert`), s[0]); });
  }
  out.final = out.polls.at(-1);
  { let prev = out.cw.log.find((e) => e.dir === "in" && e.n)?.t ?? 0; const links = [];
    for (const e of out.cw.log) if (e.dir === "out" && e.idx !== undefined) { links.push({ idx: e.idx, at: +(e.t / 1000).toFixed(1), s: +((e.t - prev) / 1000).toFixed(1) }); prev = e.t; }
    out.links = links; console.log(`created ${(out.cw.created / 1000).toFixed(1)} s; links ${links.map((l) => `${l.idx}:${l.s}s@${l.at}`).join(" ")}`); }
  console.log(`final ${JSON.stringify(out.final)}`);
  console.log(`sources ${out.cw.lens.length}: ${out.cw.lens.map((l) => l[1]).join(" ")}`);
  for (const e of out.errs.slice(0, 8)) console.log(e);
} finally {
  await browser.close();
  const log = join(profileDir, "chrome_debug.log");
  if (existsSync(log)) writeFileSync(join(outDir, `${name}_chrome_debug.log`), readFileSync(log));
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify(out, null, 1));
  if (fresh && process.env.KEEP !== "1") { await sleep(1500); try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* locked */ } }
}

// K1688 s1: gf's pass GPU time (__knotGf.gpuMs: gf's own TIME_ELAPSED query around the pass programs) and the look
// composite's (one query bracketing each composite draw call), per url, at rest with __knotGfOpts.redraw (the pass
// draws every frame from the same tables). One headed Chrome, hardware GPU, real time; rounds alternate the url order
// (K1468 s2's rest_gpu.mjs pattern). Run under scripts/perf_lock.ps1.
//   node passms.mjs <profileDir> <out.json> <rounds> <label=url> [<label=url> ...]   env SEC (default 10)
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , profileDir, outFile, roundsArg, ...specs] = process.argv;
const SEC = +(process.env.SEC ?? 10);
const items = specs.map((s) => { const i = s.indexOf("="); return { label: s.slice(0, i), url: s.slice(i + 1) }; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stat = (v) => {
  const s = v.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const q = (f) => s[Math.min(s.length - 1, Math.floor(f * s.length))];
  return { n: s.length, p50: +q(0.5).toFixed(3), p10: +q(0.1).toFixed(3), p90: +q(0.9).toFixed(3), mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(3) };
};
async function waitRest(page, capMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < capMs) {
    const ok = await page.evaluate(() => {
      const p = window.__knotPerf ? window.__knotPerf() : null;
      return !!p && (p.state === "frozen" || p.asleep) && !p.plucks;
    }).catch(() => false);
    if (ok) return Date.now() - t0;
    await sleep(250);
  }
  return -1;
}
// in-page: bracket every composite draw with its own TIME_ELAPSED query (outside gf's pass query) for SEC seconds
const BENCH = (SEC) => new Promise((resolve) => {
  const canvas = document.querySelector("canvas");
  const gl = canvas.getContext("webgl2");
  const tq = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const isComp = new Map(); let curComp = false; const pend = []; const comp = [];
  const lab = (p) => {
    if (!p) return false;
    if (isComp.has(p)) return isComp.get(p);
    let c = false;
    for (const sh of gl.getAttachedShaders(p) || []) {
      if (gl.getShaderParameter(sh, gl.SHADER_TYPE) !== gl.FRAGMENT_SHADER) continue;
      const src = gl.getShaderSource(sh) || "";
      if (/uniform (highp u)?sampler2D uC;/.test(src) && !src.includes("#define MAXP")) c = true;
    }
    isComp.set(p, c); return c;
  };
  const uP = gl.useProgram;
  gl.useProgram = function (p) { curComp = lab(p); return uP.call(this, p); };
  const dA = gl.drawArrays;
  gl.drawArrays = function (...a) {
    if (!(curComp && tq)) return dA.apply(this, a);
    const q = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, q);
    const r = dA.apply(this, a);
    gl.endQuery(tq.TIME_ELAPSED_EXT); pend.push(q); return r;
  };
  const poll = () => {
    for (let i = pend.length - 1; i >= 0; i--) {
      const q = pend[i];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) continue;
      if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) comp.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(q); pend.splice(i, 1);
    }
  };
  const g = globalThis.__knotGf;
  const n0 = { gpu: g.gpuMs.length, cpu: g.stats.cpuPassMs.length, passes: g.stats.passes, t: performance.now() };
  let frames = 0;
  const tick = () => { frames++; poll(); if (performance.now() - n0.t < SEC * 1000) requestAnimationFrame(tick); else finish(); };
  const finish = () => {
    gl.useProgram = uP; gl.drawArrays = dA;
    setTimeout(() => {
      poll();
      resolve({ gpu: g.gpuMs.slice(n0.gpu), cpu: g.stats.cpuPassMs.slice(n0.cpu), comp, passes: g.stats.passes - n0.passes,
        frames, ms: performance.now() - n0.t, timed: g.timed, disjoint: g.disjoint });
    }, 300);
  };
  requestAnimationFrame(tick);
});

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir,
  defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 2 }, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const runs = [];
try {
  for (let round = 0; round < +roundsArg; round++) {
    for (const it of (round % 2 ? [...items].reverse() : items)) {
      const page = await browser.newPage();
      await page.evaluateOnNewDocument(() => {
        try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
        window.__knotLoopMode = "continuous"; window.__lost = 0;
        addEventListener("webglcontextlost", () => { window.__lost++; }, true);
      });
      await page.goto(it.url, { waitUntil: "load", timeout: 600000 });
      await page.bringToFront();
      await page.mouse.move(1, 1);
      await page.waitForFunction(() => (globalThis.__knotGf?.stats?.composites ?? 0) > 0 && (globalThis.__knotGf?.stats?.passes ?? 0) > 0, { timeout: 600000, polling: 300 });
      const restMs = await waitRest(page, 90000);
      await page.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true, freeze: true }; });
      await sleep(2000);
      const m = await page.evaluate(BENCH, SEC);
      const lost = await page.evaluate(() => window.__lost);
      const r = { round, label: it.label, url: it.url, restMs, lost, passes: m.passes, frames: m.frames, ms: Math.round(m.ms), timed: m.timed, disjoint: m.disjoint,
        gpu: stat(m.gpu), cpu: stat(m.cpu), comp: stat(m.comp) };
      runs.push(r);
      console.log(round, it.label, "pass gpu", JSON.stringify(r.gpu), "comp", JSON.stringify(r.comp), "cpu p50", r.cpu?.p50, "passes", r.passes, "frames", r.frames, "rest", restMs, "lost", lost);
      await page.close();
    }
  }
} finally { await browser.close(); }
const summary = {};
for (const it of items) {
  const rs = runs.filter((x) => x.label === it.label);
  summary[it.label] = { passP50: rs.map((x) => x.gpu?.p50), passMean: rs.map((x) => x.gpu?.mean), compP50: rs.map((x) => x.comp?.p50), n: rs.map((x) => x.gpu?.n) };
}
writeFileSync(outFile, JSON.stringify({ when: new Date().toISOString(), SEC, summary, runs }, null, 1));
console.log("SUMMARY " + JSON.stringify(summary));

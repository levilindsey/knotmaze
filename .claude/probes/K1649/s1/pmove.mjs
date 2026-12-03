// K1649 s1: what still moves at rest with the pulses' region redraw (live clocks, nothing pinned). One link per
// run, headed, real time; waits for gf's switch-in and the knot asleep, then takes frame pairs and counts the
// pixels that differ, in all and OUTSIDE the pulses' clip (which a region pass never redraws, so a change there
// is drawn by something else: the fog's displacement, or a whole pass):
//   pulse: two frames 600 ms apart, as is
//   fade:  (FADE=1) a frame, then __knotRenderer().fadeLength * 1.6 (the home fade's live input), 6 frames, a frame;
//          then __knotGf.regionCheck() (kept target against a whole draw)
//   node pmove.mjs <base> <query> <profileDir> <out.json>
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
const [, , base, query, profileDir, outFile] = process.argv;
const FADE = process.env.FADE === "1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 900000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
await page.evaluateOnNewDocument(() => {
  // the readback runs after a rAF callback: on the on-demand loop that can be a callback that drew nothing, and the
  // default framebuffer then reads cleared (a first run read 0 px for every pair); continuous, as pexact.mjs
  window.__knotLoopMode = "continuous";
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  // a read is only valid after a callback that drew to the default framebuffer (a callback that drew nothing reads
  // the buffer cleared after the last present: the first two runs read blank on both builds), so draws there are
  // tracked and `wait` counts such callbacks
  window.__mv = { gls: [], caps: {}, want: null, lost: 0, drew: false };
  addEventListener("webglcontextlost", () => { window.__mv.lost++; }, true);
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const c = gc.apply(this, a);
    if (c && typeof WebGL2RenderingContext !== "undefined" && c instanceof WebGL2RenderingContext && !window.__mv.gls.some((e) => e.gl === c)) {
      window.__mv.gls.push({ canvas: this, gl: c });
      let fbo = null;
      const bf = c.bindFramebuffer.bind(c);
      c.bindFramebuffer = (t, f) => { if (t === c.FRAMEBUFFER || t === c.DRAW_FRAMEBUFFER) fbo = f; return bf(t, f); };
      for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
        const d = c[k].bind(c);
        c[k] = (...x) => { if (fbo === null) window.__mv.drew = true; return d(...x); };
      }
    }
    return c;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    window.__mv.drew = false;
    cb(t);
    const M = window.__mv, w = M.want;
    if (!w || !M.drew || w.wait-- > 0) return;
    M.want = null;
    const e = M.gls.filter((x) => x.canvas.isConnected).sort((a, b) => b.canvas.width * b.canvas.height - a.canvas.width * a.canvas.height)[0];
    const gl = e.gl;
    const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
    const s = globalThis.__knotGf?.stats;
    M.caps[w.name] = { px, W, H, t: performance.now(), st: s ? { passes: s.passes, regionPasses: s.regionPasses, regionMisses: s.regionMisses } : null };
  });
});
await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 600000 });
await page.bringToFront();
await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? 0) > 0 && globalThis.__knotGf.stats.passes > 0, { timeout: 600000, polling: 300 });
console.log(T(), "gf switched in");
await page.mouse.move(2, 2);
await page.waitForFunction(() => window.__knotPerf?.()?.asleep === true, { timeout: 240000, polling: 300 });
await sleep(2000);
console.log(T(), "asleep");
const cap = (name, wait = 0) => page.evaluate((name, wait) => new Promise((res) => {
  window.__mv.want = { name, wait };
  const f = () => (window.__mv.caps[name] ? res(true) : setTimeout(f, 20)); f();
}), name, wait);
const diff = (a, b) => page.evaluate((a, b) => {
  const A = window.__mv.caps[a], B = window.__mv.caps[b];
  const c = globalThis.__knotGf.pulseClip?.clip ?? null;
  let all = 0, out = 0, mx = 0, nzA = 0, nzB = 0;
  for (let y = 0; y < A.H; y++) for (let x = 0; x < A.W; x++) {
    const i = (y * A.W + x) * 4;
    if (A.px[i] | A.px[i + 1] | A.px[i + 2]) nzA++;
    if (B.px[i] | B.px[i + 1] | B.px[i + 2]) nzB++;
    const d = Math.max(Math.abs(A.px[i] - B.px[i]), Math.abs(A.px[i + 1] - B.px[i + 1]), Math.abs(A.px[i + 2] - B.px[i + 2]));
    if (!d) continue;
    all++; if (d > mx) mx = d;
    if (!c || x < c[0] || x >= c[2] || y < c[1] || y >= c[3]) out++;
  }
  const sd = (k) => (B.st && A.st ? B.st[k] - A.st[k] : null);
  return { all, outsideClip: out, max: mx, nonBlank: [nzA, nzB], clip: c, ms: +(B.t - A.t).toFixed(0), passes: sd("passes"), regionPasses: sd("regionPasses"), regionMisses: sd("regionMisses"), W: A.W, H: A.H };
}, a, b);
const out = { query, pulses: await page.evaluate(() => window.__knotRenderer().paintState.paintPulses.length), perf: await page.evaluate(() => { const p = window.__knotPerf(); return { asleep: p.asleep, kind: p.kind }; }) };
await cap("p0"); await sleep(600); await cap("p1");
out.pulse = await diff("p0", "p1");
console.log(T(), "pulse pair", JSON.stringify(out.pulse));
if (FADE) {
  await cap("f0");
  out.fadeFrom = await page.evaluate(() => { const r = window.__knotRenderer(); const f = r.fadeLength; r.fadeLength = f * 1.6; return f; });
  await cap("f1", 6);
  out.fade = await diff("f0", "f1");
  out.homeFade = await page.evaluate(() => globalThis.__knotGf.home);
  console.log(T(), "fade pair", JSON.stringify(out.fade), JSON.stringify(out.homeFade));
  await sleep(300);
  out.check = await page.evaluate(() => (globalThis.__knotGf.regionCheck ? globalThis.__knotGf.regionCheck() : null));
  console.log(T(), "regionCheck", JSON.stringify(out.check));
}
out.lost = await page.evaluate(() => window.__mv.lost);
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(T(), "done", outFile);
await browser.close();

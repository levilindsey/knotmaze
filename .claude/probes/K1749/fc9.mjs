// K1456 S8 (K1738's fcap.mjs, extended): the frames of one cold rp=gf load on a fresh profile (real time, headed,
// off-screen), from before navigation to <tail> s after gf's first pass (stats.passes > 0), or in long mode to <tail> s
// after the compile worker reports all programs linked. A CDP screencast (PNG, 480x270) runs throughout.
//   node fc8.mjs <url> <freshProfileDir> <outDir> [capSecs=200] [tailSecs=5] [long=0]
// Page records (page clock, epoch ms): pass1; every change of the loader's `opacity|display` (10 ms poll, ops) and of
// today's renderer's root visibility (root); t7's own 20 ms detector, unchanged (lup, then "shown" = the loader's
// opacity "0" after it was "1"); the compile worker's link reports (wk); in long mode also each change of the set of
// programs drawn per animation frame (useProgram, ids by first use: progs), gf's compileReady and rvActive changes
// (gfev) and every rAF interval over 40 ms after pass1 (long), plus the longest.
// Per frame: ink = px more than 24 levels off the frame's corner colour, in the centre box (the trefoil) and outside;
// d = px more than 24 levels off the previous frame. notLoader = a frame after the loader went up and before pass1
// whose corner colour is off the loader's navy; blank = a frame after the loader went up with < 50 px of ink.
// Writes <outDir>/fc.json and frames/<n>.png (every 40th, 12 either side of pass1, of the fade and of every loader op,
// 3 either side of every program-set change and gf event, and every flagged frame); prints a summary.
// K1749 s1 (fc9): the first picture (pic) is gf's first pass on an rp=gf link, else the first time the lifecycle's
// state (__knotPerf().state, 20 ms poll) leaves "loading" after it was "loading"; the wait and the tail run from pic. Blink checks from the loader's first
// up op to pic: loader ops that leave "1|" (downs), frames with the trefoil gone (inC < 1000 after it first passed
// 3000), the longest gap between screencast frames (a frozen trefoil sends none) and blank frames.
// [reseedSecs] > 0: after the tail, a click on the panel's dice (.kp-dice: a rebuild), then that many seconds more;
// reseedOps = the loader ops after the click, ms from it.
//   node fc9.mjs <url> <profileDir> <outDir> [capSecs=200] [tailSecs=5] [long=0] [reseedSecs=0]
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../diag1206/pulses/png.mjs";

const [, , url, prof, outDir, capArg = "200", tailArg = "5", longArg = "0", reseedArg = "0"] = process.argv;
const long = longArg === "1";
const gfm = /[?&]rp=gf\b/.test(url);
const fdir = join(outDir, "frames");
mkdirSync(fdir, { recursive: true });
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const frames = [];
const res = { url, long, errors: [] };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => res.errors.push(String(e).slice(0, 300)));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((lng, gfm) => {
    const ep = () => performance.timeOrigin + performance.now();
    const K = (globalThis.__fc = { pass1: -1, pic: -1, click: -1, ops: [], root: [], lost: 0, nav: performance.timeOrigin, t7: { lup: 0, shown: -1 },
      wk: [], all: -1, progs: [], gfev: [], long: [], maxGap: 0, maxGapAt: -1, st: [], ki: [], rvl: [] });
    let lastOp = null, lastRoot = null, sawHidden = false, lastSt = null, lastRvl = null;
    // html.km-intro's add and remove, caught at the call (a poll misses them: module init holds the thread)
    for (const m of ["add", "remove"]) {
      const o = DOMTokenList.prototype[m];
      DOMTokenList.prototype[m] = function (...a) {
        if (a.includes("km-intro") && this === document.documentElement.classList) K.ki.push({ t: ep(), v: m === "add" });
        return o.apply(this, a);
      };
    }
    // K1749 s2: the lifecycle's state (with __knotSettle() at each change), html.km-intro (the chrome gate) and
    // __knotReveal() existing (the intro's reveal has started), each as a timeline, for 90 s.
    const stT0 = performance.now();
    const sti = setInterval(() => {
      if (performance.now() - stT0 > 90000) { clearInterval(sti); return; }
      let st = null; try { st = globalThis.__knotPerf?.()?.state ?? null; } catch { /* not yet */ }
      if (st !== lastSt) {
        let se = null; try { se = JSON.stringify(globalThis.__knotSettle?.() ?? null).slice(0, 500); } catch { /* none */ }
        K.st.push({ t: ep(), v: st, se }); lastSt = st;
      }
      let rvl = null; try { rvl = !!globalThis.__knotReveal?.(); } catch { /* not yet */ }
      if (rvl !== lastRvl) { K.rvl.push({ t: ep(), v: rvl }); lastRvl = rvl; }
    }, 10);
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
    const W0 = globalThis.Worker;
    globalThis.Worker = class extends W0 {
      constructor(u, o) {
        super(u, o);
        if (o?.name === "knot-gf-compile") this.addEventListener("message", (e) => {
          K.wk.push({ t: ep(), idx: e.data?.idx, all: !!e.data?.all, error: e.data?.error });
          if (e.data?.all && K.all < 0) K.all = ep();
        });
      }
    };
    setInterval(() => {
      const G = globalThis.__knotGf;
      if (K.pass1 < 0 && (G?.stats?.passes ?? 0) > 0) K.pass1 = ep();
      const l = document.getElementById("knot-loading");
      const op = l ? `${l.style.opacity}|${getComputedStyle(l).display}` : "none";
      if (op !== lastOp) { K.ops.push({ t: ep(), op }); lastOp = op; }
      let rv = null; try { rv = !!globalThis.__knotRenderer?.()?.root?.visible; } catch { /* none yet */ }
      if (rv !== lastRoot) { K.root.push({ t: ep(), v: rv }); lastRoot = rv; }
      if (gfm && K.pic < 0 && K.pass1 > 0) K.pic = ep();
    }, 10);
    // Today's renderer: the first picture is the lifecycle leaving "loading" (its root goes visible with it).
    const pv = setInterval(() => {
      if (gfm || K.pic >= 0) { clearInterval(pv); return; }
      let st = null; try { st = globalThis.__knotPerf?.()?.state ?? null; } catch { /* not yet */ }
      if (st === "loading") sawHidden = true;
      else if (st && sawHidden) K.pic = ep();
    }, 20);
    setInterval(() => { // t7's detector, as it was
      const l = document.getElementById("knot-loading");
      if (l && l.style.opacity === "1") K.t7.lup = 1;
      if (K.t7.shown < 0 && K.t7.lup && l && l.style.opacity === "0") K.t7.shown = ep();
    }, 20);
    if (lng) {
      const ids = new WeakMap(); let nid = 0; let cur = new Set(); let lastSig = "";
      const up = WebGL2RenderingContext.prototype.useProgram;
      WebGL2RenderingContext.prototype.useProgram = function (pr) {
        if (pr) { if (!ids.has(pr)) ids.set(pr, ++nid); cur.add(ids.get(pr)); }
        return up.call(this, pr);
      };
      let lastF = -1, lastRdy = null, lastRv = null, rvOn = false, rvAt = 0;
      const tick = () => {
        const t = ep();
        const sig = [...cur].sort((a, c) => a - c).join(",");
        if (cur.size && sig !== lastSig && K.progs.length < 400) { K.progs.push({ t, sig }); lastSig = sig; }
        cur = new Set();
        if (K.pass1 > 0 && lastF > 0) {
          const g = t - lastF;
          if (g > K.maxGap) { K.maxGap = g; K.maxGapAt = t; }
          if (g > 40 && K.long.length < 400) K.long.push({ t, g: +g.toFixed(1) });
        }
        lastF = t;
        const S = globalThis.__knotGf?.stats;
        if (S) {
          const rdy = `${S.compileReady}`;
          if (rdy !== lastRdy && K.gfev.length < 400) { K.gfev.push({ t, k: "ready", v: rdy }); lastRdy = rdy; }
          // The reveal's frames: "on" at the first rvPasses step, "off" (at its last step) once 300 ms pass without one.
          if (S.rvPasses !== lastRv) { if (!rvOn) K.gfev.push({ t, k: "rv", v: "on" }); rvOn = true; rvAt = t; lastRv = S.rvPasses; }
          else if (rvOn && t - rvAt > 300) { K.gfev.push({ t: rvAt, k: "rv", v: "off" }); rvOn = false; }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, long, gfm);
  const s = await p.createCDPSession();
  s.on("Page.screencastFrame", async (f) => {
    frames.push({ ts: f.metadata.timestamp * 1000, data: f.data });
    try { await s.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch { /* closed */ }
  });
  await s.send("Page.startScreencast", { format: "png", maxWidth: 480, maxHeight: 270, everyNthFrame: 1 });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (;;) {
    const st = await p.evaluate(() => ({ pic: globalThis.__fc.pic, all: globalThis.__fc.all, now: performance.timeOrigin + performance.now(),
      fb: globalThis.__knotGf?.stats?.fallback }));
    const from = long ? st.all : st.pic;
    if (from > 0 && st.now - from > +tailArg * 1000) break;
    if (Date.now() - t0 > +capArg * 1000) { res.capped = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (+reseedArg > 0 && !res.capped) {
    res.diceFound = await p.evaluate(() => {
      const d = document.querySelector(".kp-dice");
      globalThis.__fc.click = performance.timeOrigin + performance.now();
      if (d) d.click();
      return !!d;
    });
    await new Promise((r) => setTimeout(r, +reseedArg * 1000));
  }
  try { await s.send("Page.stopScreencast"); } catch { /* closed */ }
  Object.assign(res, await p.evaluate(() => globalThis.__fc));
  res.gf = await p.evaluate(() => { const G = globalThis.__knotGf?.stats; return G ? { worker: G.compileWorker, issued: G.compileIssued, ready: G.compileReady, passes: G.passes, fallback: G.fallback } : null; });
} catch (e) { res.errors.push(String(e).slice(0, 300)); }
await b.close();
// classify
const rel = (t) => (t - res.nav) / 1000;
let prev = null;
for (const [i, f] of frames.entries()) {
  const img = decodePNG(Buffer.from(f.data, "base64"));
  const { W, H, ch, data } = img;
  const c0 = [data[(2 * W + 2) * ch], data[(2 * W + 2) * ch + 1], data[(2 * W + 2) * ch + 2]];
  let inC = 0, outC = 0, d = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * ch;
    if (prev && prev.length === data.length && Math.max(Math.abs(data[k] - prev[k]), Math.abs(data[k + 1] - prev[k + 1]), Math.abs(data[k + 2] - prev[k + 2])) > 24) d++;
    const m = Math.max(Math.abs(data[k] - c0[0]), Math.abs(data[k + 1] - c0[1]), Math.abs(data[k + 2] - c0[2]));
    if (m <= 24) continue;
    if (x >= 0.3 * W && x < 0.7 * W && y >= 0.25 * H && y < 0.75 * H) inC++; else outC++;
  }
  prev = data;
  f.n = i; f.t = rel(f.ts); f.inC = inC; f.outC = outC; f.d = d; f.c0 = c0.join(",");
}
const pass1 = res.pic > 0 ? rel(res.pic) : null; // K1749: from here on "pass1" is the first picture (pic)
const gfPass1 = res.pass1 > 0 ? rel(res.pass1) : null;
const loaderUp = res.ops?.find((o) => o.op.startsWith("1|"));
const loaderUpT = loaderUp ? rel(loaderUp.t) : null;
const fadeT = (() => { const o = res.ops?.find((x, j) => j > 0 && x.op.startsWith("0|") && loaderUp && x.t > loaderUp.t && pass1 !== null && rel(x.t) >= pass1 - 0.5); return o ? rel(o.t) : null; })();
const pre = frames.filter((f) => pass1 !== null && f.t < pass1);
const post = frames.filter((f) => pass1 !== null && f.t >= pass1);
const lc = frames.find((f) => loaderUpT !== null && f.t >= loaderUpT + 0.3)?.c0.split(",").map(Number);
const offLoader = (f) => !lc || f.c0.split(",").some((v, k) => Math.abs(+v - lc[k]) > 24);
const notLoader = pre.filter((f) => loaderUpT !== null && f.t >= loaderUpT + 0.3 && offLoader(f));
const blank = frames.filter((f) => loaderUpT !== null && f.t >= loaderUpT && f.inC + f.outC < 50);
const keep = new Set();
frames.forEach((f, i) => { if (i % 40 === 0) keep.add(i); });
const near = (t, w = 12) => { if (t === null) return; const j = frames.findIndex((f) => f.t >= t); if (j < 0) return; for (let k = Math.max(0, j - w); k < Math.min(frames.length, j + w); k++) keep.add(k); };
near(pass1); near(fadeT);
// K1749 s2: every frame from 0.5 to 1.8 s (the panel sheet), and around the chrome gate's end
frames.forEach((f, i) => { if (f.t >= 0.5 && f.t <= 1.8) keep.add(i); });
for (const o of res.ki ?? []) near(rel(o.t), 4);
for (const o of res.ops ?? []) near(rel(o.t));
for (const o of [...(res.progs ?? []), ...(res.gfev ?? [])]) if (pass1 !== null && rel(o.t) >= pass1) near(rel(o.t), 3);
for (const f of [...notLoader, ...blank].slice(0, 60)) keep.add(f.n);
for (const i of keep) writeFileSync(join(fdir, `${String(i).padStart(5, "0")}.png`), Buffer.from(frames[i].data, "base64"));
// across each event after pass1: the largest frame-to-frame change within 0.25 s after it
const across = (t) => { const fs = frames.filter((f) => f.t >= t - 0.02 && f.t < t + 0.25); return fs.length ? Math.max(...fs.map((f) => f.d)) : null; };
// K1749 blink checks, from the loader's first up op to the first picture.
const ro = (res.ops ?? []).map((o) => ({ t: rel(o.t), op: o.op }));
const up0 = ro.findIndex((o) => o.op.startsWith("1|"));
let blinks = 0, downs = 0;
if (up0 >= 0 && pass1 !== null) for (let j = up0 + 1; j < ro.length && ro[j].t < pass1 - 0.1; j++) {
  if (ro[j - 1].op.startsWith("1|") && !ro[j].op.startsWith("1|")) {
    downs++;
    if (ro.slice(j + 1).some((o) => o.op.startsWith("1|") && o.t < pass1 + 0.5)) blinks++;
  }
}
const ink0 = frames.find((f) => loaderUpT !== null && f.t >= loaderUpT && f.inC > 3000);
const span = frames.filter((f) => ink0 && pass1 !== null && f.t >= ink0.t && f.t < pass1 - 0.05);
const gone = span.filter((f) => f.inC < 1000);
let maxFrameGap = 0, maxFrameGapAt = null;
for (let j = 1; j < span.length; j++) { const g = span[j].t - span[j - 1].t; if (g > maxFrameGap) { maxFrameGap = g; maxFrameGapAt = span[j].t; } }
const lastSpan = span.length ? span[span.length - 1].t : null;
if (lastSpan !== null && pass1 - lastSpan > maxFrameGap) { maxFrameGap = pass1 - lastSpan; maxFrameGapAt = pass1; }
const click = res.click > 0 ? rel(res.click) : null;
const summary = {
  frames: frames.length, pic: pass1, gfPass1, loaderUpT, fadeT,
  ink0: ink0 ? `${ink0.n}@${ink0.t.toFixed(2)}` : null, blinks, downs, nGone: gone.length,
  gone: gone.map((f) => `${f.n}@${f.t.toFixed(2)}`).slice(0, 20), maxFrameGapMs: Math.round(maxFrameGap * 1000),
  maxFrameGapAt: maxFrameGapAt !== null ? +maxFrameGapAt.toFixed(2) : null,
  reseed: click === null ? null : { dice: res.diceFound, ops: ro.filter((o) => o.t >= click).map((o) => `${Math.round((o.t - click) * 1000)}:${o.op}`) }, ops: res.ops?.map((o) => `${rel(o.t).toFixed(2)}:${o.op}`),
  root: res.root?.map((o) => `${rel(o.t).toFixed(2)}:${o.v}`), lost: res.lost, capped: !!res.capped, errors: res.errors,
  t7shown: res.t7?.shown > 0 ? +rel(res.t7.shown).toFixed(2) : null,
  pre: pre.length, post: post.length,
  notLoader: notLoader.map((f) => `${f.n}@${f.t.toFixed(2)}:${f.c0}`).slice(0, 20), nNotLoader: notLoader.length,
  blank: blank.map((f) => `${f.n}@${f.t.toFixed(2)}`).slice(0, 20), nBlank: blank.length,
  postMinInk: post.length ? Math.min(...post.map((f) => f.inC + f.outC)) : null,
  links: (res.wk ?? []).filter((d) => typeof d.idx === "number").map((d) => `${d.idx}@${rel(d.t).toFixed(1)}`).join(" "),
  all: res.all > 0 ? +rel(res.all).toFixed(2) : null, gf: res.gf,
  st: (res.st ?? []).map((o) => `${rel(o.t).toFixed(2)}:${o.v}`), settle: (res.st ?? []).map((o) => o.se),
  ki: (res.ki ?? []).map((o) => `${rel(o.t).toFixed(2)}:${o.v}`), rvl: (res.rvl ?? []).map((o) => `${rel(o.t).toFixed(2)}:${o.v}`),
};
if (long) Object.assign(summary, {
  maxGap: +res.maxGap?.toFixed(1), maxGapAt: res.maxGapAt > 0 ? +rel(res.maxGapAt).toFixed(2) : null,
  longGaps: (res.long ?? []).map((x) => `${rel(x.t).toFixed(2)}:${x.g}`).slice(0, 40),
  progs: (res.progs ?? []).filter((x) => pass1 !== null && rel(x.t) >= pass1 - 0.1).map((x) => `${rel(x.t).toFixed(2)}:[${x.sig}] d${across(rel(x.t))}`).slice(0, 60),
  gfev: (res.gfev ?? []).map((x) => `${rel(x.t).toFixed(2)}:${x.k}=${x.v}`).slice(0, 60),
  // the longest rAF interval (> 40 ms, else "<40") from 0.5 s before to 1 s after each gf event past pass1 + 1 s
  evGaps: (res.gfev ?? []).filter((e) => pass1 !== null && rel(e.t) > pass1 + 1).map((e) => {
    const mx = (res.long ?? []).filter((x) => x.t >= e.t - 500 && x.t <= e.t + 1000).reduce((a, x) => Math.max(a, x.g), 0);
    return `${rel(e.t).toFixed(2)}:${e.k}=${e.v} max${mx || "<40"}`;
  }).slice(0, 60),
  longFull: (res.long ?? []).map((x) => `${rel(x.t).toFixed(2)}:${x.g}`),
});
writeFileSync(join(outDir, "fc.json"), JSON.stringify({ summary, frames: frames.map(({ n, t, inC, outC, d, c0 }) => ({ n, t: +t.toFixed(3), inC, outC, d, c0 })) }));
console.log(JSON.stringify(summary));

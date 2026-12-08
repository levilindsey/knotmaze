// K1456 S5: a cold rp=gf visit's frames across the reveal's end and across `look`'s swap-in. With S5's order the
// reveal plays on look+reveal and ends before `look` has compiled, so gf draws on with look+reveal over a table that
// shows everything; this checks that every frame is gf's, none blank, and what `look` changes when it swaps in.
//   node revcap.mjs <url> <freshProfileDir> <outDir> [capSecs=420]
// Records, per rAF frame from gf's first pass: the gf program sets the frame used (useProgram on the tracked
// programs, tagged as table.mjs does), stats.passes and composites after it, the reveal's clock and done, the gap.
// A CDP screencast (PNG, 480 px wide) from the first pass to 4 s past the reveal's end, and again from the freeze
// to 3 s past `look`'s first use; per screencast frame: px differing from the previous frame and px away from the
// frame's corner colour (ink), so a blank frame or a renderer change shows. Two stills of one frozen state (physics
// frozen, clocks pinned, view still, three gf redraws): S1 while the fallback draws, S2 once `look` has drawn.
// Writes <outDir>/revcap.json, frames/*.png, s1.png, s2.png; prints a summary.
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
import { waitViewStill } from "../../view_still.mjs";

const [, , url, prof, outDir, capArg = "420"] = process.argv;
const fdir = join(outDir, "frames");
mkdirSync(fdir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1720,1000",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const t0 = Date.now();
const st = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${m}`);
const shots = [];
// frames are held in memory and written at stopCast: all of cast a (capped at 1200), the last `ring` of cast b
let seq = 0, cast = null, held = [], ring = 1200;
async function startCast(p, tag, keep = 1200) {
  held = []; ring = keep;
  const s = (cast = await p.createCDPSession());
  s.on("Page.screencastFrame", async (f) => {
    held.push({ n: seq++, tag, ts: f.metadata.timestamp, data: f.data });
    if (held.length > ring) held.shift();
    try { await s.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch {}
  });
  await s.send("Page.startScreencast", { format: "png", maxWidth: 480, maxHeight: 270, everyNthFrame: 1 });
}
async function stopCast() {
  if (!cast) return;
  try { await cast.send("Page.stopScreencast"); await cast.detach(); } catch {}
  cast = null;
  for (const h of held) {
    writeFileSync(join(fdir, `${h.tag}_${String(h.n).padStart(5, "0")}.png`), Buffer.from(h.data, "base64"));
    shots.push({ n: h.n, tag: h.tag, ts: h.ts });
  }
  held = [];
}
const useTags = (p) => p.evaluate(() => globalThis.__rc.use.map((u) => u.tag));
async function still(p, name) {
  for (let k = 0; k < 3; k++) {
    const c0 = await p.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; globalThis.__knotGf.redraw(); return globalThis.__knotGf.stats.composites; });
    await p.waitForFunction((c) => (globalThis.__knotGf?.stats?.composites ?? 0) > c + 2, { timeout: 120000, polling: 100 }, c0);
    await sleep(600);
  }
  const buf = await p.screenshot({ type: "png" });
  writeFileSync(join(outDir, `${name}.png`), buf);
  const use = await p.evaluate(() => { const u = globalThis.__rc.use; return { last: u.at(-1)?.tag, passes: globalThis.__knotGf.stats.passes }; });
  st(`${name}: last program set ${use.last}, passes ${use.passes}`);
  return { buf, ...use };
}
const res = { url };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => console.log(`pageerror ${e.message}`));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => {
    const now = () => performance.now();
    const K = (globalThis.__rc = { frames: [], use: [], pass1: -1, lost: 0 });
    const P = WebGL2RenderingContext.prototype;
    const src = new WeakMap(), att = new WeakMap(), tag = new WeakMap();
    const tagOf = (x) => { const look = x.includes("lkFx"), rev = x.includes("uORvK"); return look && rev ? "look+reveal" : look ? "look" : rev ? "reveal" : x.includes("uRvFx") ? "comp-look" : x.length < 8000 ? "small" : "plain"; };
    const o = { ss: P.shaderSource, as: P.attachShader, lp: P.linkProgram, up: P.useProgram };
    P.shaderSource = function (s, x) { src.set(s, x); return o.ss.call(this, s, x); };
    P.attachShader = function (pr, s) { (att.get(pr) ?? att.set(pr, []).get(pr)).push(s); return o.as.call(this, pr, s); };
    P.linkProgram = function (pr) {
      const fs = (att.get(pr) ?? []).map((s) => src.get(s) ?? "").filter((x) => !/gl_Position/.test(x)).sort((a, c) => c.length - a.length)[0] ?? "";
      if (fs.length > 2000) tag.set(pr, tagOf(fs));
      return o.lp.call(this, pr);
    };
    let cur = null, last = 0, fid = 0;
    P.useProgram = function (pr) {
      const g = pr && tag.get(pr);
      if (g && g !== "comp-look" && g !== "small") {
        if (cur && !cur.tags.includes(g)) cur.tags.push(g);
        if (K.use.at(-1)?.tag !== g) K.use.push({ t: now(), tag: g, fid });
      }
      return o.up.call(this, pr);
    };
    const raf0 = globalThis.requestAnimationFrame.bind(globalThis);
    globalThis.requestAnimationFrame = (cb) => raf0((t) => {
      if (t !== last) {
        const s = globalThis.__knotGf?.stats;
        if (cur) { cur.passes = s?.passes ?? 0; cur.comps = s?.composites ?? 0; if (K.pass1 > 0 && K.frames.length < 40000) K.frames.push(cur); }
        if (K.pass1 < 0 && (s?.passes ?? 0) > 0) K.pass1 = now();
        let r = null; try { r = globalThis.__knotReveal?.(); } catch {}
        cur = { fid: ++fid, t, gap: last ? t - last : 0, tags: [], rv: r ? +r.clock.toFixed(2) : -1, rvDone: !!r?.done, sw: (s?.switchedMs ?? -1) > 0 };
        last = t;
      }
      return cb(t);
    });
    addEventListener("webglcontextlost", () => { K.lost++; }, true);
  });
  await p.goto(url, { waitUntil: "load", timeout: 600000 });
  await p.bringToFront();
  st("loaded");
  const cap = +capArg * 1000;
  while (Date.now() - t0 < cap && !(await p.evaluate(() => (globalThis.__knotGf?.stats?.passes ?? 0) > 0).catch(() => false))) await sleep(100);
  st("first pass");
  await startCast(p, "a");
  // to 4 s past the reveal's end
  let done = -1;
  while (Date.now() - t0 < cap) {
    const d = await p.evaluate(() => !!globalThis.__knotReveal?.()?.done).catch(() => false);
    if (d && done < 0) { done = Date.now(); st("reveal done"); }
    if (done > 0 && Date.now() - done > 4000) break;
    await sleep(100);
  }
  await stopCast();
  res.useAtRevealEnd = await useTags(p);
  // S1: the fallback, one frozen state
  await sleep(1500);
  await p.evaluate(async () => {
    if (typeof window.__knotPhysFreeze === "function") await window.__knotPhysFreeze(true);
    if (!(window.__knotPinClocks && window.__knotPinClocks(100))) { const r = window.__knotRenderer(); r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0; }
    window.__knotLoop?.({ continuous: true });
  });
  await sleep(1500);
  res.view1 = await waitViewStill(p).catch((e) => String(e));
  const s1 = await still(p, "s1");
  res.s1 = { last: s1.last, passes: s1.passes };
  // across the swap-in: cast until 3 s past `look`'s first use, redraws forced every frame (__knotGfOpts.redraw)
  await startCast(p, "b", 150);
  await p.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: true }; });
  let lookAt = -1;
  while (Date.now() - t0 < cap) {
    const tags = await useTags(p).catch(() => []);
    if (tags.includes("look") && lookAt < 0) { lookAt = Date.now(); st("look in use"); }
    if (lookAt > 0 && Date.now() - lookAt > 3000) break;
    await sleep(200);
  }
  await stopCast();
  await p.evaluate(() => { globalThis.__knotGfOpts = { ...(globalThis.__knotGfOpts ?? {}), redraw: false }; });
  const s2 = await still(p, "s2");
  res.s2 = { last: s2.last, passes: s2.passes };
  // S1 against S2
  const A = decodePNG(s1.buf), B = decodePNG(s2.buf);
  let any = 0, over = 0, maxd = 0;
  for (let i = 0; i < A.W * A.H; i++) {
    let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(A.data[i * A.ch + c] - B.data[i * B.ch + c]));
    if (m > 0) any++;
    if (m > 24) over++;
    if (m > maxd) maxd = m;
  }
  res.s1VsS2 = { any, over24: over, maxd };
  st(`S1 vs S2: ${any} px differ, ${over} over 24, max ${maxd}`);
  const K = await p.evaluate(() => ({ frames: globalThis.__rc.frames, use: globalThis.__rc.use, pass1: globalThis.__rc.pass1, lost: globalThis.__rc.lost, sw: globalThis.__knotGf.stats.switchedMs }));
  res.pass1 = K.pass1; res.lost = K.lost; res.switchedMs = K.sw;
  res.use = K.use.map((u) => ({ t: +((u.t - K.pass1) / 1000).toFixed(3), tag: u.tag, fid: u.fid }));
  // runs of frames by the program sets they used ("-" = no gf pass that frame)
  // (frames with no gf pass are counted, not split on: an on-demand page draws a pass only when something changed)
  const runs = [];
  res.noPassFrames = 0;
  for (const f of K.frames) {
    const k = f.tags.join("+");
    if (!k) { res.noPassFrames++; continue; }
    const r = runs.at(-1);
    if (r && r.k === k) { r.n++; r.t1 = f.t; r.gapMax = Math.max(r.gapMax, f.gap); }
    else runs.push({ k, n: 1, t0: f.t, t1: f.t, gapMax: f.gap, rv: f.rv, rvDone: f.rvDone, sw: f.sw });
  }
  res.runs = runs.map((r) => ({ ...r, t0: +((r.t0 - K.pass1) / 1000).toFixed(3), t1: +((r.t1 - K.pass1) / 1000).toFixed(3), gapMax: Math.round(r.gapMax) }));
  res.frameCount = K.frames.length;
  res.notSwitched = K.frames.filter((f) => !f.sw).length;
  res.bigGaps = K.frames.filter((f) => f.gap > 50).map((f) => ({ t: +((f.t - K.pass1) / 1000).toFixed(3), ms: Math.round(f.gap), tags: f.tags.join("+") }));
  // the screencast frames: change from the previous frame, ink against the corner colour
  let prev = null;
  const fr = [];
  for (const s of shots) {
    const img = decodePNG(readFileSync(join(fdir, `${s.tag}_${String(s.n).padStart(5, "0")}.png`)));
    const n = img.W * img.H, ch = img.ch, d = img.data;
    const bg = [d[0], d[1], d[2]];
    let ink = 0, diff = 0;
    for (let i = 0; i < n; i++) {
      const o = i * ch;
      if (Math.abs(d[o] - bg[0]) + Math.abs(d[o + 1] - bg[1]) + Math.abs(d[o + 2] - bg[2]) > 24) ink++;
      if (prev && prev.n === n && Math.max(Math.abs(d[o] - prev.d[o]), Math.abs(d[o + 1] - prev.d[o + 1]), Math.abs(d[o + 2] - prev.d[o + 2])) > 8) diff++;
    }
    fr.push({ n: s.n, tag: s.tag, ts: s.ts, ink, diff: prev ? diff : null });
    prev = { n, d };
  }
  res.cast = fr;
  for (const tg of ["a", "b"]) {
    const f = fr.filter((x) => x.tag === tg);
    if (!f.length) continue;
    const inks = f.map((x) => x.ink).sort((a, c) => a - c);
    const med = inks[Math.floor(inks.length / 2)];
    const low = f.filter((x) => x.ink < 0.8 * med);
    const spikes = f.filter((x) => x.diff !== null && x.diff > 0).map((x) => `${x.n}:${x.diff}`);
    console.log(`cast ${tg}: ${f.length} frames, ink min ${inks[0]} median ${med} max ${inks.at(-1)}; frames under 0.8 x median ink: ${low.length}; frames that changed (n:px>8): ${spikes.slice(0, 40).join(" ")}${spikes.length > 40 ? " ..." : ""}`);
  }
  console.log("runs: " + res.runs.map((r) => `${r.t0}-${r.t1}s ${r.k} x${r.n} gap<=${r.gapMax} rv=${r.rv}${r.rvDone ? "d" : ""}${r.sw ? "" : " NOTSW"}`).slice(0, 30).join("\n  "));
  console.log(`frames ${res.frameCount}, not switched ${res.notSwitched}, gaps > 50 ms: ${res.bigGaps.slice(0, 20).map((g) => `${g.t}s ${g.ms}ms ${g.tags}`).join(" | ")}; context lost ${res.lost}`);
  console.log("use: " + res.use.map((u) => `${u.t}s ${u.tag}`).join(" | "));
} finally {
  writeFileSync(join(outDir, "revcap.json"), JSON.stringify(res, null, 1));
  await b.close();
}

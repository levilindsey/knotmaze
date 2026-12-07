// K1139 flip: lighton/strips.mjs with 60 ms steps (env T_MS overrides); the tap is frame 1 (target 0). The frames are
// read back in the page after each rAF (a screenshot takes ~150 ms); a frame with no rAF within 30 ms of its target
// is missing (ms NaN in meta.json).
// K1139 light-on: 8 real-time frames across one move, x3 crops (DSF 3) around the junction the move leaves.
// Stands: the diag stand `?k111&am=instant&fw=0&snd=none&pr=8`; fork3 = 2 first-choice moves, then the 3rd (its
// last) is shot; x4 = the walk to one run before node_378, then its last run is shot (diag1206 strips.mjs's rules).
//   node strips.mjs <outDir> <base> <today|gf> <fork3|x4> <tag>      env PD_PROFILE (gf: a warm one)
// Writes <outDir>/<stand>_<rp>_<tag>/f0..f7.png + meta.json (each frame's ms from the tap and paint clock).
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { encodePNG } from "../../diag1206/pulses/png.mjs";
const [, , OUTARG, BASE, RP, STAND, TAG] = process.argv;
const OUT = resolve(OUTARG, `${STAND}_${RP}_${TAG}`);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T_MS = (process.env.T_MS || "-60,0,60,120,180,240,300,360,420,480,540,600,660,720,780,840,900,960,1020,1080,1140,1200").split(",").map(Number); // K1139 flip: 60 ms steps
const CW = 240, CH = 160;
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, protocolTimeout: 600000,
  userDataDir: process.env.PD_PROFILE || join(process.env.TEMP, `k1139lo-strips-${RP}`),
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1760,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"],
});
const meta = { base: BASE, rp: RP, stand: STAND, tag: TAG, frames: [] };
const frames = (page, n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const stamp = (page) => page.evaluate(() => [...document.querySelectorAll("div")].map((d) => d.textContent || "").find((t) => /sim .* wall/.test(t)) || "");
const asleep = async (page) => { for (let n = 0, s0 = Date.now(); Date.now() - s0 < 60000; await sleep(300)) { if (/asleep/.test(await stamp(page))) { if (++n >= 3) break; } else n = 0; } };
const settleMove = async (page) => { for (let s0 = Date.now(); Date.now() - s0 < 15000; await sleep(100)) if (!(await page.evaluate(() => window.__knotFabric().animating))) break; };
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(`pageerror ${e.message.slice(0, 200)}`));
  await page.setViewport({ width: 1700, height: 950, deviceScaleFactor: 3 });
  await page.evaluateOnNewDocument(() => { window.__knotLoopMode = "continuous"; try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {} });
  await page.evaluateOnNewDocument(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((ts) => {
      cb(ts);
      const C = window.__cap;
      if (!C || !C.armed) return;
      try {
        const gl = C.gl || (C.gl = C.cv.getContext("webgl2"));
        const prev = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); if (pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        const px = new Uint8Array(C.w * C.h * 4);
        gl.readPixels(C.x, C.y, C.w, C.h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, prev); if (pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
        const ms = performance.now() - C.tTap;
        if (C.lastTs !== ts) { C.n++; C.lastTs = ts; }
        for (let i = 0; i < C.T.length; i++) {
          const k = C.keep[i], d = Math.abs(ms - C.T[i]);
          if (d < 30 && (!k || k.ts === ts || d < Math.abs(k.ms - C.T[i]))) C.keep[i] = { ms, ts, px };
        }
      } catch (e) { C.err = String(e); }
    });
  });
  await page.goto(`${BASE}/?k111&am=instant&fw=0&snd=none&pr=8${RP === "gf" ? "&rp=gf&gfh=1" : ""}`, { waitUntil: "load", timeout: 120000 });
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => window.__knotRenderer && window.__knotRenderer() && window.__knotFabric && window.__knotFabric(), { timeout: 120000 });
  if (RP === "gf") await page.waitForFunction(() => window.__knotGf?.stats?.passes > 0, { timeout: 300000, polling: 500 });
  await asleep(page);
  let shotEdge = null;
  if (STAND === "x4" || STAND === "x4flip") {
    const plan = await page.evaluate((tgt) => {
      const k = window.__knotFabric(), es = k.near(0, 0, 1e6).edges, adj = {};
      for (const e of es) { (adj[e.va] ||= []).push([e.edge, e.vb]); (adj[e.vb] ||= []).push([e.edge, e.va]); }
      const prev = { [k.head]: null }, q = [k.head];
      while (q.length) { const u = q.shift(); if (u === tgt) break; for (const [eid, w] of adj[u] || []) if (!(w in prev)) { prev[w] = [u, eid]; q.push(w); } }
      if (!(tgt in prev)) return null;
      const path = []; for (let v = tgt; prev[v]; v = prev[v][0]) path.unshift(prev[v][1]);
      return path;
    }, "node_378");
    meta.plan = plan;
    if (STAND === "x4flip") {
      // x4flip: walk the whole plan to node_378, then shoot its lowest-id choice (edge 120 -> mnode_26: 8 XF rows,
      // the side branches' direction flips; flipscan.mjs)
      for (const eid of plan) { await page.evaluate((e) => window.__knotTurnMove(e), eid); await settleMove(page); }
      shotEdge = await page.evaluate(() => window.__knotFabric().choices.map((c) => c.edge).sort((a, b) => a - b)[0]);
    } else {
      for (const eid of plan.slice(0, -1)) { await page.evaluate((e) => window.__knotTurnMove(e), eid); await settleMove(page); }
      shotEdge = plan[plan.length - 1];
    }
  } else {
    let last = -1;
    for (let i = 0; i < 3; i++) {
      const e = await page.evaluate((le) => window.__knotFabric().choices.filter((c) => !c.farDeadEnd && c.edge !== le).sort((a, b) => a.cost - b.cost).map((c) => c.edge)[0], last);
      last = e;
      if (i === 2) { shotEdge = e; break; }
      await page.evaluate((x) => window.__knotTurnMove(x), e); await settleMove(page);
    }
  }
  await asleep(page);
  for (let n = 0, last = "", s0 = Date.now(); Date.now() - s0 < 20000;) {
    await frames(page, 2);
    const v = await page.evaluate(() => JSON.stringify(window.__knotView()));
    n = v === last ? n + 1 : 0; last = v; if (n >= 10) break;
  }
  const site = await page.evaluate((e) => { const k = window.__knotFabric(); const p = k.vertexScreen(k.head); const q = k.runPoint(e, 0.5); return { head: k.head, p, q }; }, shotEdge);
  meta.shotEdge = shotEdge; meta.site = site;
  // the crop: centred between the head junction and the shot run's middle, kept inside the viewport
  const cx = Math.min(1700 - CW / 2, Math.max(CW / 2, (site.p.x * 2 + site.q.x) / 3));
  const cy = Math.min(950 - CH / 2, Math.max(CH / 2, (site.p.y * 2 + site.q.y) / 3));
  const clip = { x: Math.round(cx - CW / 2), y: Math.round(cy - CH / 2), width: CW, height: CH };
  meta.clip = clip;
  await page.evaluate(() => { window.__tTap = 0; });
  // A page screenshot takes ~150 ms, so real 60 ms steps come from the page itself: every rAF callback is wrapped
  // (evaluateOnNewDocument above) and, while armed, reads the clip back from the drawing buffer after it (the last
  // callback of a frame wins), keeping per 60 ms target the frame nearest to it. One load, one tap, real time.
  await page.evaluate((c, T) => {
    const cv = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const rc = cv.getBoundingClientRect(), s = cv.width / rc.width;
    const x = Math.round((c.x - rc.left) * s), w = Math.round(c.width * s), h = Math.round(c.height * s);
    const y = cv.height - Math.round((c.y - rc.top) * s) - h;
    window.__cap = { cv, x, y, w, h, T, keep: new Array(T.length).fill(null), tTap: performance.now() + 120, n: 0, armed: true };
    setTimeout(() => { window.__cap.tTap = performance.now(); window.__knotTurnMove(window.__capEdge); }, 120);
  }, clip, T_MS, await page.evaluate((e) => { window.__capEdge = e; }, shotEdge));
  await sleep(T_MS[T_MS.length - 1] + 600);
  const got = await page.evaluate(() => { const C = window.__cap; C.armed = false; return { n: C.n, w: C.w, h: C.h, err: C.err ?? null, ms: C.keep.map((k) => (k ? k.ms : null)) }; });
  meta.readback = { frames: got.n, w: got.w, h: got.h, err: got.err };
  for (let i = 0; i < T_MS.length; i++) {
    if (got.ms[i] === null) { meta.frames.push({ target: T_MS[i], ms: NaN }); continue; }
    const b64 = await page.evaluate((i) => { const d = window.__cap.keep[i].px; let s = ""; for (let k = 0; k < d.length; k += 0x8000) s += String.fromCharCode.apply(null, d.subarray(k, k + 0x8000)); return btoa(s); }, i);
    const rgba = Buffer.from(b64, "base64"), W = got.w, H = got.h, rgb = Buffer.alloc(W * H * 3);
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const si = ((H - 1 - yy) * W + xx) * 4, di = (yy * W + xx) * 3; rgb[di] = rgba[si]; rgb[di + 1] = rgba[si + 1]; rgb[di + 2] = rgba[si + 2]; }
    writeFileSync(join(OUT, `f${i}.png`), encodePNG({ W, H, data: rgb }));
    meta.frames.push({ target: T_MS[i], ms: +got.ms[i].toFixed(1) });
  }
  meta.stamp = await stamp(page);
  meta.build = await page.evaluate(() => [...document.querySelectorAll("div,span")].map((e) => e.textContent).find((t) => /^P\d/.test(t ?? ""))?.slice(0, 60));
  console.log(`${STAND} ${RP} ${TAG}: edge ${shotEdge} clip ${JSON.stringify(clip)} ms ${meta.frames.map((f) => f.ms.toFixed(0)).join(",")} stamp ${meta.stamp.slice(0, 60)}`);
} finally {
  writeFileSync(join(OUT, "meta.json"), JSON.stringify(meta, null, 1));
  await browser.close();
}

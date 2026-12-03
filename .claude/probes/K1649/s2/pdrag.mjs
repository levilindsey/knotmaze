// K1649 s2: picks, a drag and a move under the shader flow, on one page of one build (in-thread physics).
//   pick:  physics frozen, flow clock pinned (37.9): for every 5th sample of every chain, the point the frame DRAWS
//          (the sample, plus the flow offset when the samples carry no sway) must pick its own chain; then the same
//          with __knotGfOpts.sflow = false (the sway baked into the samples, master's path)
//   drag:  live clocks, physics on: grab the drawn thread nearest the view's centre, drag an arc for DRAG_S, shoot
//          the frame mid-drag and at the end; after it, the drawn thread nearest the pointer must be the grabbed chain
//   move:  release, wait asleep, play the first choice (__knotTurnMove), shoot mid-move, wait until it ends; then
//          freeze, pin the clocks and read the frame back with the shader flow on and off (same state): every
//          differing pixel, and those inside each marker's footprint
//   node pdrag.mjs <base> <outDir> <profileDir> <query> <name>    env DRAG_S=3 WATCHDOG=0
import puppeteer from "puppeteer-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
const [, , base, outDir, profileDir, query, name] = process.argv;
const DRAG_S = +(process.env.DRAG_S ?? 3);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    ...(process.env.WATCHDOG === "0" ? ["--disable-gpu-watchdog"] : [])],
});
const out = { name, base, query };
const page = await browser.newPage();
const errs = [];
page.on("pageerror", (e) => { errs.push(e.message.slice(0, 200)); console.log("pageerror", e.message.slice(0, 200)); });
await page.evaluateOnNewDocument(() => {
  window.__knotLoopMode = "continuous";
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  window.__k49gls = []; window.__k49lost = 0;
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const c = gc.apply(this, a);
    if (c && typeof WebGL2RenderingContext !== "undefined" && c instanceof WebGL2RenderingContext && !window.__k49gls.some((e) => e.gl === c)) {
      window.__k49gls.push({ canvas: this, gl: c });
      this.addEventListener("webglcontextlost", () => { if (this.isConnected) window.__k49lost++; });
    }
    return c;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.__k49frames = 0;
  window.requestAnimationFrame = (cb) => raf((t) => {
    cb(t);
    window.__k49frames++;
    const cap = window.__k49cap;
    if (!cap || cap.px || cap.wait-- > 0) return;
    const e = window.__k49gls.filter((x) => x.canvas.isConnected).sort((a, b) => b.canvas.width * b.canvas.height - a.canvas.width * a.canvas.height)[0];
    if (!e) return;
    const gl = e.gl;
    const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), al = gl.getParameter(gl.PACK_ALIGNMENT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.pixelStorei(gl.PACK_ALIGNMENT, al);
    cap.px = px; cap.w = w; cap.h = h;
  });
});
await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
await page.goto(`${base}/?${query}&phw=0&prp=off`, { waitUntil: "load", timeout: 900000 });
await page.bringToFront();
await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
await page.waitForFunction(() => { const r = window.__knotRenderer(); return !r.fxLive && !r.revealOn && (typeof r.appearFxAlive !== "function" || r.appearFxAlive() === 0); }, { timeout: 300000, polling: 300 });
await page.waitForFunction(() => (globalThis.__knotGf?.stats?.switchedMs ?? 0) > 0 && globalThis.__knotGf.stats.passes > 0, { timeout: 300000, polling: 300 });
await page.waitForFunction(() => window.__knotPerf().asleep, { timeout: 120000, polling: 300 }).catch(() => console.log(T(), "not asleep after 120 s"));
await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }" });
await page.mouse.move(2, 2);
console.log(T(), "ready");
const frames = (n) => page.evaluate((k) => new Promise((res) => { const s = window.__k49frames; const f = () => (window.__k49frames - s >= k ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const setSflow = (on) => page.evaluate((v) => { window.__knotGfOpts = { ...(window.__knotGfOpts ?? {}), sflow: v }; }, on);

// ---- pick ----
await page.evaluate(async () => {
  await window.__knotPhysFreeze(true);
  const r = window.__knotRenderer();
  window.__k49ac = r.advanceClocks; r.advanceClocks = () => {}; r.flowTime = 37.9;
});
const pickRun = () => page.evaluate(() => {
  const r = window.__knotRenderer(); const f = new Float32Array(2);
  let n = 0, ok = 0, maxD = 0, sumD = 0; const bad = [];
  for (let c = 0; c < r.chainSamples.length; c++) {
    const s = r.chainSamples[c]; if (!s) continue;
    for (let i = 3; i < s.count - 3; i += 5) {
      let x = s.positions[2 * i], y = s.positions[2 * i + 1];
      if (!r.flowBaked && r.flowStrength > 0) { r.flowOffset(x, y, f); x += f[0]; y += f[1]; }
      const p = r.pickThread(x, y, 0.3); n++;
      if (p && p.chain === c) { ok++; maxD = Math.max(maxD, p.dist); sumD += p.dist; } else if (bad.length < 12) bad.push({ c, i, got: p ? p.chain : null, d: p ? +p.dist.toFixed(3) : null });
    }
  }
  return { flowInShader: r.flowInShader, flowBaked: r.flowBaked, flowStrength: r.flowStrength, n, ok, meanDist: +(sumD / Math.max(1, ok)).toFixed(4), maxDist: +maxD.toFixed(4), bad };
});
await frames(12);
out.pickShader = await pickRun();
await setSflow(false); await frames(12);
out.pickBaked = await pickRun();
await setSflow(true); await frames(12);
console.log(T(), "pick", JSON.stringify({ s: out.pickShader, b: out.pickBaked }));

// ---- drag ----
await page.evaluate(async () => { const r = window.__knotRenderer(); r.advanceClocks = window.__k49ac; await window.__knotPhysFreeze(false); });
await frames(6);
const screenPt = () => page.evaluate((cx, cy) => {
  const r = window.__knotRenderer(); const wt = r.root.worldTransform; const f = new Float32Array(2);
  let best = null, bd = 1e18;
  for (let c = 0; c < r.chainSamples.length; c++) {
    const s = r.chainSamples[c]; if (!s) continue;
    for (let i = 2; i < s.count - 2; i += 2) {
      let x = s.positions[2 * i], y = s.positions[2 * i + 1];
      if (!r.flowBaked && r.flowStrength > 0) { r.flowOffset(x, y, f); x += f[0]; y += f[1]; }
      const X = wt.a * x + wt.c * y + wt.tx, Y = wt.b * x + wt.d * y + wt.ty;
      const d = (X - cx) ** 2 + (Y - cy) ** 2; if (d < bd) { bd = d; best = { x: X, y: Y, c, i, dPx: Math.sqrt(d) }; }
    }
  }
  return best;
}, 800, 450);
const nearestAt = (px, py) => page.evaluate((cx, cy) => {
  const r = window.__knotRenderer(); const wt = r.root.worldTransform; const f = new Float32Array(2);
  let best = null, bd = 1e18;
  for (let c = 0; c < r.chainSamples.length; c++) {
    const s = r.chainSamples[c]; if (!s) continue;
    for (let i = 0; i < s.count; i++) {
      let x = s.positions[2 * i], y = s.positions[2 * i + 1];
      if (!r.flowBaked && r.flowStrength > 0) { r.flowOffset(x, y, f); x += f[0]; y += f[1]; }
      const X = wt.a * x + wt.c * y + wt.tx, Y = wt.b * x + wt.d * y + wt.ty;
      const d = (X - cx) ** 2 + (Y - cy) ** 2; if (d < bd) { bd = d; best = { c, i, dPx: +Math.sqrt(d).toFixed(2) }; }
    }
  }
  return best;
}, px, py);
const pt = await screenPt(); out.dragPoint = pt;
const st0 = await page.evaluate(() => ({ rebuilds: globalThis.__knotGf.stats.rebuilds, passes: globalThis.__knotGf.stats.passes, frames: window.__k49frames }));
await page.mouse.move(pt.x, pt.y); await page.mouse.down();
const steps = Math.floor(DRAG_S * 1000 / 40);
let last = pt;
for (let s = 1; s <= steps; s++) {
  const u = s / steps;
  last = { x: pt.x + 150 * u, y: pt.y + 95 * Math.sin(u * Math.PI * 0.9) + 30 * u };
  await page.mouse.move(last.x, last.y);
  if (s === Math.floor(steps / 2)) await page.screenshot({ path: join(outDir, `${name}_dragmid.png`) });
  await sleep(40);
}
await frames(3);
out.dragEnd = { pointer: last, nearest: await nearestAt(last.x, last.y), inShader: await page.evaluate(() => window.__knotRenderer().flowInShader) };
await page.screenshot({ path: join(outDir, `${name}_dragend.png`) });
await page.mouse.up();
out.dragStats = await page.evaluate((b) => ({ rebuilds: globalThis.__knotGf.stats.rebuilds - b.rebuilds, passes: globalThis.__knotGf.stats.passes - b.passes, frames: window.__k49frames - b.frames, lost: window.__k49lost }), st0);
await page.mouse.move(2, 2);
console.log(T(), "drag", JSON.stringify({ pt, end: out.dragEnd, st: out.dragStats }));

// ---- move ----
await page.waitForFunction(() => window.__knotPerf().asleep, { timeout: 120000, polling: 300 }).catch(() => console.log(T(), "not asleep after the drag"));
const ch = await page.evaluate(() => { const F = window.__knotFabric(); return F ? { head: F.head, choices: (F.choices ?? []).map((c) => ({ edge: c.edge ?? c.eid ?? c.id, x: c.x ?? c.screen?.x, y: c.y ?? c.screen?.y })) } : null; });
out.choices = ch;
if (ch && ch.choices.length) {
  const e = ch.choices[0].edge;
  out.moved = await page.evaluate((eid) => window.__knotTurnMove(eid), e);
  await sleep(250);
  await page.screenshot({ path: join(outDir, `${name}_movemid.png`) });
  await page.waitForFunction(() => !window.__knotFabric().animating, { timeout: 30000, polling: 100 }).catch(() => console.log(T(), "move still animating"));
  await sleep(500);
  out.headAfter = await page.evaluate(() => window.__knotFabric().head);
}
// same state, shader flow on and off
await page.evaluate(async () => {
  await window.__knotPhysFreeze(true);
  const r = window.__knotRenderer();
  r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
  if (window.__knotPinClocks) window.__knotPinClocks(100);
  r.flowTime = 41.3;
});
const grab = async (tag) => {
  await frames(30);
  await page.evaluate(() => { window.__k49cap = { wait: 3 }; });
  await page.waitForFunction(() => !!window.__k49cap.px, { timeout: 60000, polling: 50 });
  const b64 = await page.evaluate(() => { const g = window.__k49cap; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); });
  const m = await page.evaluate(() => ({ w: window.__k49cap.w, h: window.__k49cap.h, inShader: window.__knotRenderer().flowInShader, baked: window.__knotRenderer().flowBaked }));
  const buf = Buffer.from(b64, "base64");
  writeFileSync(join(outDir, `${name}_${tag}_0.rgba.gz`), gzipSync(buf, { level: 6 }));
  writeFileSync(join(outDir, `${name}_${tag}.json`), JSON.stringify({ name: `${name}_${tag}`, caps: [m] }));
  return { buf, m };
};
const on = await grab("on");
// markers: world positions to screen px (bottom-up rows in the readback)
const marksNow = () => page.evaluate(() => {
  const FR = window.__knotFabricRenderer?.();
  const ms = FR?.markers ? Object.entries(FR.markers) : [];
  return ms.map(([k, m]) => { const g = m?.mesh?.getGlobalPosition?.(); return g ? { k, x: g.x, y: g.y, vis: !!m.mesh.visible } : { k }; });
});
const marksOn = await marksNow();
await setSflow(false);
const off = await grab("off");
const marksOff = await marksNow();
await setSflow(true);
// control: the shader flow on again, same frozen state (what the unpinned clocks alone change)
const on2 = await grab("on2");
let cpx = 0, cmx = 0;
for (let i = 0; i < on.buf.length; i += 4) {
  const d = Math.max(Math.abs(on.buf[i] - on2.buf[i]), Math.abs(on.buf[i + 1] - on2.buf[i + 1]), Math.abs(on.buf[i + 2] - on2.buf[i + 2]));
  if (d) { cpx++; cmx = Math.max(cmx, d); }
}
out.moveCtl = { px: cpx, max: cmx };
out.markerShift = marksOn.map((a, k) => { const b = marksOff[k]; return { k: a.k, dPx: a.x != null && b?.x != null ? Math.hypot(a.x - b.x, a.y - b.y) : null }; });
const marks = marksOn;
const W = on.m.w, H = on.m.h;
let px = 0, mx = 0; const inMark = {};
for (const mk of marks) inMark[mk.k] = 0;
for (let i = 0; i < on.buf.length; i += 4) {
  const d = Math.max(Math.abs(on.buf[i] - off.buf[i]), Math.abs(on.buf[i + 1] - off.buf[i + 1]), Math.abs(on.buf[i + 2] - off.buf[i + 2]));
  if (!d) continue;
  px++; mx = Math.max(mx, d);
  const p = i / 4, x = p % W, y = H - 1 - Math.floor(p / W);
  for (const mk of marks) if (mk.x != null && Math.abs(x - mk.x) <= 14 && Math.abs(y - mk.y) <= 14) inMark[mk.k]++;
}
out.moveAB = { on: on.m, off: off.m, px, max: mx, markers: marks, inMarker14: inMark };
out.errors = errs; out.lost = await page.evaluate(() => window.__k49lost);
console.log(T(), "move", JSON.stringify({ moved: out.moved, head: out.headAfter, ab: { px, max: mx, inMark }, ctl: out.moveCtl, markerShift: out.markerShift }));
writeFileSync(join(outDir, `${name}.json`), JSON.stringify(out, null, 1));
await browser.close();

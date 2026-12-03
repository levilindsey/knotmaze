// K1682 s1: K1643 s14's exact_s.mjs (K1650's exact.mjs + the samples hash) plus
//   - env BUSY=<ms>: a busy-wait at the start of every rAF callback, from the first frame (slows frames);
//   - a record of the steady frame's draws (meta.draws): per draw call the program (source hash), the GL state that
//     selects pixels (fb, viewport, scissor, stencil, blend), every active uniform's value, and every sampler's texture
//     as a content hash (read back after the frame; float/int textures through an FBO) -> <name>_draws.json;
//   - gf's own inputs at the steady capture (meta.gf): __knotGf.gw (the gap window V, gi, texels, nPos) and every
//     typed array of __knotGf.tables as FNV-1a hashes, the stats that name the install;
//   - env SAVETEX=1: raw bytes of each data texture and of gw.V into <outDir>/tex/<hash>.bin (deduplicated).
// K1643 s14: K1650's exact.mjs plus, after the steady capture, an FNV-1a hash of the main thread's spline samples
// (meta.samples: every chain's positions and tangents as Float32 bits, totalLength and controlArcLengths as Float64).
// K1650 s1: is gf's first drawn frame the same on two builds? Holds gf's programs from completing (an outside
// hook on getProgramParameter(COMPLETION_STATUS_KHR) for programs with gf's vertex shader, so the pass AND the
// composite wait), lets the load run (D: its intro to the end), freezes one K868 state (hash-matched across
// builds), waits for a still view, then releases the hold and reads the canvas back (readPixels, inside the rAF
// task, after the app's frame) at the 1st, 2nd and 3rd gf composite, and once more ~2 s later (steady).
//   node .claude/probes/K1650/exact.mjs <base> <outDir> <profileDir> <query> <name>
//     env SIMT=40 HASH=<target> TRIES=6 INTRO=1 (wait for the reveal and its FX to end before the freeze)
//         PHW=0 (default: in-thread physics, the K868 form) DSF=1
//   writes <outDir>/<name>_c1.rgba, _c2, _c3, _steady (raw RGBA, bottom-up rows) and <name>.json
import puppeteer from "puppeteer-core";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitViewStill } from "../view_still.mjs";
import { alignFreezeParity } from "../freeze_parity.mjs";
const [, , base, outDir, profileDir, query, name] = process.argv;
const SIMT = +(process.env.SIMT ?? 40), TRIES = +(process.env.TRIES ?? 6), DSF = +(process.env.DSF ?? 1);
const INTRO = process.env.INTRO === "1";
let HASH = process.env.HASH ?? "";
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(); const T = () => ((Date.now() - T0) / 1000).toFixed(0) + "s";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: profileDir, protocolTimeout: 1800000,
  args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50", "--window-size=1660,1060",
    "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
    // K1682: FAST=1 unlocks the frame rate (frames sped up)
    ...(process.env.FAST === "1" ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])],
});
const BUSY = +(process.env.BUSY ?? 0);
const BOX = process.env.BOX ? process.env.BOX.trim().split(/[\s,]+/).map(Number) : null;
const hooks = (O) => {
  window.__k82busy = O.busy; window.__k82box = O.box;
  window.__knotLoopMode = "continuous";
  // K1682: texture bookkeeping (format and size per level-0 upload, whether data was uploaded), draw recording
  const fnvA = (u8, h = 2166136261) => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } return h; };
  const fnvS = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
  const texInfo = new WeakMap(); let texN = 0;
  const fbInfo = new WeakMap(); let fbN = 0;
  const P = WebGL2RenderingContext.prototype;
  const bindingOf = { 0x0de1: 0x8069, 0x8c1a: 0x8c1d, 0x806f: 0x806a };
  const ct = P.createTexture; P.createTexture = function () { const t = ct.call(this); if (t) texInfo.set(t, { id: ++texN }); return t; };
  const cf = P.createFramebuffer; P.createFramebuffer = function () { const f = cf.call(this); if (f) fbInfo.set(f, { id: ++fbN }); return f; };
  const cur = (gl, target) => { const b = bindingOf[target]; return b ? gl.getParameter(b) : null; };
  const ts2 = P.texStorage2D; P.texStorage2D = function (target, levels, ifmt, w, h) {
    const t = cur(this, target); const i = t && texInfo.get(t); if (i) Object.assign(i, { tgt: target, ifmt, w, h, d: 0 });
    return ts2.apply(this, arguments);
  };
  const ti2 = P.texImage2D; P.texImage2D = function (target, level) {
    if (level === 0) {
      const t = cur(this, target); const i = t && texInfo.get(t);
      if (i) {
        if (arguments.length >= 8) Object.assign(i, { tgt: target, ifmt: arguments[2], w: arguments[3], h: arguments[4], fmt: arguments[6], type: arguments[7], d: arguments[8] != null ? 1 : 0 });
        else { const s = arguments[5]; Object.assign(i, { tgt: target, ifmt: arguments[2], w: s?.width, h: s?.height, fmt: arguments[3], type: arguments[4], d: 1 }); }
      }
    }
    return ti2.apply(this, arguments);
  };
  const tsi2 = P.texSubImage2D; P.texSubImage2D = function (target) { const t = cur(this, target); const i = t && texInfo.get(t); if (i) i.d = (i.d | 0) + 1; return tsi2.apply(this, arguments); };
  const fbt = P.framebufferTexture2D; P.framebufferTexture2D = function (tg, att, ttg, tex) { const i = tex && texInfo.get(tex); if (i) i.rt = 1; return fbt.apply(this, arguments); };
  window.__k82 = { texInfo, fbInfo, fnvA, fnvS };
  const progInfo = new WeakMap(); let progN = 0;
  const SAMPLERS = new Set([0x8b5e, 0x8b5f, 0x8b60, 0x8dc1, 0x8dca, 0x8dcb, 0x8dcc, 0x8dcf, 0x8dd2, 0x8dd3, 0x8dd4, 0x8dd7, 0x8b62, 0x8dc4, 0x8dc5]);
  const progOf = (gl, p) => {
    let i = progInfo.get(p);
    if (!i) {
      const srcs = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderSource(s) ?? "");
      const fs = srcs[1] ?? srcs[0] ?? "";
      const name = /SHADER_NAME\s+(\S+)/.exec(srcs.join("\n"))?.[1] ?? "";
      const us = [];
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
      for (let k = 0; k < n; k++) {
        const a = gl.getActiveUniform(p, k); if (!a) continue;
        const base = a.name.replace(/\[0\]$/, "");
        for (let e = 0; e < a.size; e++) {
          const nm = a.size > 1 ? `${base}[${e}]` : a.name;
          const loc = gl.getUniformLocation(p, nm); if (loc) us.push({ nm, loc, type: a.type });
        }
      }
      i = { id: ++progN, key: fnvS(srcs.join("\u0000")), name, gf: srcs.some((s) => s.includes("id == 1 ? 3.0 : -1.0")), fsLen: fs.length, us };
      progInfo.set(p, i);
    }
    return i;
  };
  const rec = (gl, kind, args) => {
    const D = window.__k82draws; if (!D) return;
    const p = gl.getParameter(gl.CURRENT_PROGRAM); if (!p) { D.push({ kind, prog: null }); return; }
    const pi = progOf(gl, p);
    const u = {}; const tex = {};
    const au = gl.getParameter(gl.ACTIVE_TEXTURE);
    for (const x of pi.us) {
      let v = gl.getUniform(p, x.loc);
      if (v && typeof v === "object" && "length" in v) v = Array.from(v);
      u[x.nm] = v;
      if (SAMPLERS.has(x.type)) {
        const unit = Array.isArray(v) ? v[0] : v;
        gl.activeTexture(gl.TEXTURE0 + unit);
        const bt = x.type === 0x8dc1 || x.type === 0x8dcf || x.type === 0x8dd7 ? 0x8c1d : x.type === 0x8b5f || x.type === 0x8dcb || x.type === 0x8dd3 ? 0x806a : 0x8069;
        const t = gl.getParameter(bt);
        tex[x.nm] = t;
      }
    }
    gl.activeTexture(au);
    const fb = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
    const st = {
      fb: fb ? fbInfo.get(fb)?.id ?? -1 : 0, vp: Array.from(gl.getParameter(gl.VIEWPORT)),
      sc: gl.isEnabled(gl.SCISSOR_TEST) ? Array.from(gl.getParameter(gl.SCISSOR_BOX)) : null,
      stn: gl.isEnabled(gl.STENCIL_TEST) ? [gl.getParameter(gl.STENCIL_FUNC), gl.getParameter(gl.STENCIL_REF), gl.getParameter(gl.STENCIL_VALUE_MASK), gl.getParameter(gl.STENCIL_FAIL), gl.getParameter(gl.STENCIL_PASS_DEPTH_PASS), gl.getParameter(gl.STENCIL_WRITEMASK)] : null,
      bl: gl.isEnabled(gl.BLEND) ? [gl.getParameter(gl.BLEND_SRC_RGB), gl.getParameter(gl.BLEND_DST_RGB), gl.getParameter(gl.BLEND_SRC_ALPHA), gl.getParameter(gl.BLEND_DST_ALPHA)] : null,
      dt: gl.isEnabled(gl.DEPTH_TEST) ? gl.getParameter(gl.DEPTH_FUNC) : null,
      cm: Array.from(gl.getParameter(gl.COLOR_WRITEMASK)),
    };
    // K1682: the sampled textures' sampling state (texture params + sampler objects), the vertex inputs' contents
    const tp = {};
    for (const x of pi.us) if (SAMPLERS.has(x.type)) {
      const unit = Array.isArray(u[x.nm]) ? u[x.nm][0] : u[x.nm];
      gl.activeTexture(gl.TEXTURE0 + unit);
      const smp = gl.getParameter(gl.SAMPLER_BINDING);
      const t2 = tex[x.nm] && texInfo.get(tex[x.nm])?.tgt === 0x0de1;
      tp[x.nm] = [smp ? "smp" : "", t2 ? gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER) : 0, t2 ? gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER) : 0,
        t2 ? gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S) : 0, t2 ? gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T) : 0,
        smp ? gl.getSamplerParameter(smp, gl.TEXTURE_MIN_FILTER) : 0, smp ? gl.getSamplerParameter(smp, gl.TEXTURE_MAG_FILTER) : 0];
    }
    gl.activeTexture(au);
    const bufHash = (b) => {
      if (!b) return null;
      const prev = gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
      gl.bindBuffer(gl.COPY_READ_BUFFER, b);
      const n = gl.getBufferParameter(gl.COPY_READ_BUFFER, gl.BUFFER_SIZE);
      const a = new Uint8Array(n);
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, a);
      gl.bindBuffer(gl.COPY_READ_BUFFER, prev);
      lastBuf = a;
      return fnvA(a).toString(16).padStart(8, "0") + ":" + n;
    };
    let lastBuf = null;
    const va = [];
    // K1682: a vertex stream with a 4-byte color at offset 20 and stride 24 (Pixi's ParticleContainer dynamic
    // buffer: vertex xy @0, position xy @8, rotation @16, color RGBA8 @20): every vertex whose alpha byte is not 0
    const pa = [];
    const nA = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
    for (let i = 0; i < nA; i++) {
      if (!gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_ENABLED)) continue;
      const b = gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
      const sz = gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_SIZE), ty = gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_TYPE), sd = gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_STRIDE), of = gl.getVertexAttribOffset(i, gl.VERTEX_ATTRIB_ARRAY_POINTER);
      va.push([i, sz, ty, sd, of, gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_DIVISOR), bufHash(b)]);
      if (sz === 4 && ty === 0x1401 && sd === 24 && of === 20 && lastBuf && !pa.length) {
        const f = new Float32Array(lastBuf.buffer, 0, lastBuf.byteLength >> 2);
        for (let v = 0; v < lastBuf.byteLength / 24 && pa.length < 400; v++) {
          const A = lastBuf[v * 24 + 23];
          if (A) pa.push([v, +f[v * 6].toFixed(3), +f[v * 6 + 1].toFixed(3), +f[v * 6 + 2].toFixed(3), +f[v * 6 + 3].toFixed(3), lastBuf[v * 24 + 20], lastBuf[v * 24 + 21], lastBuf[v * 24 + 22], A]);
        }
        if (!pa.length) pa.push("none");
      }
    }
    const eb = kind.startsWith("drawElements") || kind === "drawRangeElements" ? bufHash(gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)) : null;
    D.push({ kind, args: Array.from(args).map((a) => (typeof a === "number" ? a : String(a))), prog: { id: pi.id, key: pi.key, name: pi.name, gf: pi.gf, fsLen: pi.fsLen }, st, u, tex, tp, va, eb, pa: pa.length ? pa : undefined });
  };
  // K1682: env BOX = "x,y,w,h" (readPixels coordinates, bottom-up): after each draw into the default framebuffer, read
  // that rectangle (the draw's output so far), so two loads show the first draw whose output differs there
  const after = (gl) => {
    const D = window.__k82draws; const B = window.__k82box;
    if (!D || !D.length || !B) return;
    if (gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)) return;
    const rfb = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), al = gl.getParameter(gl.PACK_ALIGNMENT);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    const a = new Uint8Array(B[2] * B[3] * 4);
    gl.readPixels(B[0], B[1], B[2], B[3], gl.RGBA, gl.UNSIGNED_BYTE, a);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rfb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.pixelStorei(gl.PACK_ALIGNMENT, al);
    D[D.length - 1].box = Array.from(a);
  };
  for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) {
    const o = P[k]; P[k] = function () { if (window.__k82draws) { try { rec(this, k, arguments); } catch (e) { window.__k82draws.push({ kind: k, err: String(e) }); } } const r = o.apply(this, arguments); if (window.__k82draws) { try { after(this); } catch (e) { window.__k82draws.push({ kind: "after", err: String(e) }); } } return r; };
  }
  // after the frame: one content hash per sampled texture (level 0), raw bytes kept for data textures
  window.__k82readTex = (gl, draws) => {
    const out = new Map(); const fb = gl.createFramebuffer(); const raw = new Map();
    const cbf = gl.getExtension("EXT_color_buffer_float");
    const F = new Set([0x822e, 0x8230, 0x8814, 0x822d, 0x822f, 0x881a, 0x8c3a, 0x8815]);
    const UI = new Set([0x8236, 0x823c, 0x8d70, 0x8d71, 0x8232, 0x8234, 0x8d76, 0x8d77, 0x8d7c, 0x8238, 0x823a, 0x8d7d, 0x906f]);
    const SI = new Set([0x8235, 0x823b, 0x8d82, 0x8d83, 0x8231, 0x8233, 0x8d88, 0x8d89, 0x8d8e, 0x8237, 0x8239, 0x8d8f]);
    for (const d of draws) {
      if (!d.tex) continue;
      const th = {};
      for (const [nm, t] of Object.entries(d.tex)) {
        if (!t) { th[nm] = null; continue; }
        const i = texInfo.get(t) ?? { id: -1 };
        let r = out.get(t);
        if (!r) {
          r = { id: i.id, ifmt: i.ifmt, w: i.w, h: i.h, d: i.d, rt: i.rt ?? 0, tgt: i.tgt, hash: null, why: "" };
          if (i.tgt !== 0x0de1 || !(i.w > 0 && i.h > 0)) r.why = "not 2D or no size";
          else {
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            fbt.call(gl, gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
            const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
            if (s !== gl.FRAMEBUFFER_COMPLETE) r.why = "fbo " + s.toString(16);
            else {
              let a, fmt, type;
              if (F.has(i.ifmt)) { a = new Float32Array(i.w * i.h * 4); fmt = gl.RGBA; type = gl.FLOAT; }
              else if (UI.has(i.ifmt)) { a = new Uint32Array(i.w * i.h * 4); fmt = gl.RGBA_INTEGER; type = gl.UNSIGNED_INT; }
              else if (SI.has(i.ifmt)) { a = new Int32Array(i.w * i.h * 4); fmt = gl.RGBA_INTEGER; type = gl.INT; }
              else { a = new Uint8Array(i.w * i.h * 4); fmt = gl.RGBA; type = gl.UNSIGNED_BYTE; }
              gl.readPixels(0, 0, i.w, i.h, fmt, type, a);
              const e = gl.getError();
              if (e) r.why = "read err " + e.toString(16);
              const u8 = new Uint8Array(a.buffer);
              r.hash = fnvA(u8).toString(16).padStart(8, "0");
              if (!r.rt && u8.length <= 64e6) raw.set(r.hash, a);
            }
            fbt.call(gl, gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
          }
          out.set(t, r);
        }
        th[nm] = r;
      }
      d.tex = th;
    }
    gl.deleteFramebuffer(fb);
    window.__k82raw = raw;
    return !!cbf;
  };
  try { localStorage.setItem("knotmaze.panelOpen", "0"); } catch {}
  window.__k50hold = true;
  window.__k50held = 0;
  window.__k50gls = [];
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const c = gc.apply(this, a);
    if (c && typeof WebGL2RenderingContext !== "undefined" && c instanceof WebGL2RenderingContext && !window.__k50gls.some((e) => e.gl === c)) window.__k50gls.push({ canvas: this, gl: c });
    return c;
  };
  const isGf = new WeakMap();
  const gpp = WebGL2RenderingContext.prototype.getProgramParameter;
  WebGL2RenderingContext.prototype.getProgramParameter = function (p, pn) {
    if (pn === 0x91b1 && window.__k50hold) {
      let f = isGf.get(p);
      if (f === undefined) {
        f = (this.getAttachedShaders(p) ?? []).some((s) => (this.getShaderSource(s) ?? "").includes("id == 1 ? 3.0 : -1.0"));
        isGf.set(p, f);
      }
      if (f) { window.__k50held++; return false; }
    }
    return gpp.call(this, p, pn);
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (window.__k82busy > 0) { const e = performance.now() + window.__k82busy; while (performance.now() < e); }
    const cap0 = window.__k50cap;
    // record every frame's draws once the steady capture is armed; the steady frame keeps its record
    window.__k82draws = cap0 && cap0.steady && !cap0.got.steady ? [] : null;
    cb(t);
    const D = window.__k82draws; window.__k82draws = null;
    const cap = window.__k50cap;
    const g = globalThis.__knotGf;
    if (!cap || !g) return;
    if (D && cap.steady && g.stats.composites > cap.steadyAt && !cap.got.steady) cap.draws = D;
    const n = g.stats.composites;
    let key = null;
    if (n >= 1 && n <= 3 && !cap.got["c" + n]) key = "c" + n;
    else if (cap.steady && n > cap.steadyAt && !cap.got.steady) key = "steady";
    else if (cap.extra && n > cap.extraAt && !cap.got[cap.extra]) key = cap.extra; // K1682 FXTEST captures
    if (!key) return;
    const e = window.__k50gls.filter((x) => x.canvas.isConnected).sort((a, b) => b.canvas.width * b.canvas.height - a.canvas.width * a.canvas.height)[0];
    if (!e) return;
    const gl = e.gl;
    const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    const pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    const al = gl.getParameter(gl.PACK_ALIGNMENT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
    gl.pixelStorei(gl.PACK_ALIGNMENT, al);
    cap.got[key] = { w, h, px, n, t: performance.now(), switchedMs: g.stats.switchedMs, rebuilds: g.stats.rebuilds };
    if (key === "steady" && cap.draws) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      try { cap.cbf = window.__k82readTex(gl, cap.draws); } catch (err) { cap.texErr = String(err); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
    }
  });
};
async function attempt() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 200)));
  await page.evaluateOnNewDocument(hooks, { busy: BUSY, box: BOX });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: DSF });
  const q = `${query}${process.env.PHW === "1" ? "" : "&phw=0"}&prp=off`;
  await page.goto(`${base}/?${q}`, { waitUntil: "load", timeout: 900000 });
  await page.bringToFront();
  await page.waitForFunction(() => { const s = window.__knotPerf?.()?.state; return s && s !== "loading"; }, { timeout: 900000, polling: 300 });
  await page.waitForFunction(() => (globalThis.__knotGf?.stats?.compileIssued ?? 0) >= 1, { timeout: 300000, polling: 300 });
  if (INTRO) await page.waitForFunction(() => { const r = window.__knotRenderer(); return !r.fxLive && !r.revealOn; }, { timeout: 300000, polling: 300 });
  // K1682: FXDRAIN=1 (the proposed fix) also waits for the reveal's particle pool to drain, so the pinned clocks
  // (tickPaint at dt 0) cannot freeze fading motes over the knot. Without it the pool's survivors depend on frame timing.
  if (process.env.FXDRAIN === "1") await page.waitForFunction(() => window.__knotRenderer().appearFxAlive() === 0, { timeout: 60000, polling: 100 });
  await sleep(500);
  await alignFreezeParity(page, SIMT);
  const h = await page.evaluate(async (t, FT) => {
    await window.__knotPhysFreeze(true);
    await window.__knotStepUntil(t);
    const r = window.__knotRenderer();
    r.advanceClocks = () => {}; r.paintClock = 100; r.pulseBorn = 0;
    // K1544: the flow clock runs on in tickPaint with real dt, so two loads freeze at load-dependent flow phases
    // (every ribbon edge differs on a flow-on link such as D). Pin it (tickPaint at dt 0, background, explore)
    // and set one phase. FLOWT=-1 leaves it.
    window.__k1682PreAlive = r.appearFxAlive?.() ?? -1; // K1682 s2: the pool at the pin (fix (b) clears it there)
    if (window.__knotPinClocks) window.__knotPinClocks(100);
    if (FT >= 0) r.flowTime = FT;
    window.__knotLoop?.({ continuous: true });
    const d = await window.__knotPhysDump();
    const hh = d?.hashes ?? d; return String(hh?.all ?? JSON.stringify(hh).slice(0, 80));
  }, SIMT, +(process.env.FLOWT ?? 37));
  return { page, h };
}
let page = null, h = "";
for (let k = 0; k < TRIES; k++) {
  const a = await attempt();
  if (HASH && a.h !== HASH) { console.log(T(), `${name}: hash ${a.h} != ${HASH}, reload`); await a.page.close(); continue; }
  page = a.page; h = a.h; break;
}
if (!page) { console.log(T(), `${name}: no load reached ${HASH}`); await browser.close(); process.exit(2); }
await page.addStyleTag({ content: "body * { visibility: hidden !important; } canvas { visibility: visible !important; }" });
await page.mouse.move(2, 2);
// The fit camera stops (K6-2's CAMERA gate) anywhere within CONVERGED_PX (0.01 px) of the target, at a point
// that depends on the frames before it, so two builds whose intros ran at different frame rates rest a few
// thousandths of a pixel apart (and the paint's grain turns that into 200k px). Input frames run updateCamera
// (frame_loop.ts), whose computeFitTarget (every 3rd call) reads the frozen positions and whose snap lands
// fitCur exactly on that target: 9 of them put both builds on the same view. REFIT=0 skips it.
const viewBefore = await page.evaluate(() => window.__knotView?.() ?? null);
if (process.env.REFIT !== "0") for (let k = 0; k < 9; k++) {
  await page.mouse.move(k % 2 ? 3 : 2, 2);
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))));
}
await page.mouse.move(2, 2);
const still = await waitViewStill(page);
const viewAfter = await page.evaluate(() => window.__knotView?.() ?? null);
await sleep(1500);
const pre = await page.evaluate(() => { const s = globalThis.__knotGf.stats; return { switchedMs: s.switchedMs, composites: s.composites, rebuilds: s.rebuilds, threadBuilds: s.threadBuilds, waitFrames: s.waitFrames ?? null, issued: s.compileIssued, ready: s.compileReady, held: window.__k50held, flowT: window.__knotRenderer().flowTime }; });
console.log(T(), `${name}: hash ${h} still ${!!still} pre ${JSON.stringify(pre)}`);
if (pre.switchedMs > 0) console.log(T(), `${name}: WARNING switched before the release (the hold did not hold)`);
await page.evaluate(() => { window.__k50cap = { got: {} }; window.__k50hold = false; });
await page.waitForFunction(() => !!window.__k50cap.got.c3, { timeout: 600000, polling: 100 });
await sleep(2000);
await page.evaluate(() => { const c = window.__k50cap; c.steadyAt = globalThis.__knotGf.stats.composites; c.steady = true; });
await page.waitForFunction(() => !!window.__k50cap.got.steady, { timeout: 60000, polling: 100 });
const view = await page.evaluate(() => { const w = window.__knotRenderer().root.worldTransform; return [w.a, w.b, w.c, w.d, w.tx, w.ty].map((x) => x.toPrecision(17)).join(","); });
const meta = { name, hash: h, view, still: still ? still.v ?? still : null, viewBefore, viewAfter, pre, caps: {} };
for (const key of ["c1", "c2", "c3", "steady"]) {
  const b64 = await page.evaluate((k) => { const g = window.__k50cap.got[k]; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); }, key);
  const info = await page.evaluate((k) => { const g = window.__k50cap.got[k]; return { w: g.w, h: g.h, n: g.n, t: g.t, switchedMs: g.switchedMs, rebuilds: g.rebuilds }; }, key);
  writeFileSync(join(outDir, `${name}_${key}.rgba`), Buffer.from(b64, "base64"));
  meta.caps[key] = info;
}
meta.post = await page.evaluate(() => { const s = globalThis.__knotGf.stats; return { switchedMs: s.switchedMs, composites: s.composites, rebuilds: s.rebuilds, threadBuilds: s.threadBuilds, waitFrames: s.waitFrames ?? null, fallback: s.fallback }; });
meta.samples = await page.evaluate(() => { const R = window.__knotRenderer(); const fnv = (h, u8) => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } return h; }; const f64 = new Float64Array(1), b64 = new Uint8Array(f64.buffer); let all = 2166136261; for (const s of R.chainSamples) { if (!s) { all = fnv(all, new Uint8Array([0])); continue; } all = fnv(all, new Uint8Array(s.positions.buffer, s.positions.byteOffset, s.positions.byteLength)); all = fnv(all, new Uint8Array(s.tangents.buffer, s.tangents.byteOffset, s.tangents.byteLength)); f64[0] = s.totalLength; all = fnv(all, b64); for (const v of s.controlArcLengths) { f64[0] = v; all = fnv(all, b64); } } return all.toString(16).padStart(8, "0"); });
// K1682: the steady frame's draws, gf's inputs, the steady pixels' hash
meta.busy = BUSY; meta.box = BOX;
// K1682: the reveal's particle pool (AppearFxSystem) at the steady capture: frozen by the pinned clocks (tickPaint
// at dt 0) with whatever was alive at the pin, drawn on top of the knot. Each live slot in canvas pixels
// (top-down), its on-screen radius, alpha and tint.
meta.fx = await page.evaluate(() => {
  try {
    const R = window.__knotRenderer(); const rf = R.revealFx; const fx = rf?.appearFxSys;
    const preAlive = window.__k1682PreAlive ?? null;
    if (!fx) return { none: true, appearFx: rf?.appearFx ?? null, preAlive };
    const c = fx.container; const W = c.worldTransform; const cv = document.querySelector("canvas"); const k = cv.width / cv.getBoundingClientRect().width;
    const tex = c.texture ?? fx.slots[0]?.texture; const tw = tex?.width ?? 0;
    const out = [];
    for (let i = 0; i < Math.max(fx.alive, fx.shown); i++) {
      const p = fx.slots[i];
      out.push([i, +((W.a * p.x + W.c * p.y + W.tx) * k).toFixed(2), +((W.b * p.x + W.d * p.y + W.ty) * k).toFixed(2),
        +(0.5 * tw * p.scaleX * Math.hypot(W.a, W.b) * k).toFixed(2), +p.alpha.toPrecision(4), p.tint?.toString?.(16) ?? p.tint,
        +fx.data[i * 14 + 4].toPrecision(4), +fx.data[i * 14 + 5].toPrecision(4), fx.data[i * 14 + 7]]); // age, life, kind
    }
    return { preAlive, alive: fx.alive, shown: fx.shown, visible: c.visible, renderable: c.renderable, worldAlpha: c.worldAlpha ?? c.groupAlpha ?? null, style: fx.style, tw, dpr: k, slots: out };
  } catch (e) { return { err: String(e) }; }
});
// K1682 FXTEST=1: two more captures of the same frozen frame. "nofx": the particle container not rendered (the knot
// alone, what every load should share). "young": the container rendered with every live particle moved back to
// t = age/life = 0.85 (tick(0) recomputes its slot: same place, more alpha). Each is diffed against the steady.
if (process.env.FXTEST === "1") {
  meta.fxtest = {};
  const setups = {
    nofx: () => { const s = window.__knotRenderer().revealFx?.appearFxSys; if (s) s.container.renderable = false; return s?.alive ?? null; },
    young: () => { const s = window.__knotRenderer().revealFx?.appearFxSys; if (!s) return null; s.container.renderable = true; for (let i = 0; i < s.alive; i++) s.data[i * 14 + 4] = 0.85 * s.data[i * 14 + 5]; s.tick(0); return s.alive; },
  };
  const grab = async (key) => {
    await page.evaluate((k) => { const c = window.__k50cap; c.extra = k; c.extraAt = globalThis.__knotGf.stats.composites + 1; }, key);
    await page.waitForFunction((k) => !!window.__k50cap.got[k], { timeout: 30000, polling: 100 }, key);
    const b64 = await page.evaluate((k) => { const g = window.__k50cap.got[k]; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); }, key);
    const buf = Buffer.from(b64, "base64");
    writeFileSync(join(outDir, `${name}_${key}.rgba`), buf);
    return buf;
  };
  const steadyBuf = Buffer.from(await page.evaluate(() => { const g = window.__k50cap.got.steady; let s = ""; const C = 0x8000; for (let i = 0; i < g.px.length; i += C) s += String.fromCharCode.apply(null, g.px.subarray(i, i + C)); return btoa(s); }), "base64");
  const diff = (a, b) => { let n = 0, mx = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; const W = 1600, H = a.length / 4 / W; for (let p = 0; p < a.length / 4; p++) { let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a[4 * p + c] - b[4 * p + c])); if (!d) continue; n++; mx = Math.max(mx, d); const x = p % W, y = H - 1 - ((p / W) | 0); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return n ? { px: n, max: mx, x: [x0, x1], y: [y0, y1] } : { px: 0 }; };
  const fnvB = (u8) => { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
  for (const key of ["nofx", "young"]) {
    const alive = await page.evaluate(setups[key]);
    const buf = await grab(key);
    meta.fxtest[key] = { alive, hash: fnvB(buf), vsSteady: diff(steadyBuf, buf) };
  }
  meta.fxtest.young.vsNofx = diff(readFileSync(join(outDir, `${name}_nofx.rgba`)), readFileSync(join(outDir, `${name}_young.rgba`)));
  await page.evaluate(() => { const s = window.__knotRenderer().revealFx?.appearFxSys; if (s) s.container.renderable = true; });
  console.log(T(), `${name}: fxtest ${JSON.stringify(meta.fxtest)}`);
}
meta.gf = await page.evaluate(() => {
  const { fnvA } = window.__k82;
  const hv = (a) => { if (!a || typeof a !== "object" || !("buffer" in a) || !ArrayBuffer.isView(a)) return null; return fnvA(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).toString(16).padStart(8, "0") + ":" + a.length; };
  const g = globalThis.__knotGf;
  const out = { stats: {}, tables: {}, gw: null };
  for (const [k, v] of Object.entries(g.stats)) if (typeof v !== "object" || v === null) out.stats[k] = v; else { try { out.stats[k] = JSON.parse(JSON.stringify(v)); } catch { out.stats[k] = String(v); } }
  const T = g.tables;
  if (T) for (const [k, v] of Object.entries(T)) {
    if (ArrayBuffer.isView(v)) out.tables[k] = hv(v);
    else if (typeof v === "number" || typeof v === "string" || typeof v === "boolean" || v === null) out.tables[k] = v;
    else if (Array.isArray(v)) out.tables[k] = v.every((x) => typeof x === "number") ? v.join(",").slice(0, 400) : `array(${v.length})`;
    else if (v && typeof v === "object") { const o = {}; for (const [k2, v2] of Object.entries(v)) o[k2] = ArrayBuffer.isView(v2) ? hv(v2) : (typeof v2 === "object" ? typeof v2 : v2); out.tables[k] = o; }
  }
  const gw = g.gw;
  if (gw) { out.gw = { V: hv(gw.V), gi: Array.isArray(gw.gi) || ArrayBuffer.isView(gw.gi) ? hv(gw.gi) ?? String(gw.gi) : gw.gi, texels: gw.texels, nPos: gw.nPos }; out.gw.Vtab = hv(gw.V.subarray(0, 4 * gw.texels)); }
  out.home = g.home; out.rect = g.rect;
  const s = window.__k50cap.got.steady; out.steadyHash = fnvA(s.px).toString(16).padStart(8, "0");
  return out;
});
meta.draws = await page.evaluate(() => {
  const c = window.__k50cap;
  return { cbf: c.cbf ?? null, texErr: c.texErr ?? null, list: (c.draws ?? []).map((d) => ({ ...d, tex: d.tex })) };
});
if (process.env.SAVETEX === "1") {
  mkdirSync(join(outDir, "tex"), { recursive: true });
  const raws = await page.evaluate(() => {
    const out = []; const enc = (a) => { const u8 = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; const C = 0x8000; for (let i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); };
    for (const [h, a] of window.__k82raw ?? []) out.push([h, a.constructor.name, enc(a)]);
    const gw = globalThis.__knotGf.gw; if (gw) out.push(["gwV", "Float32Array", enc(gw.V)]);
    return out;
  });
  for (const [h, ty, b] of raws) { const p = join(outDir, "tex", `${h === "gwV" ? name + "_gwV" : h}.${ty}.bin`); if (h === "gwV" || !existsSync(p)) writeFileSync(p, Buffer.from(b, "base64")); }
}
writeFileSync(join(outDir, `${name}_draws.json`), JSON.stringify(meta.draws));
delete meta.draws;
writeFileSync(join(outDir, `${name}.json`), JSON.stringify(meta, null, 1));
console.log(T(), `${name}: samples ${meta.samples} done ${JSON.stringify(meta.caps)} post ${JSON.stringify(meta.post)}`);
await browser.close();

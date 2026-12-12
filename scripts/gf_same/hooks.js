// K1805 s5 (the sameness kit): the page-side hooks cap.mjs injects before the app loads (evaluateOnNewDocument).
// Nothing in src/ changes: the hooks wrap WebGL2 and WebGPU prototypes to find gf's packed RGBA32UI targets and read
// them back raw, so the kit runs on any build (master's WebGL, s2's gfb=wgpu).
//   WebGL2: texImage2D/texStorage2D with RGBA32UI record a uint texture; framebufferTexture2D ties it to an FBO;
//     every draw into an FBO holding one is logged with its program's role, read from the fragment source's markers
//     (gf_halves.ts: pass C writes "oP = gfCJ;", pass A "oP = gfHA;", pass B declares "usampler2D uHA;"; anything
//     else, a tier or split program, is "other"). Readback: readPixels RGBA_INTEGER / UNSIGNED_INT through a scratch
//     READ_FRAMEBUFFER (the previous binding restored).
//   WebGPU: createTexture ORs COPY_SRC into every rgba32uint render attachment (gf_wgpu.ts targets(): cj, half, out
//     in that order); createView and beginRenderPass log which target each pass writes, setScissorRect the rect.
//     Readback: copyTextureToBuffer + mapAsync. createShaderModule and createRenderPipelineAsync are recorded so the
//     kit can read getCompilationInfo for every module the page made.
// Rows come back as each API stores them (WebGL bottom-up, WebGPU top-down); cap.mjs records which, cmp.mjs flips.
(() => {
  const S = (globalThis.__gfSame = { gl: { tex: [], draws: [], frame: 0, errs: [] }, wg: { tex: [], passes: [], mods: [], pipes: [], errs: [] }, blobs: {} });
  let nextId = 1;
  const idOf = new WeakMap();
  const id = (o) => { if (!o) return 0; let k = idOf.get(o); if (!k) { k = nextId++; idOf.set(o, k); } return k; };
  // ---------------- WebGL2 ----------------
  const G = globalThis.WebGL2RenderingContext?.prototype;
  if (G) {
    const RGBA32UI = 0x8d70, FRAMEBUFFER = 0x8d40, DRAW_FRAMEBUFFER = 0x8ca9, READ_FRAMEBUFFER = 0x8ca8, TEXTURE0 = 0x84c0, FRAGMENT_SHADER = 0x8b30;
    const st = new WeakMap(); // gl -> { unit, bound: Map(unit -> tex), drawFbo }
    const ctx = (gl) => { let s = st.get(gl); if (!s) { s = { unit: 0, bound: new Map(), drawFbo: null, prog: null, scissor: null, scissorOn: false }; st.set(gl, s); } return s; };
    const texInfo = new WeakMap(); // tex -> { id, w, h, gl }
    const fboTex = new WeakMap(); // fbo -> tex (COLOR_ATTACHMENT0)
    const shSrc = new WeakMap(); // shader -> { type, src }
    const progRole = new WeakMap(); // program -> role
    const wrap = (name, f) => { const o = G[name]; if (typeof o === "function") G[name] = function (...a) { return f.call(this, o, a); }; };
    wrap("activeTexture", function (o, a) { ctx(this).unit = a[0] - TEXTURE0; return o.apply(this, a); });
    wrap("bindTexture", function (o, a) { if (a[0] === this.TEXTURE_2D) ctx(this).bound.set(ctx(this).unit, a[1]); return o.apply(this, a); });
    const noteTex = (gl, w, h) => {
      const t = ctx(gl).bound.get(ctx(gl).unit);
      if (!t) return;
      let i = texInfo.get(t);
      if (!i) { i = { id: id(t), w, h, gl, tex: t }; texInfo.set(t, i); S.gl.tex.push(i); }
      i.w = w; i.h = h;
    };
    wrap("texImage2D", function (o, a) { if (a[0] === this.TEXTURE_2D && a[2] === RGBA32UI && a.length >= 9) noteTex(this, a[3], a[4]); return o.apply(this, a); });
    wrap("texStorage2D", function (o, a) { if (a[0] === this.TEXTURE_2D && a[2] === RGBA32UI) noteTex(this, a[3], a[4]); return o.apply(this, a); });
    wrap("bindFramebuffer", function (o, a) { if (a[0] === FRAMEBUFFER || a[0] === DRAW_FRAMEBUFFER) ctx(this).drawFbo = a[1]; return o.apply(this, a); });
    wrap("framebufferTexture2D", function (o, a) {
      if (a[1] === this.COLOR_ATTACHMENT0 && (a[0] === FRAMEBUFFER || a[0] === DRAW_FRAMEBUFFER)) { const f = ctx(this).drawFbo; if (f) fboTex.set(f, a[3]); }
      return o.apply(this, a);
    });
    wrap("createShader", function (o, a) { const s = o.apply(this, a); if (s) shSrc.set(s, { type: a[0], src: "" }); return s; });
    wrap("shaderSource", function (o, a) { const r = shSrc.get(a[0]); if (r) r.src = a[1]; return o.apply(this, a); });
    wrap("attachShader", function (o, a) {
      const r = shSrc.get(a[1]);
      if (r && r.type === FRAGMENT_SHADER) {
        const s = r.src;
        progRole.set(a[0], /oP = gfCJ;/.test(s) ? "C" : /oP = gfHA;/.test(s) ? "A" : /usampler2D uHA;/.test(s) ? "B" : /usampler2D uC;/.test(s) ? "comp" : /out highp uvec4 oP;/.test(s) ? "packed" : "other");
      }
      return o.apply(this, a);
    });
    wrap("useProgram", function (o, a) { ctx(this).prog = a[0]; return o.apply(this, a); });
    wrap("scissor", function (o, a) { ctx(this).scissor = [a[0], a[1], a[2], a[3]]; return o.apply(this, a); });
    wrap("enable", function (o, a) { if (a[0] === this.SCISSOR_TEST) ctx(this).scissorOn = true; return o.apply(this, a); });
    wrap("disable", function (o, a) { if (a[0] === this.SCISSOR_TEST) ctx(this).scissorOn = false; return o.apply(this, a); });
    const noteDraw = (gl) => {
      const c = ctx(gl);
      const f = c.drawFbo;
      const t = f ? fboTex.get(f) : null;
      const i = t ? texInfo.get(t) : null;
      const role = progRole.get(c.prog) ?? "?";
      if (!i && role !== "comp") return;
      S.gl.draws.push({ t: performance.now(), role, tex: i ? i.id : 0, scissor: c.scissorOn ? c.scissor : null });
      if (S.gl.draws.length > 4000) S.gl.draws.splice(0, 2000);
      if (i) i[`by${role}`] = performance.now();
    };
    wrap("drawArrays", function (o, a) { noteDraw(this); return o.apply(this, a); });
    wrap("drawElements", function (o, a) { noteDraw(this); return o.apply(this, a); });
    // Readback of one uint texture: rows bottom-up (GL).
    S.gl.read = (texId) => {
      const i = S.gl.tex.find((x) => x.id === texId);
      if (!i) throw new Error(`no gl uint texture ${texId}`);
      const gl = i.gl;
      const prev = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(READ_FRAMEBUFFER, fb);
      gl.framebufferTexture2D(READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, i.tex, 0);
      const ok = gl.checkFramebufferStatus(READ_FRAMEBUFFER);
      const out = new Uint32Array(i.w * i.h * 4);
      if (ok === gl.FRAMEBUFFER_COMPLETE) gl.readPixels(0, 0, i.w, i.h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, out);
      const err = gl.getError();
      gl.bindFramebuffer(READ_FRAMEBUFFER, prev);
      gl.deleteFramebuffer(fb);
      if (ok !== gl.FRAMEBUFFER_COMPLETE || err) throw new Error(`gl readback ${texId}: status ${ok} error ${err}`);
      return { w: i.w, h: i.h, rows: "bottom-up", data: out };
    };
  }
  // ---------------- WebGPU ----------------
  const D = globalThis.GPUDevice?.prototype;
  if (D) {
    const A = globalThis.GPUAdapter.prototype;
    const rq = A.requestDevice;
    A.requestDevice = async function (...a) { const d = await rq.apply(this, a); S.wg.device = d; try { S.wg.adapter = { info: this.info ? { vendor: this.info.vendor, architecture: this.info.architecture, device: this.info.device, description: this.info.description } : null, features: [...this.features] }; } catch {} return d; };
    const viewTex = new WeakMap();
    const ct = D.createTexture;
    D.createTexture = function (desc) {
      let d = desc;
      const att = d && d.format === "rgba32uint" && (d.usage & GPUTextureUsage.RENDER_ATTACHMENT);
      if (att) d = { ...d, usage: d.usage | GPUTextureUsage.COPY_SRC };
      const t = ct.call(this, d);
      if (att) { const sz = Array.isArray(d.size) ? d.size : [d.size.width, d.size.height]; S.wg.tex.push({ id: id(t), w: sz[0], h: sz[1] ?? 1, tex: t, dead: false }); }
      return t;
    };
    const T = globalThis.GPUTexture.prototype;
    const cv = T.createView;
    T.createView = function (...a) { const v = cv.apply(this, a); viewTex.set(v, this); return v; };
    const de = T.destroy;
    T.destroy = function (...a) { const r = S.wg.tex.find((x) => x.tex === this); if (r) r.dead = true; return de.apply(this, a); };
    const E = globalThis.GPUCommandEncoder.prototype;
    const brp = E.beginRenderPass;
    let lastPass = null;
    E.beginRenderPass = function (desc) {
      const v = desc?.colorAttachments?.[0]?.view;
      const t = v ? viewTex.get(v) : null;
      lastPass = { t: performance.now(), tex: t ? id(t) : 0, uint: !!(t && S.wg.tex.some((x) => x.tex === t)), scissor: null };
      S.wg.passes.push(lastPass);
      if (S.wg.passes.length > 4000) S.wg.passes.splice(0, 2000);
      return brp.call(this, desc);
    };
    const R = globalThis.GPURenderPassEncoder.prototype;
    const ssr = R.setScissorRect;
    R.setScissorRect = function (...a) { if (lastPass) lastPass.scissor = a.slice(0, 4); return ssr.apply(this, a); };
    const csm = D.createShaderModule;
    D.createShaderModule = function (desc) { const m = csm.call(this, desc); S.wg.mods.push({ id: id(m), mod: m, len: desc?.code?.length ?? 0, head: (desc?.code ?? "").slice(0, 120), label: desc?.label ?? "" }); return m; };
    const crpa = D.createRenderPipelineAsync;
    D.createRenderPipelineAsync = function (desc) {
      const rec = { vs: id(desc?.vertex?.module), fs: id(desc?.fragment?.module), state: "pending", err: null, t0: performance.now(), t1: 0 };
      S.wg.pipes.push(rec);
      const p = crpa.call(this, desc);
      p.then(() => { rec.state = "ok"; rec.t1 = performance.now(); }, (e) => { rec.state = "rejected"; rec.err = String(e?.message ?? e).slice(0, 500); rec.t1 = performance.now(); });
      return p;
    };
    // Readback of one rgba32uint target: rows top-down (WebGPU).
    S.wg.read = async (texId) => {
      const r = S.wg.tex.find((x) => x.id === texId);
      const dev = S.wg.device;
      if (!r || !dev) throw new Error(`no wg texture ${texId} / device`);
      const bpr = Math.ceil((r.w * 16) / 256) * 256;
      const buf = dev.createBuffer({ size: bpr * r.h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      const enc = dev.createCommandEncoder();
      enc.copyTextureToBuffer({ texture: r.tex }, { buffer: buf, bytesPerRow: bpr, rowsPerImage: r.h }, [r.w, r.h]);
      dev.queue.submit([enc.finish()]);
      await buf.mapAsync(GPUMapMode.READ);
      const src = new Uint8Array(buf.getMappedRange());
      const out = new Uint32Array(r.w * r.h * 4);
      const o8 = new Uint8Array(out.buffer);
      for (let y = 0; y < r.h; y++) o8.set(src.subarray(y * bpr, y * bpr + r.w * 16), y * r.w * 16);
      buf.unmap(); buf.destroy();
      return { w: r.w, h: r.h, rows: "top-down", data: out };
    };
    // getCompilationInfo for every module the page made (the kit's pipeline check over what the page compiled).
    S.wg.compileInfo = async () => {
      const out = [];
      for (const m of S.wg.mods) {
        let msgs = [];
        try { const ci = await m.mod.getCompilationInfo(); msgs = ci.messages.map((x) => ({ type: x.type, line: x.lineNum, msg: String(x.message).slice(0, 300) })); } catch (e) { msgs = [{ type: "throw", msg: String(e?.message ?? e).slice(0, 300) }]; }
        out.push({ id: m.id, len: m.len, label: m.label, head: m.head, errors: msgs.filter((x) => x.type === "error").length, warnings: msgs.filter((x) => x.type === "warning").length, msgs: msgs.slice(0, 8) });
      }
      return out;
    };
  }
  // ---------------- transfer ----------------
  // Gzip a capture in the page (CompressionStream) and hand it to node as base64 slices.
  S.stash = async (key, u32) => {
    const gz = new Uint8Array(await new Response(new Blob([u32.buffer]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    S.blobs[key] = gz;
    return gz.length;
  };
  S.slice = (key, at, n) => {
    const b = S.blobs[key].subarray(at, at + n);
    let s = "";
    for (let k = 0; k < b.length; k += 0x8000) s += String.fromCharCode.apply(null, b.subarray(k, k + 0x8000));
    return btoa(s);
  };
  S.drop = (key) => { delete S.blobs[key]; };
  addEventListener("webglcontextlost", () => { S.gl.lost = (S.gl.lost ?? 0) + 1; }, true);
})();

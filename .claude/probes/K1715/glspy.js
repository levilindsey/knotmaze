// K1715: a WebGL2 spy injected before the app (evaluateOnNewDocument). It keeps a CPU shadow of every
// TEXTURE_2D whose uploads carry ArrayBufferView data (texImage2D / texStorage2D allocate it, texSubImage2D
// writes rows into it), with each texture's upload count, last frame, last performance.now() and the sim time
// then; and the shader sources of every program. window.__k1715.dump() hashes the shadows and reads every
// linked program's uniforms (getUniform), so two loads' GPU inputs can be compared table by table.
(() => {
  const P = WebGL2RenderingContext.prototype;
  const S = { nextTex: 1, nextProg: 1, texs: [], progs: [], frame: 0, sim: -1, ctxs: new WeakMap() };
  window.__k1715 = S;
  const raf = window.requestAnimationFrame.bind(window);
  const tick = () => { S.frame++; try { S.sim = window.__knotPS?.()?.simTime ?? -1; } catch { } raf(tick); };
  raf(tick);
  const st = (gl) => { let c = S.ctxs.get(gl); if (!c) { c = { unit: 0x84c0, bound: new Map() }; S.ctxs.set(gl, c); } return c; };
  const COMPS = { 0x1903: 1, 0x8227: 2, 0x1907: 3, 0x1908: 4, 0x8d94: 1, 0x8228: 2, 0x8d98: 3, 0x8d99: 4, 0x1906: 1, 0x1909: 1 };
  const BYTES = { 0x1401: 1, 0x1400: 1, 0x1406: 4, 0x1405: 4, 0x1404: 4, 0x140b: 2, 0x1403: 2, 0x1402: 2, 0x8d61: 2 };
  // sized internal format -> [comps, bytes] for texStorage2D
  const SIZED = { 0x8814: [4, 4], 0x822e: [1, 4], 0x8230: [2, 4], 0x8d70: [4, 4], 0x8058: [4, 1], 0x8236: [1, 4], 0x8d82: [4, 4] };
  const oCT = P.createTexture;
  P.createTexture = function () { const t = oCT.call(this); if (t) { t.__k = { id: S.nextTex++, w: 0, h: 0, bpt: 0, ifmt: 0, sh: null, up: 0, lastF: -1, lastT: -1, lastSim: -1, img: 0 }; S.texs.push(new WeakRef(t)); } return t; };
  const oAT = P.activeTexture;
  P.activeTexture = function (u) { st(this).unit = u; return oAT.call(this, u); };
  const oBT = P.bindTexture;
  P.bindTexture = function (tg, t) { if (tg === 0x0de1) st(this).bound.set(st(this).unit, t); return oBT.call(this, tg, t); };
  const cur = (gl, tg) => (tg === 0x0de1 ? st(gl).bound.get(st(gl).unit)?.__k : undefined);
  const mark = (k) => { k.up++; k.lastF = S.frame; k.lastT = performance.now(); k.lastSim = S.sim; };
  const bytesOf = (v, off, n) => new Uint8Array(v.buffer, v.byteOffset + (off ?? 0) * (v.BYTES_PER_ELEMENT ?? 1), n);
  const oTI = P.texImage2D;
  P.texImage2D = function (...a) {
    const r = oTI.apply(this, a);
    try {
      const k = cur(this, a[0]);
      if (k && a[1] === 0) {
        if (a.length >= 9 && (a[8] === null || ArrayBuffer.isView(a[8]))) {
          const w = a[3], h = a[4], bpt = (COMPS[a[6]] ?? 0) * (BYTES[a[7]] ?? 0);
          k.w = w; k.h = h; k.bpt = bpt; k.ifmt = a[2]; k.img = 0;
          k.sh = bpt ? new Uint8Array(w * h * bpt) : null;
          if (k.sh && a[8]) k.sh.set(bytesOf(a[8], a[9], w * h * bpt));
          mark(k);
        } else if (a.length === 6) { k.img++; k.sh = null; mark(k); }
      }
    } catch (e) { S.err = String(e); }
    return r;
  };
  const oTS = P.texStorage2D;
  P.texStorage2D = function (tg, lv, ifmt, w, h) {
    const r = oTS.call(this, tg, lv, ifmt, w, h);
    try { const k = cur(this, tg); if (k) { const f = SIZED[ifmt]; k.w = w; k.h = h; k.ifmt = ifmt; k.bpt = f ? f[0] * f[1] : 0; k.sh = k.bpt ? new Uint8Array(w * h * k.bpt) : null; } } catch (e) { S.err = String(e); }
    return r;
  };
  const oTSI = P.texSubImage2D;
  P.texSubImage2D = function (...a) {
    const r = oTSI.apply(this, a);
    try {
      const k = cur(this, a[0]);
      if (k && a[1] === 0) {
        if (a.length >= 9 && ArrayBuffer.isView(a[8]) && k.sh) {
          const x = a[2], y = a[3], w = a[4], h = a[5], bpt = (COMPS[a[6]] ?? 0) * (BYTES[a[7]] ?? 0);
          if (bpt === k.bpt) {
            const src = bytesOf(a[8], a[9], w * h * bpt);
            for (let row = 0; row < h; row++) k.sh.set(src.subarray(row * w * bpt, (row + 1) * w * bpt), ((y + row) * k.w + x) * bpt);
          } else k.sh = null;
          mark(k);
        } else { k.img++; mark(k); }
      }
    } catch (e) { S.err = String(e); }
    return r;
  };
  const oSS = P.shaderSource;
  P.shaderSource = function (s, src) { try { s.__src = src; } catch { } return oSS.call(this, s, src); };
  const oAS = P.attachShader;
  P.attachShader = function (p, s) { try { (p.__sh ??= []).push(s); } catch { } return oAS.call(this, p, s); };
  const oCP = P.createProgram;
  P.createProgram = function () { const p = oCP.call(this); if (p) { p.__id = S.nextProg++; S.progs.push({ gl: this, p: new WeakRef(p) }); } return p; };
  const fnv = (u8) => { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, "0"); };
  const fnvStr = (s) => fnv(new TextEncoder().encode(s));
  S.fnv = fnv;
  S.dump = () => {
    const tex = [];
    for (const w of S.texs) {
      const t = w.deref(); if (!t) continue; const k = t.__k;
      tex.push({ id: k.id, w: k.w, h: k.h, ifmt: k.ifmt, bpt: k.bpt, up: k.up, img: k.img, lastF: k.lastF, lastT: Math.round(k.lastT), lastSim: k.lastSim, hash: k.sh ? fnv(k.sh) : null });
    }
    const progs = [];
    for (const { gl, p: wp } of S.progs) {
      const p = wp.deref(); if (!p || !gl.isProgram(p) || !gl.getProgramParameter(p, gl.LINK_STATUS)) continue;
      const src = (p.__sh ?? []).map((s) => s.__src ?? "").join("\n//--\n");
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); const u = {};
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i); if (!info) continue;
        const base = info.name.replace(/\[0\]$/, "");
        for (let e = 0; e < info.size; e++) {
          const nm = info.size > 1 ? `${base}[${e}]` : info.name;
          const loc = gl.getUniformLocation(p, nm); if (!loc) continue;
          const v = gl.getUniform(p, loc);
          u[nm] = v && typeof v === "object" && "length" in v ? Array.from(v) : v;
        }
      }
      progs.push({ id: p.__id, src: fnvStr(src), srcLen: src.length, nU: n, u });
    }
    return { frame: S.frame, sim: S.sim, err: S.err ?? null, tex, progs };
  };
})();

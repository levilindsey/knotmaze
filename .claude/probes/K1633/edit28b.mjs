// K1633 28B: src edits for the bake caches (exact replacements; CRLF preserved).
//   node .claude/probes/K1633/edit28b.mjs <step>
import { readFileSync, writeFileSync } from "node:fs";
const load = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const save = (p, s) => writeFileSync(p, s.replace(/\n/g, "\r\n"));
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error("not found: " + a.slice(0, 80)); if (s.split(a).length > 2) throw new Error("not unique: " + a.slice(0, 80)); return s.replace(a, b); };
const step = process.argv[2];

if (step === "rows-hit") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `        const E = AR[4 * a + 1], eS = AR[4 * a + 2], eDir = AR[4 * a + 3];
        if (E < 0 || E === O || E === U) continue;`,
`        const E = AR[4 * a + 1], eS = AR[4 * a + 2], eDir = AR[4 * a + 3];
        if (E < 0 || E === O || E === U) continue;
        // K1633 28B: the cache's arm at this pushed ordinal, when every input it read is bit-identical
        if (cache && dirty && !dirty[E] && !dirty[O] && !dirty[U]) {
          const cand = cache.arms[ord];
          if (cand && cand.E === E && cand.O === O && cand.U === U && cand.xi === xi && cand.ji === ji && cand.a === a
            && bitsEq64(cand.x, X, 4 * xi) && bitsEq64(cand.ja, AR, 4 * J0[ji])) {
            for (const v of cand.out) R.push(v);
            newArms[ord] = cand; ord++; cache.hits++;
            continue;
          }
        }
        if (cache) cache.misses++;`);
  s = rep(s, `        const h0 = R.length;
        R.push(E, O, U, sJ, sg, leftOfU ? 1 : 0, Math.abs(ds) + 0.5, right ? 1 : 0, sinX, xi, 0, mc);
        for (const r of rows) {
          if (r.t > tEnd + 0.3 || r.nk < 0) continue;
          R.push(r.k, clamp(tEnd - r.t, -0.3, 1), gapIdx(O, r.nk)); R[h0 + 10]++;
        }`,
`        const h0 = R.length;
        R.push(E, O, U, sJ, sg, leftOfU ? 1 : 0, Math.abs(ds) + 0.5, right ? 1 : 0, sinX, xi, 0, mc);
        for (const r of rows) {
          if (r.t > tEnd + 0.3 || r.nk < 0) continue;
          R.push(r.k, clamp(tEnd - r.t, -0.3, 1), gapIdx(O, r.nk)); R[h0 + 10]++;
        }
        if (cache) {
          newArms[ord] = { E, O, U, xi, ji, a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), out: Float64Array.from(R.slice(h0)) };
          ord++;
        }`);
  s = rep(s, `  return Float64Array.from(R);
}

/** K1604 s12: main's half of the bake`,
`  if (cache) {
    cache.nC = T.nC; cache.nV = T.vx.length; cache.pinN = T.pinS.length;
    cache.h = T.h; cache.aa = T.aa; cache.W = T.W; cache.zt = T.zt; cache.margin = margin; cache.fade = fade;
    cache.chains = [];
    for (let c = 0; c < T.nC; c++) {
      const v0c = T.cV0[c], pin0c = T.cPin0[c];
      cache.chains.push({ v0: v0c, nv: T.cNV[c], closed: T.cClosed[c], len: T.cLen[c], s0: T.cS0[c], pin0: pin0c, pinN: T.cPinN[c],
        vx: T.vx.subarray(v0c, v0c + T.cNV[c]).slice(), vy: T.vy.subarray(v0c, v0c + T.cNV[c]).slice(), vs: T.vs.subarray(v0c, v0c + T.cNV[c]).slice(),
        pinS: T.pinS.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinZ: T.pinZ.subarray(pin0c, pin0c + T.cPinN[c]).slice(),
        pinWL: T.pinWL.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinWR: T.pinWR.subarray(pin0c, pin0c + T.cPinN[c]).slice() });
    }
    cache.arms = newArms;
  }
  return Float64Array.from(R);
}

/** K1604 s12: main's half of the bake`);
  save(p, s);
  console.log("rows-hit applied");
} else if (step === "finish") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `export function gfInheritFinish(T: GfTables, S: GfInheritSource, R: Float64Array): GfInheritBake {`,
`export function gfInheritFinish(T: GfTables, S: GfInheritSource, R: Float64Array, cache?: GfInheritGwCache): GfInheritBake {`);
  // per-chain dirty flags for the finish memo (U's gap texels + U's arcs), computed once per call
  s = rep(s, `  const xs = new Set<number>();
  for (let i = 0; i < R.length;) {`,
`  // K1633 28B: chains whose finish inputs (gap texels over the chain's range, vertex arcs) changed in any bit
  let dirtyV: Uint8Array | null = null, dirtyT: Uint8Array | null = null;
  const newFArms: (GfInheritGwCache["fArms"][number])[] = [];
  let ford = 0;
  if (cache) {
    dirtyV = new Uint8Array(T.nC); dirtyT = new Uint8Array(T.nC);
    const sameV = cache.fV !== null && cache.fV.length === S.V.length && cache.fGBase !== null && cache.fGCount !== null;
    const sameT = cache.fChain !== null && cache.fNC === T.nC;
    const pv = cache.fV ? new Uint32Array(cache.fV.buffer, cache.fV.byteOffset, cache.fV.length) : null;
    const cv = new Uint32Array(S.V.buffer, S.V.byteOffset, S.V.length);
    for (let c = 0; c < T.nC; c++) {
      let dv = 1;
      if (sameV && cache.fGBase![c] === S.gBase[c] && cache.fGCount![c] === S.gCount[c] && S.gBase[c] >= 0) {
        dv = 0;
        const b = 4 * S.gBase[c], n = 4 * (S.gCount[c] + (S.gClosed[c] ? 1 : 0));
        for (let i = 0; i < n; i++) if (pv![b + i] !== cv[b + i]) { dv = 1; break; }
      }
      dirtyV[c] = dv;
      const p = sameT ? cache.fChain![c] : null;
      dirtyT[c] = p && p.v0 === T.cV0[c] && p.nv === T.cNV[c] && p.closed === T.cClosed[c] && bitsEq64(p.vs, T.vs, p.v0) ? 0 : 1;
    }
  }
  const xs = new Set<number>();
  for (let i = 0; i < R.length;) {`);
  save(p, s);
  console.log("finish part 1 applied");
} else if (step === "finish2") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  const xs = new Set<number>();
  for (let i = 0; i < R.length;) {
    const E = R[i], O = R[i + 1], U = R[i + 2], sJ = R[i + 3], sg = R[i + 4], leftOfU = R[i + 5] > 0, maxT = R[i + 6];
    const right = R[i + 7] > 0, sinX = R[i + 8], xi = R[i + 9], n = R[i + 10], mc = R[i + 11] > 0.5 ? 1 : 0;
    i += 12;
    const uc = uCode(U, sJ, sg, O, leftOfU, maxT);
    const pk = uc ?? 1023; const sc = decSc(pk === 0 ? 1023 : pk);
    const scan = Math.ceil(Math.max(0.6, 3 * fh) / (S.arcPer(O) ?? 0.077));
    let M = byChain.get(E); if (!M) { M = new Map(); byChain.set(E, M); }
    for (let r = 0; r < n; r++, i += 3) {
      const k = R[i], wm = R[i + 1], nk = R[i + 2];
      let L0 = M.get(k); if (!L0) { L0 = []; M.set(k, L0); }
      out.entries++;
      // the mirror's inhAt takes the first entry per (over, side): keep only that one
      if (!L0.some((q) => q.o === O && q.right === right)) L0.push({ o: O, right, wm, nk, scan, sc, sx: sinX, x: xi, mc });
    }
    out.arms++; xs.add(xi);
  }`,
`  const xs = new Set<number>();
  for (let i = 0; i < R.length;) {
    const i0 = i;
    const E = R[i], O = R[i + 1], U = R[i + 2], sJ = R[i + 3], sg = R[i + 4], leftOfU = R[i + 5] > 0, maxT = R[i + 6];
    const right = R[i + 7] > 0, sinX = R[i + 8], xi = R[i + 9], n = R[i + 10], mc = R[i + 11] > 0.5 ? 1 : 0;
    i += 12;
    const scan = Math.ceil(Math.max(0.6, 3 * fh) / (S.arcPer(O) ?? 0.077));
    let M = byChain.get(E); if (!M) { M = new Map(); byChain.set(E, M); }
    // K1633 28B: replay the memo's pushes for this arm when its finish inputs are bit-identical (see GfInheritGwCache)
    let memo: GfInheritGwCache["fArms"][number];
    if (cache && dirtyV && dirtyT && !dirtyV[U] && !dirtyT[U]) {
      const cand = cache.fArms[ford];
      if (cand && cand.scan === scan && cand.n === n && bitsEq64(cand.rows, R, i0)) memo = cand;
    }
    if (memo) {
      out.entries += memo.n;
      for (const pu of memo.pushes) {
        let L0 = M.get(pu.k); if (!L0) { L0 = []; M.set(pu.k, L0); }
        if (!L0.some((q) => q.o === pu.e.o && q.right === pu.e.right)) L0.push(pu.e);
      }
      newFArms[ford] = memo; ford++; cache.hits++;
      i += 3 * n;
    } else {
      const uc = uCode(U, sJ, sg, O, leftOfU, maxT);
      const pk = uc ?? 1023; const sc = decSc(pk === 0 ? 1023 : pk);
      const pushes: { k: number; e: GfInheritEntry }[] = [];
      for (let r = 0; r < n; r++, i += 3) {
        const k = R[i], wm = R[i + 1], nk = R[i + 2];
        let L0 = M.get(k); if (!L0) { L0 = []; M.set(k, L0); }
        out.entries++;
        // the mirror's inhAt takes the first entry per (over, side): keep only that one
        if (!L0.some((q) => q.o === O && q.right === right)) { const e: GfInheritEntry = { o: O, right, wm, nk, scan, sc, sx: sinX, x: xi, mc }; L0.push(e); pushes.push({ k, e }); }
      }
      if (cache) { newFArms[ford] = { rows: R.slice(i0, i0 + 12 + 3 * n), scan, n, pushes }; cache.misses++; }
      ford++;
    }
    out.arms++; xs.add(xi);
  }
  if (cache) {
    cache.fArms = newFArms;
    cache.fV = S.V.slice(); cache.fGBase = S.gBase.slice(); cache.fGCount = S.gCount.slice();
    cache.fNC = T.nC; cache.fChain = [];
    for (let c = 0; c < T.nC; c++) cache.fChain.push({ v0: T.cV0[c], nv: T.cNV[c], closed: T.cClosed[c], vs: T.vs.subarray(T.cV0[c], T.cV0[c] + T.cNV[c]).slice() });
  }`);
  save(p, s);
  console.log("finish2 applied");
} else if (step === "ucode") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  const uCode = (U: number, sJ: number, dir: number, O: number, leftSide: boolean, maxT: number): number | null => {
    const cnt = S.gCount[U]; if (S.gBase[U] < 0 || cnt < 1) return null; const n = nVt(U);
    const ks: [number, number][] = []; for (let k = 0; k < n; k++) { const t = (vArc(U, k) - sJ) * dir; if (t >= -0.05 && t <= maxT) ks.push([t, k]); }
    ks.sort((a, b) => a[0] - b[0]);
    for (const [, k] of ks) {
      const gi = clamp(gapIdx(U, k), 0, isClosed(U) ? cnt : cnt - 1); const i = 4 * (S.gBase[U] + gi);
      if (V[i + 1] < 0 || Math.trunc(V[i + 1] + 1e-6) !== O) continue;
      let rc = Math.trunc(fract(V[i + 1]) * 4096 + 0.5); if (rc >= 1024) rc -= 1024; const lc = Math.trunc(fract(V[i + 3]) * 1024 + 0.5);
      return leftSide ? lc : rc;
    }
    return null;
  };`,
`  const uCode = (U: number, sJ: number, dir: number, O: number, leftSide: boolean, maxT: number): number | null => {
    const cnt = S.gCount[U]; if (S.gBase[U] < 0 || cnt < 1) return null; const n = nVt(U);
    // K1633 28B: the first match in arc order, found in one pass (was: collect, sort, scan - the same winner:
    // the smallest arc offset, ties to the smaller vertex, which a stable sort of the ascending scan gave)
    let best = Infinity, code: number | null = null;
    for (let k = 0; k < n; k++) {
      const t = (vArc(U, k) - sJ) * dir; if (!(t >= -0.05 && t <= maxT) || t >= best) continue;
      const gi = clamp(gapIdx(U, k), 0, isClosed(U) ? cnt : cnt - 1); const i = 4 * (S.gBase[U] + gi);
      if (V[i + 1] < 0 || Math.trunc(V[i + 1] + 1e-6) !== O) continue;
      let rc = Math.trunc(fract(V[i + 1]) * 4096 + 0.5); if (rc >= 1024) rc -= 1024; const lc = Math.trunc(fract(V[i + 3]) * 1024 + 0.5);
      best = t; code = leftSide ? lc : rc;
    }
    return code;
  };`);
  save(p, s);
  console.log("ucode applied");
} else if (step === "pack") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `export function gfInheritPack(T: GfTables, S: GfInheritSource, B: GfInheritBake, out?: Float32Array): { V: Float32Array; gi: number; texels: number } {`,
`let packTpl: Float32Array | null = null;
export function gfInheritPack(T: GfTables, S: GfInheritSource, B: GfInheritBake, out?: Float32Array, cache?: GfInheritGwCache): { V: Float32Array; gi: number; texels: number } {`);
  s = rep(s, `  V.set(S.V);
  for (let i = S.V.length; i < L; i += 4) { V[i] = -1; V[i + 1] = 0; V[i + 2] = 0; V[i + 3] = 0; }`,
`  V.set(S.V);
  // K1633 28B: the appended region's default texel (-1, 0, 0, 0) copied from a template (was: a per-float loop)
  if (!packTpl || packTpl.length < L - S.V.length) { const n = Math.max(4096, L - S.V.length); packTpl = new Float32Array(n); for (let i = 0; i < n; i += 4) packTpl[i] = -1; }
  for (let off = S.V.length; off < L;) { const n = Math.min(packTpl.length, L - off); V.set(packTpl.subarray(0, n), off); off += n; }`);
  s = rep(s, `  for (const [E, R] of ranges) {
    const M = B.byChain.get(E)!;
    const cnt = S.gCount[E]; const last = isClosed(E) ? cnt : cnt - 1;
    const ext = !isClosed(E) && Math.fround(T.vs[T.cV0[E]]) < 0 ? 1 : 0;
    for (const [k, L0] of M) {`,
`  const newPArms: GfInheritGwCache["pArms"] | null = cache ? new Map() : null;
  for (const [E, R] of ranges) {
    const M = B.byChain.get(E)!;
    const cnt = S.gCount[E]; const last = isClosed(E) ? cnt : cnt - 1;
    const ext = !isClosed(E) && Math.fround(T.vs[T.cV0[E]]) < 0 ? 1 : 0;
    // K1633 28B: copy the memo's tail for this chain when its pack inputs match field for field (see GfInheritGwCache)
    let snap: Float64Array | null = null;
    if (cache) {
      const flat: number[] = [];
      for (const [k, L0] of M) { flat.push(k, L0.length); for (const q of L0) flat.push(q.o, q.right ? 1 : 0, q.wm, q.nk, q.scan, q.sc[0], q.sc[1], q.sx, q.x, q.mc); }
      snap = Float64Array.from(flat);
      const memo = cache.pArms.get(E);
      if (memo && memo.gBase === S.gBase[E] && memo.gCount === cnt && memo.ext === ext && memo.lo === R[1] && memo.hi === R[2]
        && memo.snap.length === snap.length && bitsEq64(memo.snap, snap, 0)) {
        V.set(memo.tail, 4 * R[0]);
        for (const [k] of M) { const g = clamp(k - ext, 0, last); const w = 4 * (S.gBase[E] + g) + 3; if (V[w] < INH_FLAG / 2) V[w] += INH_FLAG; }
        newPArms!.set(E, memo); cache.hits++;
        continue;
      }
      cache.misses++;
    }
    for (const [k, L0] of M) {`);
  s = rep(s, `      const g = clamp(k - ext, 0, last);
      const w = 4 * (S.gBase[E] + g) + 3; if (V[w] < INH_FLAG / 2) V[w] += INH_FLAG;
    }
  }
  return { V, gi: hb, texels: L / 4 };`,
`      const g = clamp(k - ext, 0, last);
      const w = 4 * (S.gBase[E] + g) + 3; if (V[w] < INH_FLAG / 2) V[w] += INH_FLAG;
    }
    if (cache && snap) newPArms!.set(E, { gBase: S.gBase[E], gCount: cnt, ext, lo: R[1], hi: R[2], snap, tail: V.slice(4 * R[0], 4 * (R[0] + 8 * (R[2] - R[1] + 1))) });
  }
  if (cache) cache.pArms = newPArms!;
  return { V, gi: hb, texels: L / 4 };`);
  save(p, s);
  console.log("pack applied");
} else if (step === "gw") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `export function gfInheritGw(T: GfTables, r: GfInheritGapSource, V: Float32Array, nPos: number, o: { fillHalf: number; margin: number; fade: number }):`,
`export function gfInheritGw(T: GfTables, r: GfInheritGapSource, V: Float32Array, nPos: number, o: { fillHalf: number; margin: number; fade: number }, cache?: GfInheritGwCache, rowCache?: GfInheritRowCache):`);
  s = rep(s, `  const rows = T.inhR && T.inhG && T.inhG[0] === o.margin && T.inhG[1] === o.fade ? T.inhR : gfInheritRows(T, o.margin, o.fade);
  const bake = gfInheritFinish(T, S, rows);`,
`  const rows = T.inhR && T.inhG && T.inhG[0] === o.margin && T.inhG[1] === o.fade ? T.inhR : gfInheritRows(T, o.margin, o.fade, rowCache);
  const bake = gfInheritFinish(T, S, rows, cache);`);
  s = rep(s, `  const P = gfInheritPack(T, S, bake, V);`,
`  const P = gfInheritPack(T, S, bake, V, cache);`);
  save(p, s);
  console.log("gw applied");
} else if (step === "thread") {
  const repAll = (s, a, b) => { if (!s.includes(a)) throw new Error("not found: " + a.slice(0, 80)); return s.split(a).join(b); };
  let w = load("src/render/gpu_field/gf_worker.ts");
  w = repAll(w, "gfBuild(input, aa, kr, home, inh)", "gfBuild(input, aa, kr, home, inh, inhRowCache)");
  w = repAll(w, "gfKeysFor(T0, home, inh)", "gfKeysFor(T0, home, inh, inhRowCache)");
  save("src/render/gpu_field/gf_worker.ts", w);
  let a = load("src/render/gpu_field/gf_app.ts");
  a = rep(a, `import { gfInheritGw } from "./gf_inherit";`, `import { gfInheritGw, gfInheritGwCache, gfInheritRowCache } from "./gf_inherit";`);
  a = rep(a, `    const I = T ? gfInheritGw(T, src, P, gwTab.nPos, { fillHalf: xr.style.threadWidth / 2, margin: lookGap(r), fade: lookFade(r) }) : null;`,
    `    const I = T ? gfInheritGw(T, src, P, gwTab.nPos, { fillHalf: xr.style.threadWidth / 2, margin: lookGap(r), fade: lookFade(r) }, inhGwCache, inhRowCache) : null;`);
  a = rep(a, `    const r = gfBuild(input, aa, gfKRetry(), gfHome(), inhArg().inh);`,
    `    const r = gfBuild(input, aa, gfKRetry(), gfHome(), inhArg().inh, inhRowCache);`);
  a = rep(a, `  let T: GfTables | null = null;`,
    `  let T: GfTables | null = null;
  // K1633 28B: the inherited bake's last-build memos (gf_inherit.ts): the rows' (in-thread builds) and main's finish/pack
  const inhRowCache = gfInheritRowCache();
  const inhGwCache = gfInheritGwCache();`);
  save("src/render/gpu_field/gf_app.ts", a);
  console.log("thread applied");
} else if (step === "reuse") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `    cache.chains = [];
    for (let c = 0; c < T.nC; c++) {
      const v0c = T.cV0[c], pin0c = T.cPin0[c];
      cache.chains.push({ v0: v0c, nv: T.cNV[c], closed: T.cClosed[c], len: T.cLen[c], s0: T.cS0[c], pin0: pin0c, pinN: T.cPinN[c],
        vx: T.vx.subarray(v0c, v0c + T.cNV[c]).slice(), vy: T.vy.subarray(v0c, v0c + T.cNV[c]).slice(), vs: T.vs.subarray(v0c, v0c + T.cNV[c]).slice(),
        pinS: T.pinS.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinZ: T.pinZ.subarray(pin0c, pin0c + T.cPinN[c]).slice(),
        pinWL: T.pinWL.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinWR: T.pinWR.subarray(pin0c, pin0c + T.cPinN[c]).slice() });
    }`,
`    const prevChains = cache.chains;
    cache.chains = [];
    for (let c = 0; c < T.nC; c++) {
      // a clean chain's copies already hold these bits: keep them (no fresh slice copies per build)
      const prev = prevChains && !dirty![c] ? prevChains[c] : null;
      if (prev) { cache.chains.push(prev); continue; }
      const v0c = T.cV0[c], pin0c = T.cPin0[c];
      cache.chains.push({ v0: v0c, nv: T.cNV[c], closed: T.cClosed[c], len: T.cLen[c], s0: T.cS0[c], pin0: pin0c, pinN: T.cPinN[c],
        vx: T.vx.subarray(v0c, v0c + T.cNV[c]).slice(), vy: T.vy.subarray(v0c, v0c + T.cNV[c]).slice(), vs: T.vs.subarray(v0c, v0c + T.cNV[c]).slice(),
        pinS: T.pinS.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinZ: T.pinZ.subarray(pin0c, pin0c + T.cPinN[c]).slice(),
        pinWL: T.pinWL.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinWR: T.pinWR.subarray(pin0c, pin0c + T.cPinN[c]).slice() });
    }`);
  s = rep(s, `  if (cache) {
    cache.fArms = newFArms;
    cache.fV = S.V.slice(); cache.fGBase = S.gBase.slice(); cache.fGCount = S.gCount.slice();
    cache.fNC = T.nC; cache.fChain = [];
    for (let c = 0; c < T.nC; c++) cache.fChain.push({ v0: T.cV0[c], nv: T.cNV[c], closed: T.cClosed[c], vs: T.vs.subarray(T.cV0[c], T.cV0[c] + T.cNV[c]).slice() });
  }`,
`  if (cache) {
    cache.fArms = newFArms;
    // keep the copies a clean chain already matches (they are the compare source, bit for bit)
    if (!cache.fV || cache.fV.length !== S.V.length || dirtyV!.some((v) => v)) cache.fV = S.V.slice();
    cache.fGBase = S.gBase.slice(); cache.fGCount = S.gCount.slice();
    const prevFChain = cache.fNC === T.nC ? cache.fChain : null;
    cache.fNC = T.nC; cache.fChain = [];
    for (let c = 0; c < T.nC; c++) {
      const prev = prevFChain && !dirtyT![c] ? prevFChain[c] : null;
      cache.fChain.push(prev ?? { v0: T.cV0[c], nv: T.cNV[c], closed: T.cClosed[c], vs: T.vs.subarray(T.cV0[c], T.cV0[c] + T.cNV[c]).slice() });
    }
  }`);
  save(p, s);
  console.log("reuse applied");
} else if (step === "rows2") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  // byU kept across builds while the junction records are bit-identical
  s = rep(s, `  const byU = new Map<number, number[]>();
  for (let ji = 0; ji < nJ; ji++) {
    let anyEnd = false; const sU = new Map<number, number>();
    for (let a = J0[ji]; a < J0[ji + 1]; a++) {
      if (AR[4 * a] === 0) { const U = AR[4 * a + 1]; const cur = sU.get(U); if (cur === undefined || Number.isNaN(cur)) sU.set(U, AR[4 * a + 2]); }
      if (AR[4 * a] === 1) anyEnd = true;
    }
    if (!anyEnd) continue;
    for (const [U, sJ] of sU) { if (Number.isNaN(sJ)) continue; let L = byU.get(U); if (!L) { L = []; byU.set(U, L); } L.push(ji, sJ); }
  }`,
`  // K1633 28B: byU is a function of the junction records alone: kept while they are bit-identical
  let byU: Map<number, number[]>;
  if (cache && cache.byU && cache.byUJ0 && cache.byUA && cache.byUJ0.length === J0.length && cache.byUA.length === AR.length
    && cache.byUJ0.every((v, i) => v === J0[i]) && bitsEq64(cache.byUA, AR, 0)) {
    byU = cache.byU;
  } else {
    byU = new Map<number, number[]>();
    for (let ji = 0; ji < nJ; ji++) {
      let anyEnd = false; const sU = new Map<number, number>();
      for (let a = J0[ji]; a < J0[ji + 1]; a++) {
        if (AR[4 * a] === 0) { const U = AR[4 * a + 1]; const cur = sU.get(U); if (cur === undefined || Number.isNaN(cur)) sU.set(U, AR[4 * a + 2]); }
        if (AR[4 * a] === 1) anyEnd = true;
      }
      if (!anyEnd) continue;
      for (const [U, sJ] of sU) { if (Number.isNaN(sJ)) continue; let L = byU.get(U); if (!L) { L = []; byU.set(U, L); } L.push(ji, sJ); }
    }
    if (cache) { cache.byU = byU; cache.byUJ0 = J0.slice(); cache.byUA = AR.slice(); }
  }`);
  // splice the main loops: test each arm against the memo before computing the pair's tangents
  const startMark = "  const newArms: (GfInheritRowArm | undefined)[] = [];";
  const endMark = "  return Float64Array.from(R);";
  const i0 = s.indexOf(startMark), i1 = s.indexOf(endMark);
  if (i0 < 0 || i1 < 0) throw new Error("rows2 markers missing");
  const tail = `  const newArms: (GfInheritRowArm | undefined)[] = [];
  let ord = 0;
  const R: number[] = [];
  for (let xi = 0; xi < nX; xi++) {
    const O = X[4 * xi], oS = X[4 * xi + 1], U = X[4 * xi + 2], uS = X[4 * xi + 3];
    if (O < 0 || U < 0) continue;
    const JL = byU.get(U); if (!JL) continue;
    for (let jq = 0; jq < JL.length; jq += 2) {
      const ji = JL[jq], sJ = JL[jq + 1];
      let ds = uS - sJ; const perU = perOf(U); if (perU > 0) ds -= perU * Math.round(ds / perU);
      if (Math.abs(ds) > INH_RJ) continue;
      const sg = ds >= 0 ? 1 : -1;
      // K1633 28B: the junction's arms against the memo first; the pair's tangents below are paid only for a miss
      let cand: { a: number; E: number; eS: number; eDir: number; stored: GfInheritRowArm | null }[] | null = null;
      for (let a = J0[ji]; a < J0[ji + 1]; a++) {
        if (AR[4 * a] !== 1) continue;
        const E = AR[4 * a + 1], eS = AR[4 * a + 2], eDir = AR[4 * a + 3];
        if (E < 0 || E === O || E === U) continue;
        let stored: GfInheritRowArm | null = null;
        if (cache && dirty && !dirty[E] && !dirty[O] && !dirty[U]) {
          const c0 = cache.arms[ord + (cand ? cand.length : 0)];
          if (c0 && c0.E === E && c0.O === O && c0.U === U && c0.xi === xi && c0.ji === ji && c0.a === a
            && bitsEq64(c0.x, X, 4 * xi) && bitsEq64(c0.ja, AR, 4 * J0[ji])) stored = c0;
        }
        (cand ??= []).push({ a, E, eS, eDir, stored });
      }
      if (!cand) continue;
      let tJ: [number, number] = [1, 0], dU0 = 0, dU1 = 0, sinX = 0, LO = 0;
      if (cand.some((c) => !c.stored)) {
        const qJ = lookQs(U, sJ); tJ = lkTanS(U, qJ); dU0 = sg * tJ[0]; dU1 = sg * tJ[1];
        const tO = lkTanS(O, lookQs(O, oS)); const tUx = lkTanS(U, lookQs(U, uS)); sinX = Math.abs(tUx[0] * tO[1] - tUx[1] * tO[0]);
        LO = (2 * uH + uLkG + uLkF) / Math.max(sinX, 0.2) + 0.3;
      }
      for (const c of cand) {
        if (c.stored) {
          for (const v of c.stored.out) R.push(v);
          newArms[ord] = c.stored; ord++; if (cache) cache.hits++;
          continue;
        }
        if (cache) cache.misses++;
        const E = c.E, eS = c.eS, eDir = c.eDir;
        const qE = lookQs(E, eS); const tE = lkTanS(E, qE); const right = (tE[0] * dU1 - tE[1] * dU0) < 0;
        const dE0 = tE[0] * eDir, dE1 = tE[1] * eDir; const leftOfU = (tJ[0] * dE1 - tJ[1] * dE0) > 0;
        const n = nVt(E); const ks: [number, number][] = [];
        for (let k = 0; k < n; k++) { const t = (vArc(E, k) - eS) * eDir; if (t >= -0.6 && t <= INH_TW) ks.push([t, k]); }
        ks.sort((p, q) => p[0] - q[0]);
        let tLast = -1e9, started = false; const rows: { t: number; k: number; nk: number }[] = [];
        for (const [t, k] of ks) {
          const vb = v0(E) + k; const N = nearO(O, VX(vb), VY(vb), oS, LO); const inR = N.d <= REACH; rows.push({ t, k, nk: N.k });
          if (inR) { tLast = t; started = true; } else if (started && t > 0) break; else if (!started && t > 0.6) break;
        }
        if (!started) continue;
        const tEnd = Math.min(tLast + 0.5 * uLkF + 2 * uAA, INH_TB);
        // K1604 s16, THE TAPER FLAG: does master's hard gate cut E's border on this arm's side anywhere the window is
        // open (wm > 0)? At each kept row's vertex, three points across E's border, O's nearest point and the gate's
        // margin O's key depth - (E's - d zK) - zt, wherever the cut there passes INH_MC_CUT
        let mc = 0;
        for (const r of rows) {
          if (mc || r.t > tEnd + 0.3 || r.nk < 0) continue;
          const wm = clamp(tEnd - r.t, -0.3, 1); if (wm <= 0) continue;
          const tk = lkTanS(E, [r.k, 0]); const nx = right ? tk[1] : -tk[1], ny = right ? -tk[0] : tk[0];
          const vb = v0(E) + r.k; const zE = inhKeyDepth(T, E, vArc(E, r.k));
          for (const d of MC_D) {
            const N = nearO(O, VX(vb) + nx * d, VY(vb) + ny * d, oS, LO); if (N.k < 0) continue;
            if (cutAt(N.d, sinX, wm) > INH_MC_CUT && inhKeyDepth(T, O, N.arc) - (zE - d * zK) - T.zt > INH_MC_E) { mc = 1; break; }
          }
        }
        const outA: number[] = [E, O, U, sJ, sg, leftOfU ? 1 : 0, Math.abs(ds) + 0.5, right ? 1 : 0, sinX, xi, 0, mc];
        for (const r of rows) {
          if (r.t > tEnd + 0.3 || r.nk < 0) continue;
          outA.push(r.k, clamp(tEnd - r.t, -0.3, 1), gapIdx(O, r.nk)); outA[10]++;
        }
        for (const v of outA) R.push(v);
        if (cache) newArms[ord] = { E, O, U, xi, ji, a: c.a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), out: Float64Array.from(outA) };
        ord++;
      }
    }
  }
  if (cache) {
    cache.nC = T.nC; cache.nV = T.vx.length; cache.pinN = T.pinS.length;
    cache.h = T.h; cache.aa = T.aa; cache.W = T.W; cache.zt = T.zt; cache.margin = margin; cache.fade = fade;
    const prevChains = cache.chains;
    cache.chains = [];
    for (let c = 0; c < T.nC; c++) {
      // a clean chain's copies already hold these bits: keep them (no fresh slice copies per build)
      const prev = prevChains && !dirty![c] ? prevChains[c] : null;
      if (prev) { cache.chains.push(prev); continue; }
      const v0c = T.cV0[c], pin0c = T.cPin0[c];
      cache.chains.push({ v0: v0c, nv: T.cNV[c], closed: T.cClosed[c], len: T.cLen[c], s0: T.cS0[c], pin0: pin0c, pinN: T.cPinN[c],
        vx: T.vx.subarray(v0c, v0c + T.cNV[c]).slice(), vy: T.vy.subarray(v0c, v0c + T.cNV[c]).slice(), vs: T.vs.subarray(v0c, v0c + T.cNV[c]).slice(),
        pinS: T.pinS.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinZ: T.pinZ.subarray(pin0c, pin0c + T.cPinN[c]).slice(),
        pinWL: T.pinWL.subarray(pin0c, pin0c + T.cPinN[c]).slice(), pinWR: T.pinWR.subarray(pin0c, pin0c + T.cPinN[c]).slice() });
    }
    cache.arms = newArms;
  }
  `;
  s = s.slice(0, i0) + tail + s.slice(i1);
  save(p, s);
  console.log("rows2 applied");
} else if (step === "rows3") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  // the memo also keeps arms that inherit nothing (their nearO scan is the hit path's remaining cost):
  // the ordinal counts candidates, and a negative arm's record carries an empty row block
  s = rep(s, `  const newArms: (GfInheritRowArm | undefined)[] = [];
  let ord = 0;`,
`  const newArms: (GfInheritRowArm | undefined)[] = [];
  const NO_ROWS = new Float64Array(0);
  let ord = 0;`);
  s = rep(s, `      for (const c of cand) {
        if (c.stored) {
          for (const v of c.stored.out) R.push(v);
          newArms[ord] = c.stored; ord++; if (cache) cache.hits++;
          continue;
        }
        if (cache) cache.misses++;
        const E = c.E, eS = c.eS, eDir = c.eDir;`,
`      for (let ci2 = 0; ci2 < cand.length; ci2++) {
        const c = cand[ci2], idx = ord + ci2;
        if (c.stored) {
          for (const v of c.stored.out) R.push(v);
          newArms[idx] = c.stored; if (cache) cache.hits++;
          continue;
        }
        if (cache) cache.misses++;
        const E = c.E, eS = c.eS, eDir = c.eDir;`);
  s = rep(s, `        if (!started) continue;`,
`        if (!started) {
          if (cache) newArms[idx] = { E, O, U, xi, ji, a: c.a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), out: NO_ROWS };
          continue;
        }`);
  s = rep(s, `        for (const v of outA) R.push(v);
        if (cache) newArms[ord] = { E, O, U, xi, ji, a: c.a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), out: Float64Array.from(outA) };
        ord++;
      }`,
`        for (const v of outA) R.push(v);
        if (cache) newArms[idx] = { E, O, U, xi, ji, a: c.a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), out: Float64Array.from(outA) };
      }
      ord += cand.length;`);
  save(p, s);
  console.log("rows3 applied");
} else if (step === "hold") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  // Rows: count the dirty chains; a drag-like build (most chains moved) keeps the old memo instead of
  // re-copying every slice, re-arming at the current state every 31 such builds so a stopped drag hits again
  s = rep(s, `    dirty = new Uint8Array(T.nC);
    for (let c = 0; c < T.nC; c++) {`,
`    dirty = new Uint8Array(T.nC);
    let nDirty = 0;
    for (let c = 0; c < T.nC; c++) {`);
  s = rep(s, `        && bitsEq64(p.pinWL, T.pinWL, p.pin0) && bitsEq64(p.pinWR, T.pinWR, p.pin0) ? 0 : 1;
    }`,
`        && bitsEq64(p.pinWL, T.pinWL, p.pin0) && bitsEq64(p.pinWR, T.pinWR, p.pin0) ? 0 : 1;
      if (dirty[c]) nDirty++;
    }
    if (cache) cache.hold = cache.chains !== null && nDirty > 0.75 * T.nC && cache.stale < 31;`);
  s = rep(s, `  if (cache) {
    cache.nC = T.nC; cache.nV = T.vx.length; cache.pinN = T.pinS.length;`,
`  if (cache && !cache.hold) {
    cache.stale = 0;
    cache.nC = T.nC; cache.nV = T.vx.length; cache.pinN = T.pinS.length;`);
  s = rep(s, `    cache.arms = newArms;
  }`,
`    cache.arms = newArms;
  } else if (cache) cache.stale++;`);
  // Gw cache: the same hold, decided by the finish (the pack follows it: Finish always precedes Pack in Gw)
  s = rep(s, `      dirtyV[c] = dv;`,
`      dirtyV[c] = dv; if (dv) nDirtyV++;`);
  s = rep(s, `  let dirtyV: Uint8Array | null = null, dirtyT: Uint8Array | null = null;`,
`  let dirtyV: Uint8Array | null = null, dirtyT: Uint8Array | null = null;
  let nDirtyV = 0;`);
  s = rep(s, `  if (cache) {
    cache.fArms = newFArms;`,
`  if (cache) cache.hold = cache.fV !== null && nDirtyV > 0.75 * T.nC && cache.stale < 31;
  if (cache && !cache.hold) {
    cache.stale = 0;
    cache.fArms = newFArms;`);
  s = rep(s, `    for (let c = 0; c < T.nC; c++) {
      const prev = prevFChain && !dirtyT![c] ? prevFChain[c] : null;
      cache.fChain.push(prev ?? { v0: T.cV0[c], nv: T.cNV[c], closed: T.cClosed[c], vs: T.vs.subarray(T.cV0[c], T.cV0[c] + T.cNV[c]).slice() });
    }
  }`,
`    for (let c = 0; c < T.nC; c++) {
      const prev = prevFChain && !dirtyT![c] ? prevFChain[c] : null;
      cache.fChain.push(prev ?? { v0: T.cV0[c], nv: T.cNV[c], closed: T.cClosed[c], vs: T.vs.subarray(T.cV0[c], T.cV0[c] + T.cNV[c]).slice() });
    }
  } else if (cache && cache.hold) cache.stale++;`);
  // Pack: on hold, write every tail fresh and keep the memo (no snapshots, no tail copies)
  s = rep(s, `    // K1633 28B: copy the memo's tail for this chain when its pack inputs match field for field (see GfInheritGwCache)
    let snap: Float64Array | null = null;
    if (cache) {`,
`    // K1633 28B: copy the memo's tail for this chain when its pack inputs match field for field (see GfInheritGwCache)
    let snap: Float64Array | null = null;
    if (cache && !cache.hold) {`);
  s = rep(s, `    if (cache && snap) newPArms!.set(E, { gBase: S.gBase[E], gCount: cnt, ext, lo: R[1], hi: R[2], snap, tail: V.slice(4 * R[0], 4 * (R[0] + 8 * (R[2] - R[1] + 1))) });`,
`    if (cache && !cache.hold && snap) newPArms!.set(E, { gBase: S.gBase[E], gCount: cnt, ext, lo: R[1], hi: R[2], snap, tail: V.slice(4 * R[0], 4 * (R[0] + 8 * (R[2] - R[1] + 1))) });`);
  s = rep(s, `  if (cache) cache.pArms = newPArms!;`,
`  if (cache && !cache.hold) cache.pArms = newPArms!;`);
  save(p, s);
  console.log("hold applied");
} else if (step === "test") {
  const p = "test/render/gf_inherit.test.ts";
  let s = load(p);
  s = rep(s, `import { gfGapHeads, gfInheritBake, gfInheritFinish, gfInheritGw, gfInheritPack, gfInheritRows, inhKeyDepth, INH_FLAG, type GfInheritSource } from "../../src/render/gpu_field/gf_inherit";`,
`import { gfGapHeads, gfInheritBake, gfInheritFinish, gfInheritGw, gfInheritGwCache, gfInheritPack, gfInheritRowCache, gfInheritRows, inhKeyDepth, INH_FLAG, type GfInheritSource } from "../../src/render/gpu_field/gf_inherit";`);
  s = rep(s, `// K1604 s16 (Levi, 2026-11-28, on stage 14's version 1:`,
`describe("K1633 28B the bake caches: the same floats, hit or miss", () => {
  it("reuses an arm only on bit-identical inputs (rows, finish, pack)", () => {
    for (const n of ["j_cross.json", "j_hook_cross.json", "k42.json"]) {
      const T = buildTables(load(n), { aa: AA });
      const S = source(T);
      const o = { fillHalf: S.fillHalf, margin: S.margin, fade: S.fade };
      const kcv = Array.from({ length: T.nC }, (_, c) => ({ nCtrl: 1, closed: T.cClosed[c] > 0.5, arcPer: 0.6 }));
      const chainSamples = Array.from({ length: T.nC }, (_, c) => ({ count: S.gCount[c] }));
      const gwC = (oo: typeof o, gc?: ReturnType<typeof gfInheritGwCache>, rc?: ReturnType<typeof gfInheritRowCache>) =>
        gfInheritGw(T, { kcv, chainSamples }, S.V.slice(), S.V.length / 4, oo, gc, rc);
      const flat = (r: ReturnType<typeof gfInheritGw>) => Array.from(r.V.subarray(0, 4 * r.texels));
      const ref = gwC(o);
      const rc = gfInheritRowCache(), gc = gfInheritGwCache();
      // cold, then warm: the memo's floats are the bake's, value for value
      expect(flat(gwC(o, gc, rc)), n).toEqual(flat(ref));
      expect(flat(gwC(o, gc, rc)), n).toEqual(flat(ref));
      if (ref.bake.arms > 0) { expect(gc.hits, n).toBeGreaterThan(0); expect(rc.hits, n).toBeGreaterThan(0); }
      // one moved vertex: every affected arm misses, and the cached bake still equals the uncached one
      T.vx[T.cV0[0]] += 0.01; T.vy[T.cV0[0]] -= 0.004;
      expect(Array.from(gfInheritRows(T, o.margin, o.fade, rc)), n).toEqual(Array.from(gfInheritRows(T, o.margin, o.fade)));
      expect(flat(gwC(o, gc, rc)), n).toEqual(flat(gwC(o)));
      // a moved look (fade) misses too, with the same table
      const o2 = { ...o, fade: o.fade * 1.25 };
      expect(flat(gwC(o2, gc, rc)), n).toEqual(flat(gwC(o2)));
    }
  });
});

// K1604 s16 (Levi, 2026-11-28, on stage 14's version 1:`);
  save(p, s);
  console.log("test applied");
} else if (step === "lazyv") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  // the gap-range compare becomes lazy (only for an arm whose arcs are clean), and the hold reads the arcs
  s = rep(s, `  // K1633 28B: chains whose finish inputs (gap texels over the chain's range, vertex arcs) changed in any bit
  let dirtyV: Uint8Array | null = null, dirtyT: Uint8Array | null = null;
  let nDirtyV = 0;
  const newFArms: (GfInheritGwCache["fArms"][number])[] = [];
  let ford = 0;
  if (cache) {
    dirtyV = new Uint8Array(T.nC); dirtyT = new Uint8Array(T.nC);
    const sameV = cache.fV !== null && cache.fV.length === S.V.length && cache.fGBase !== null && cache.fGCount !== null;
    const sameT = cache.fChain !== null && cache.fNC === T.nC;
    const pv = cache.fV ? new Uint32Array(cache.fV.buffer, cache.fV.byteOffset, cache.fV.length) : null;
    const cv = new Uint32Array(S.V.buffer, S.V.byteOffset, S.V.length);
    for (let c = 0; c < T.nC; c++) {
      let dv = 1;
      if (sameV && cache.fGBase![c] === S.gBase[c] && cache.fGCount![c] === S.gCount[c] && S.gBase[c] >= 0) {
        dv = 0;
        const b = 4 * S.gBase[c], n = 4 * (S.gCount[c] + (S.gClosed[c] ? 1 : 0));
        for (let i = 0; i < n; i++) if (pv![b + i] !== cv[b + i]) { dv = 1; break; }
      }
      dirtyV[c] = dv; if (dv) nDirtyV++;
      const p = sameT ? cache.fChain![c] : null;
      dirtyT[c] = p && p.v0 === T.cV0[c] && p.nv === T.cNV[c] && p.closed === T.cClosed[c] && bitsEq64(p.vs, T.vs, p.v0) ? 0 : 1;
    }
  }`,
`  // K1633 28B: chains whose vertex arcs changed in any bit (eager: one early-out pass), and, lazily, chains
  // whose gap texels over their range changed (asked only for an arm whose arcs are clean)
  let dirtyT: Uint8Array | null = null;
  const dirtyV = new Int8Array(T.nC).fill(-1);
  let nDirtyT = 0;
  const newFArms: (GfInheritGwCache["fArms"][number])[] = [];
  let ford = 0;
  let vDirty: (c: number) => number = () => 1;
  if (cache) {
    dirtyT = new Uint8Array(T.nC);
    const sameT = cache.fChain !== null && cache.fNC === T.nC;
    for (let c = 0; c < T.nC; c++) {
      const p = sameT ? cache.fChain![c] : null;
      dirtyT[c] = p && p.v0 === T.cV0[c] && p.nv === T.cNV[c] && p.closed === T.cClosed[c] && bitsEq64(p.vs, T.vs, p.v0) ? 0 : 1;
      if (dirtyT[c]) nDirtyT++;
    }
    const pv = cache.fV ? new Uint32Array(cache.fV.buffer, cache.fV.byteOffset, cache.fV.length) : null;
    const cv = new Uint32Array(S.V.buffer, S.V.byteOffset, S.V.length);
    vDirty = (c: number): number => {
      let dv = dirtyV[c];
      if (dv >= 0) return dv;
      dv = 1;
      if (pv && cache.fV!.length === S.V.length && cache.fGBase && cache.fGCount && cache.fGBase[c] === S.gBase[c] && cache.fGCount[c] === S.gCount[c] && S.gBase[c] >= 0) {
        dv = 0;
        const b = 4 * S.gBase[c], n = 4 * (S.gCount[c] + (S.gClosed[c] ? 1 : 0));
        for (let i = 0; i < n; i++) if (pv[b + i] !== cv[b + i]) { dv = 1; break; }
      }
      dirtyV[c] = dv;
      return dv;
    };
  }`);
  s = rep(s, `    let memo: GfInheritGwCache["fArms"][number];
    if (cache && dirtyV && dirtyT && !dirtyV[U] && !dirtyT[U]) {`,
`    let memo: GfInheritGwCache["fArms"][number];
    if (cache && dirtyT && !dirtyT[U] && !vDirty(U)) {`);
  s = rep(s, `  if (cache) cache.hold = cache.fV !== null && nDirtyV > 0.75 * T.nC && cache.stale < 31;`,
`  if (cache) cache.hold = cache.fV !== null && nDirtyT > 0.75 * T.nC && cache.stale < 31;`);
  s = rep(s, `    // keep the copies a clean chain already matches (they are the compare source, bit for bit)
    if (!cache.fV || cache.fV.length !== S.V.length || dirtyV!.some((v) => v)) cache.fV = S.V.slice();`,
`    cache.fV = S.V.slice();`);
  save(p, s);
  console.log("lazyv applied");
} else if (step === "rowsfast") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  const VX = (v: number): number => f32(T.vx[v]), VY = (v: number): number => f32(T.vy[v]), VS = (v: number): number => f32(T.vs[v]);`,
`  // K1633 28B: every read below rounds through f32 (Math.fround per read, millions per bake); one rounded
  // copy of each vertex array per call, read directly after - the same values, value for value
  const FVX = Float32Array.from(T.vx), FVY = Float32Array.from(T.vy), FVS = Float32Array.from(T.vs);
  const VX = (v: number): number => FVX[v], VY = (v: number): number => FVY[v], VS = (v: number): number => FVS[v];`);
  s = rep(s, `  const mid = (o: number, k: number): number => 0.5 * (vArc(o, k) + vArc(o, k + 1));`,
`  const midCache = new Map<number, Float64Array>();
  const mid = (o: number, k: number): number => {
    let m = midCache.get(o);
    if (!m) { const n = nVt(o); m = new Float64Array(Math.max(0, n - 1)); for (let i = 0; i < n - 1; i++) m[i] = 0.5 * (vArc(o, i) + vArc(o, i + 1)); midCache.set(o, m); }
    return m[k];
  };`);
  // the arm's vertex window by binary search over E's arcs (widened, then the original test and sort decide)
  s = rep(s, `        const n = nVt(E); const ks: [number, number][] = [];
        for (let k = 0; k < n; k++) { const t = (vArc(E, k) - eS) * eDir; if (t >= -0.6 && t <= INH_TW) ks.push([t, k]); }
        ks.sort((p, q) => p[0] - q[0]);`,
`        const n = nVt(E); const ks: [number, number][] = [];
        // K1633 28B: only the vertices near the window can pass the arc test: two binary searches bound them
        // (widened by two, so the test below, on the same floats, keeps exactly the old set and order)
        {
          const loS = eS - (eDir > 0 ? 0.6 : INH_TW), hiS = eS + (eDir > 0 ? INH_TW : 0.6);
          let a = 0, b = n;
          while (a < b) { const m = (a + b) >> 1; if (vArc(E, m) < loS) a = m + 1; else b = m; }
          const k0 = Math.max(0, a - 2);
          a = k0; b = n;
          while (a < b) { const m = (a + b) >> 1; if (vArc(E, m) <= hiS) a = m + 1; else b = m; }
          const k1 = Math.min(n, a + 2);
          for (let k = k0; k < k1; k++) { const t = (vArc(E, k) - eS) * eDir; if (t >= -0.6 && t <= INH_TW) ks.push([t, k]); }
        }
        ks.sort((p, q) => p[0] - q[0]);`);
  save(p, s);
  console.log("rowsfast applied");
} else if (step === "counts") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  out.crossings = xs.size;
  for (const [E, M] of byChain) for (const [k, L0] of M) {
    out.vertices++;
    const os = new Set(L0.filter((q) => q.wm > -2 * uAA).map((q) => q.o)); if (os.size > 1) out.gt1++; if (os.size > 2) out.gt2++;
    for (const right of [true, false]) {
      const side = L0.filter((q) => q.right === right);
      if (side.length <= 2) continue;
      const keep = new Set([...side].sort((p, q) => q.wm - p.wm).slice(0, 2));
      for (const q of side) if (!keep.has(q)) { out.droppedAll++; if (q.wm > -2 * uAA) { out.dropped++; out.dropAt ??= [E, k]; } }
    }
  }`,
`  out.crossings = xs.size;
  // K1633 28B: the same counts in one pass per vertex (was: three filters, two Sets and a sort per vertex)
  const sideScratch: GfInheritEntry[] = [];
  const osScratch: number[] = [];
  for (const [E, M] of byChain) for (const [k, L0] of M) {
    out.vertices++;
    osScratch.length = 0;
    for (const q of L0) if (q.wm > -2 * uAA && !osScratch.includes(q.o)) osScratch.push(q.o);
    if (osScratch.length > 1) out.gt1++; if (osScratch.length > 2) out.gt2++;
    for (const right of [true, false]) {
      sideScratch.length = 0;
      for (const q of L0) if (q.right === right) sideScratch.push(q);
      if (sideScratch.length <= 2) continue;
      sideScratch.sort((p, q) => q.wm - p.wm);
      // past the two highest windows on this side (the old keep set's complement, in sorted order)
      for (let i = 2; i < sideScratch.length; i++) { const q = sideScratch[i]; out.droppedAll++; if (q.wm > -2 * uAA) { out.dropped++; out.dropAt ??= [E, k]; } }
    }
  }`);
  save(p, s);
  console.log("counts applied");
} else if (step === "seg") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  const nearO = (o: number, px: number, py: number, s0: number, lo: number): { d: number; k: number; arc: number } => {
    const n = nVt(o), per = perOf(o); let bd = 1e30, bk = -1, ba = 0;
    const seg = (k: number): void => {
      const a0 = vArc(o, k), a1 = vArc(o, k + 1);
      let da = 0.5 * (a0 + a1) - s0; if (per > 0) da -= per * Math.round(da / per); if (Math.abs(da) > lo + Math.abs(a1 - a0)) return;
      const Ax = VX(v0(o) + k), Ay = VY(v0(o) + k); const dx = VX(v0(o) + k + 1) - Ax, dy = VY(v0(o) + k + 1) - Ay, l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? clamp(((px - Ax) * dx + (py - Ay) * dy) / l2, 0, 1) : 0;
      const d = len(px - Ax - dx * t, py - Ay - dy * t); if (d < bd) { bd = d; bk = t < 0.5 ? k : k + 1; ba = a0 + (a1 - a0) * t; }
    };`,
`  // K1633 28B: per chain, its segments' bounding boxes (from the same rounded vertices seg reads), and the
  // candidate ranges of one (over, crossing arc, reach) triple, kept across the call's nearO queries
  const segBox = new Map<number, Float64Array>();
  const segBoxOf = (o: number): Float64Array => {
    let b = segBox.get(o);
    if (!b) {
      const vb = v0(o), n = nVt(o); b = new Float64Array(4 * Math.max(0, n - 1));
      for (let k = 0; k < n - 1; k++) {
        const x0 = FVX[vb + k], y0 = FVY[vb + k], x1 = FVX[vb + k + 1], y1 = FVY[vb + k + 1];
        b[4 * k] = Math.min(x0, x1); b[4 * k + 1] = Math.min(y0, y1); b[4 * k + 2] = Math.max(x0, x1); b[4 * k + 3] = Math.max(y0, y1);
      }
      segBox.set(o, b);
    }
    return b;
  };
  const rangeCache = new Map<string, [number, number][]>();
  const nearO = (o: number, px: number, py: number, s0: number, lo: number): { d: number; k: number; arc: number } => {
    const n = nVt(o), per = perOf(o), vb = v0(o), sb = segBoxOf(o); let bd = 1e30, bk = -1, ba = 0;
    const seg = (k: number): void => {
      const a0 = FVS[vb + k], a1 = FVS[vb + k + 1];
      let da = 0.5 * (a0 + a1) - s0; if (per > 0) da -= per * Math.round(da / per); if (Math.abs(da) > lo + Math.abs(a1 - a0)) return;
      // a segment whose box lies farther than the running best (by a wide margin over float slop) cannot win
      const bi = 4 * k;
      const bdx = px < sb[bi] ? sb[bi] - px : (px > sb[bi + 2] ? px - sb[bi + 2] : 0);
      if (bdx > bd) return;
      const bdy = py < sb[bi + 1] ? sb[bi + 1] - py : (py > sb[bi + 3] ? py - sb[bi + 3] : 0);
      if (bdx * bdx + bdy * bdy > bd * bd * (1 + 1e-9) + 1e-12) return;
      const Ax = FVX[vb + k], Ay = FVY[vb + k]; const dx = FVX[vb + k + 1] - Ax, dy = FVY[vb + k + 1] - Ay, l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? clamp(((px - Ax) * dx + (py - Ay) * dy) / l2, 0, 1) : 0;
      const d = len(px - Ax - dx * t, py - Ay - dy * t); if (d < bd) { bd = d; bk = t < 0.5 ? k : k + 1; ba = a0 + (a1 - a0) * t; }
    };`);
  s = rep(s, `    const R = lo + maxSeg(o) + 1e-6 * (1 + Math.abs(s0) + per);
    if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return { d: bd, k: bk, arc: ba }; }
    // the candidate k ranges [a, b), one per period shift m, merged in ascending k
    const ranges: [number, number][] = [];
    const m0 = per > 0 ? Math.floor((mid(o, 0) - s0 - R) / per) : 0, m1 = per > 0 ? Math.ceil((mid(o, n - 2) - s0 + R) / per) : 0;
    for (let m = m0; m <= m1; m++) {
      const c = s0 + m * per; const a = firstMid(o, c - R), b = firstMid(o, c + R + 1e-300);
      let e = b; while (e < n - 1 && mid(o, e) <= c + R) e++;
      if (e > a) ranges.push([a, e]);
    }
    ranges.sort((p, q) => p[0] - q[0]);`,
`    const R = lo + maxSeg(o) + 1e-6 * (1 + Math.abs(s0) + per);
    if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return { d: bd, k: bk, arc: ba }; }
    // the candidate k ranges [a, b), one per period shift m, merged in ascending k (kept per triple, above)
    const rKey = o + "|" + s0 + "|" + lo;
    let ranges = rangeCache.get(rKey);
    if (!ranges) {
      ranges = [];
      const m0 = per > 0 ? Math.floor((mid(o, 0) - s0 - R) / per) : 0, m1 = per > 0 ? Math.ceil((mid(o, n - 2) - s0 + R) / per) : 0;
      for (let m = m0; m <= m1; m++) {
        const c = s0 + m * per; const a = firstMid(o, c - R), b = firstMid(o, c + R + 1e-300);
        let e = b; while (e < n - 1 && mid(o, e) <= c + R) e++;
        if (e > a) ranges.push([a, e]);
      }
      ranges.sort((p, q) => p[0] - q[0]);
      rangeCache.set(rKey, ranges);
    }`);
  save(p, s);
  console.log("seg applied");
} else if (step === "packfast") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `    for (const [k, L0] of M) {
      const at = R[0] + 8 * (k - R[1]);
      for (const right of [true, false]) {
        let side = L0.filter((q) => q.right === right);
        if (side.length > 2) { const keep = new Set([...side].sort((p, q) => q.wm - p.wm).slice(0, 2)); side = side.filter((q) => keep.has(q)); }
        side.forEach((q, s) => {
          const i = 4 * (at + (right ? 0 : 4) + 2 * s);
          V[i] = q.o; V[i + 1] = q.wm; V[i + 2] = q.nk; V[i + 3] = q.scan;
          V[i + 4] = q.sc[0]; V[i + 5] = q.sc[1]; V[i + 6] = q.sx; V[i + 7] = q.mc;
        });
      }`,
`    for (const [k, L0] of M) {
      const at = R[0] + 8 * (k - R[1]);
      for (const right of [true, false]) {
        // K1633 28B: the side's two highest windows (the old filter + stable sort + keep set, without the
        // allocations): strictly-greater scans keep the earliest of equal windows, as the stable sort did
        let nSide = 0, top0: GfInheritEntry | null = null, top1: GfInheritEntry | null = null;
        for (const q of L0) {
          if (q.right !== right) continue;
          nSide++;
          if (!top0 || q.wm > top0.wm) { top1 = top0; top0 = q; } else if (!top1 || q.wm > top1.wm) top1 = q;
        }
        let s = 0;
        for (const q of L0) {
          if (q.right !== right) continue;
          if (nSide > 2 && q !== top0 && q !== top1) continue;
          const i = 4 * (at + (right ? 0 : 4) + 2 * s); s++;
          V[i] = q.o; V[i + 1] = q.wm; V[i + 2] = q.nk; V[i + 3] = q.scan;
          V[i + 4] = q.sc[0]; V[i + 5] = q.sc[1]; V[i + 6] = q.sx; V[i + 7] = q.mc;
        }
      }`);
  save(p, s);
  console.log("packfast applied");
} else if (step === "micro2") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  // perOf memo (the same period, read off the same arcs) and one reused nearO result (each caller reads
  // its fields before the next query: the rows scan and the taper flag both consume it on the spot)
  s = rep(s, `  const perOf = (c: number): number => { const n = nVt(c); return isClosed(c) ? vArc(c, n - 1) - vArc(c, 0) : 0; };`,
`  const perCache = new Map<number, number>();
  const perOf = (c: number): number => {
    let p = perCache.get(c);
    if (p === undefined) { const n = nVt(c); p = isClosed(c) ? vArc(c, n - 1) - vArc(c, 0) : 0; perCache.set(c, p); }
    return p;
  };`);
  s = rep(s, `  const nearO = (o: number, px: number, py: number, s0: number, lo: number): { d: number; k: number; arc: number } => {`,
`  const nearOut = { d: 0, k: -1, arc: 0 };
  const nearO = (o: number, px: number, py: number, s0: number, lo: number): { d: number; k: number; arc: number } => {`);
  s = rep(s, `    if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return { d: bd, k: bk, arc: ba }; }`,
`    if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); nearOut.d = bd; nearOut.k = bk; nearOut.arc = ba; return nearOut; }`);
  s = rep(s, `    for (const [a, b] of ranges) { for (let k = Math.max(a, next); k < b; k++) seg(k); next = Math.max(next, b); }
    return { d: bd, k: bk, arc: ba };`,
`    for (const [a, b] of ranges) { for (let k = Math.max(a, next); k < b; k++) seg(k); next = Math.max(next, b); }
    nearOut.d = bd; nearOut.k = bk; nearOut.arc = ba; return nearOut;`);
  save(p, s);
  console.log("micro2 applied");
} else if (step === "warmbd") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  const perOf = (c: number): number => (isClosed(c) ? vArc(c, nVt(c) - 1) - vArc(c, 0) : 0);`,
`  const perCache = new Map<number, number>();
  const perOf = (c: number): number => {
    let p = perCache.get(c);
    if (p === undefined) { p = isClosed(c) ? vArc(c, nVt(c) - 1) - vArc(c, 0) : 0; perCache.set(c, p); }
    return p;
  };`);
  // the scan takes a starting bound: a chained query's true distance never exceeds the previous query's
  // distance plus the step between the points (the previous winner is a candidate here), so the box test
  // prunes against it from the first segment; if nothing beats it (a stationary point, an exact tie), the
  // scan runs again unbounded and returns what the unbounded scan always returned
  s = rep(s, `  const rangeCache = new Map<string, [number, number][]>();
  const nearO = (o: number, px: number, py: number, s0: number, lo: number): { d: number; k: number; arc: number } => {
    const n = nVt(o), per = perOf(o), vb = v0(o), sb = segBoxOf(o); let bd = 1e30, bk = -1, ba = 0;`,
`  const rangeCache = new Map<string, [number, number][]>();
  const nearOut = { d: 0, k: -1, arc: 0 };
  const nearO = (o: number, px: number, py: number, s0: number, lo: number, bd0 = 1e30): { d: number; k: number; arc: number } => {
    const n = nVt(o), per = perOf(o), vb = v0(o), sb = segBoxOf(o); let bd = bd0, bk = -1, ba = 0;`);
  s = rep(s, `    const R = lo + maxSeg(o) + 1e-6 * (1 + Math.abs(s0) + per);
    if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return { d: bd, k: bk, arc: ba }; }`,
`    const scan = (): void => {
      const R = lo + maxSeg(o) + 1e-6 * (1 + Math.abs(s0) + per);
      if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return; }`);
  s = rep(s, `    // the candidate k ranges [a, b), one per period shift m, merged in ascending k (kept per triple, above)
    const rKey = o + "|" + s0 + "|" + lo;
    let ranges = rangeCache.get(rKey);
    if (!ranges) {
      ranges = [];
      const m0 = per > 0 ? Math.floor((mid(o, 0) - s0 - R) / per) : 0, m1 = per > 0 ? Math.ceil((mid(o, n - 2) - s0 + R) / per) : 0;
      for (let m = m0; m <= m1; m++) {
        const c = s0 + m * per; const a = firstMid(o, c - R), b = firstMid(o, c + R + 1e-300);
        let e = b; while (e < n - 1 && mid(o, e) <= c + R) e++;
        if (e > a) ranges.push([a, e]);
      }
      ranges.sort((p, q) => p[0] - q[0]);
      rangeCache.set(rKey, ranges);
    }
    let next = 0;
    for (const [a, b] of ranges) { for (let k = Math.max(a, next); k < b; k++) seg(k); next = Math.max(next, b); }
    return { d: bd, k: bk, arc: ba };
  };`,
`      // the candidate k ranges [a, b), one per period shift m, merged in ascending k (kept per triple, above)
      const rKey = o + "|" + s0 + "|" + lo;
      let ranges = rangeCache.get(rKey);
      if (!ranges) {
        ranges = [];
        const m0 = per > 0 ? Math.floor((mid(o, 0) - s0 - R) / per) : 0, m1 = per > 0 ? Math.ceil((mid(o, n - 2) - s0 + R) / per) : 0;
        for (let m = m0; m <= m1; m++) {
          const c = s0 + m * per; const a = firstMid(o, c - R), b = firstMid(o, c + R + 1e-300);
          let e = b; while (e < n - 1 && mid(o, e) <= c + R) e++;
          if (e > a) ranges.push([a, e]);
        }
        ranges.sort((p, q) => p[0] - q[0]);
        rangeCache.set(rKey, ranges);
      }
      let next = 0;
      for (const [a, b] of ranges) { for (let k = Math.max(a, next); k < b; k++) seg(k); next = Math.max(next, b); }
    };
    scan();
    if (bk < 0 && bd0 < 1e30) { bd = 1e30; scan(); }
    nearOut.d = bd; nearOut.k = bk; nearOut.arc = ba;
    return nearOut;
  };`);
  // chain the arm's queries: each scan starts from the previous query's distance plus the step
  s = rep(s, `        let tLast = -1e9, started = false; const rows: { t: number; k: number; nk: number }[] = [];
        for (const [t, k] of ks) {
          const vb = v0(E) + k; const N = nearO(O, VX(vb), VY(vb), oS, LO); const inR = N.d <= REACH; rows.push({ t, k, nk: N.k });
          if (inR) { tLast = t; started = true; } else if (started && t > 0) break; else if (!started && t > 0.6) break;
        }`,
`        let tLast = -1e9, started = false; const rows: { t: number; k: number; nk: number }[] = [];
        let pqx = 0, pqy = 0, pqd = -1;
        for (const [t, k] of ks) {
          const vb = v0(E) + k; const qx = VX(vb), qy = VY(vb);
          const N = nearO(O, qx, qy, oS, LO, pqd >= 0 ? pqd + len(qx - pqx, qy - pqy) : 1e30);
          pqx = qx; pqy = qy; pqd = N.d;
          const inR = N.d <= REACH; rows.push({ t, k, nk: N.k });
          if (inR) { tLast = t; started = true; } else if (started && t > 0) break; else if (!started && t > 0.6) break;
        }`);
  s = rep(s, `          const tk = lkTanS(E, [r.k, 0]); const nx = right ? tk[1] : -tk[1], ny = right ? -tk[0] : tk[0];
          const vb = v0(E) + r.k; const zE = inhKeyDepth(T, E, vArc(E, r.k));
          for (const d of MC_D) {
            const N = nearO(O, VX(vb) + nx * d, VY(vb) + ny * d, oS, LO); if (N.k < 0) continue;`,
`          const tk = lkTanS(E, [r.k, 0]); const nx = right ? tk[1] : -tk[1], ny = right ? -tk[0] : tk[0];
          const vb = v0(E) + r.k; const zE = inhKeyDepth(T, E, vArc(E, r.k));
          for (const d of MC_D) {
            const qx = VX(vb) + nx * d, qy = VY(vb) + ny * d;
            const N = nearO(O, qx, qy, oS, LO, pqd >= 0 ? pqd + len(qx - pqx, qy - pqy) : 1e30);
            pqx = qx; pqy = qy; pqd = N.d;
            if (N.k < 0) continue;`);
  save(p, s);
  console.log("warmbd applied");
} else if (step === "finfast") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  // the memo's push records only exist for a cached finish (the uncached bake never reads them)
  s = rep(s, `      const uc = uCode(U, sJ, sg, O, leftOfU, maxT);
      const pk = uc ?? 1023; const sc = decSc(pk === 0 ? 1023 : pk);
      const pushes: { k: number; e: GfInheritEntry }[] = [];
      for (let r = 0; r < n; r++, i += 3) {
        const k = R[i], wm = R[i + 1], nk = R[i + 2];
        let L0 = M.get(k); if (!L0) { L0 = []; M.set(k, L0); }
        out.entries++;
        // the mirror's inhAt takes the first entry per (over, side): keep only that one
        if (!L0.some((q) => q.o === O && q.right === right)) { const e: GfInheritEntry = { o: O, right, wm, nk, scan, sc, sx: sinX, x: xi, mc }; L0.push(e); pushes.push({ k, e }); }
      }`,
`      const uc = uCode(U, sJ, sg, O, leftOfU, maxT);
      const pk = uc ?? 1023; const sc = decSc(pk === 0 ? 1023 : pk);
      const pushes: { k: number; e: GfInheritEntry }[] = [];
      for (let r = 0; r < n; r++, i += 3) {
        const k = R[i], wm = R[i + 1], nk = R[i + 2];
        let L0 = M.get(k); if (!L0) { L0 = []; M.set(k, L0); }
        out.entries++;
        // the mirror's inhAt takes the first entry per (over, side): keep only that one
        if (!L0.some((q) => q.o === O && q.right === right)) { const e: GfInheritEntry = { o: O, right, wm, nk, scan, sc, sx: sinX, x: xi, mc }; L0.push(e); if (cache) pushes.push({ k, e }); }
      }`);
  save(p, s);
  console.log("finfast applied");
} else if (step === "values") {
  const p = "src/render/gpu_field/gf_look.ts";
  let s = load(p);
  // one sample record per chain per call (sam is pure in r), and the neighbour scan without its per-pair
  // passes array and pass objects: the same two passes, in the same order, with the same arithmetic
  s = rep(s, `    const cents = r.crossings.map((x) => {
      const so = sam(x.overChain), su = sam(x.underChain);
      if (!so || !su) return null;
      return { x, so, su, oC: kArcOfCtrl(D, r.kcv[x.overChain], x.overCtrl), uC: kArcOfCtrl(D, r.kcv[x.underChain], x.underCtrl) };
    });`,
`    const samMemo = new Map<number, GapSamples | null>();
    const samOf = (ch: number): GapSamples | null => {
      let m = samMemo.get(ch);
      if (m === undefined) { m = sam(ch); samMemo.set(ch, m); }
      return m;
    };
    const cents = r.crossings.map((x) => {
      const so = samOf(x.overChain), su = samOf(x.underChain);
      if (!so || !su) return null;
      return { x, so, su, oC: kArcOfCtrl(D, r.kcv[x.overChain], x.overCtrl), uC: kArcOfCtrl(D, r.kcv[x.underChain], x.underCtrl) };
    });`);
  s = rep(s, `      for (const o of cents) {
        if (!o) continue;
        const passes = [
          { ch: o.x.overChain, arc: o.oC, ownOver: o === e, other: o.x.underChain },
          { ch: o.x.underChain, arc: o.uC, ownOver: false, other: o.x.overChain },
        ];
        for (const p of passes) {
          if (p.ch !== x.underChain || (o === e && !p.ownOver)) continue;
          let fwd = p.arc - uC;
          if (su.closed) fwd = ((fwd % su.total) + su.total) % su.total;
          const bwd = su.closed ? su.total - fwd : -fwd;
          const twin = p.ownOver || p.other === x.overChain;
          if (fwd > 1e-9 && fwd < gapP) { gapP = fwd; twinP = twin; }
          if (bwd > 1e-9 && bwd < gapN) { gapN = bwd; twinN = twin; }
        }
      }`,
`      for (const o of cents) {
        if (!o) continue;
        // o's two passes, over then under (the old passes array, inlined: same skips, same arithmetic)
        for (let pi = 0; pi < 2; pi++) {
          const pch = pi === 0 ? o.x.overChain : o.x.underChain;
          const ownOver = pi === 0 && o === e;
          if (pch !== x.underChain || (o === e && !ownOver)) continue;
          let fwd = (pi === 0 ? o.oC : o.uC) - uC;
          if (su.closed) fwd = ((fwd % su.total) + su.total) % su.total;
          const bwd = su.closed ? su.total - fwd : -fwd;
          const twin = ownOver || (pi === 0 ? o.x.underChain : o.x.overChain) === x.overChain;
          if (fwd > 1e-9 && fwd < gapP) { gapP = fwd; twinP = twin; }
          if (bwd > 1e-9 && bwd < gapN) { gapN = bwd; twinN = twin; }
        }
      }`);
  save(p, s);
  console.log("values applied");
} else if (step === "ucode2") {
  const p = "src/render/gpu_field/gf_inherit.ts";
  let s = load(p);
  s = rep(s, `  const VS = (v: number): number => f32(T.vs[v]);
  const vArc = (c: number, k: number): number => VS(v0(c) + k);
  const gapIdx = (c: number, k: number): number => k - (!isClosed(c) && vArc(c, 0) < 0 ? 1 : 0);
  const decSc = (pk: number): [number, number] => [(pk % 32) / 31, Math.trunc(pk / 32) / 31];`,
`  // K1633 28B: the arcs through one rounded copy (f32 per read before, the same values)
  const FVS = Float32Array.from(T.vs);
  const VS = (v: number): number => FVS[v];
  const vArc = (c: number, k: number): number => VS(v0(c) + k);
  const gapIdx = (c: number, k: number): number => k - (!isClosed(c) && vArc(c, 0) < 0 ? 1 : 0);
  const decSc = (pk: number): [number, number] => [(pk % 32) / 31, Math.trunc(pk / 32) / 31];`);
  save(p, s);
  console.log("ucode2 applied");
} else {
  throw new Error("unknown step " + step);
}

// K1604 s11: THE INHERITED WINDOWS (Levi, 2026-11-28: column 4 of K1604 s10's taper_choice.png, "inh").
//
// An end chain E ending at a junction J where an under thread U runs through, within RJ of a crossing x (over O,
// under U) along U, continues U's border there; U's gap window under O ends at x's outline, so E's border ran on
// into O's outline uncut (stage 10's "stubs"). The bake gives E's vertices from J outward, while E's centreline
// stays within REACH (2h + margin + fade + 2aa) of O's centreline, an entry naming O on ONE border (the one facing x
// along U): its window wm (1 from the junction, down to -0.3 past the last in-reach vertex + fade / 2 + 2aa), O's
// sample nearest the vertex and its scan, U's border code on that side, and the crossing's angle sinX (the cut
// fades at it, so E's cut edge is U's own edge line, parallel to O). lkGap (gf_look.ts) cuts such a pixel by the
// slot's own over and by each named inherited over, and takes each named over's far term.
//
// This is stage 10's mirror (.claude/probes/K1604/s10/gapmir10.mts, its bake and inhAt) line for line, on the
// packed tables' float32 values, so the entries match the mirror's: the counts are pinned in gf_inherit.test.ts.
//
// STORAGE, appended to the gap table's array (GfGapTable.values, uGw on unit 12) past its padded rows:
// - the chain header block at texel uGi: chain c's (base texel, kLo, kHi, 0), base -1 when c has no entry;
// - from base, per vertex k in [kLo, kHi], 8 texels: the right border's two slots then the left's, each slot two
//   texels A = (over chain, wm, over sample, scan) or x = -1 when empty, and B = (margin code, fade code, sinX, mc),
//   mc the arm's taper flag (K1604 s16, gfInheritRows: 1 = master's hard depth gate cuts this window somewhere).
// Two slots per border per vertex: a third distinct over on one border (three-over points) keeps the two highest
//   windows; GfInheritBake.dropped counts the dropped entries with wm > -2aa (none on A_3, A_4, A_6).
// THE FLAG: gap texel gi(k) of every vertex k with an entry carries w + 1024 (scan + left code / 1024 < 512, so
//   1024 + w is exact in float32); lkWinMF reads it beside x at no extra fetch and lkGwSlot takes it off. Only a
//   pixel whose two gap texels carry the flag reads the header and entries.

import type { GfTables } from "./tables";
import { GF_TW } from "./gf_pack";

/** The bake's reach along U (junction to crossing), E's arc limit and the farthest entry from the junction (TB). */
export const INH_RJ = 3.0;
const INH_TW = 2.0;
export const INH_TB = 0.9;
/** The w flag (see the header). */
export const INH_FLAG = 1024;
/** lkFringe's fallback reach on flagged arcs (gapmir10 FR): a fringe pixel with no piece within h + aa takes the
 * lowest piece within h + INH_FR there. */
export const INH_FR = 0.12;

/** mc: s16's taper flag (gfInheritRows), the arm's; 1 lets lkInhRz taper the far term below its depth gate. */
export interface GfInheritEntry { o: number; right: boolean; wm: number; nk: number; scan: number; sc: [number, number]; sx: number; x: number; mc: number }
export interface GfInheritBake {
  /** chain -> vertex index k (the T vertex index within the chain, q.x) -> entries in push order (deduped per (o, side)). */
  byChain: Map<number, Map<number, GfInheritEntry[]>>;
  /** The mirror's counts: entries before dedupe, vertices with an entry, crossings inheriting, (x, junction, end) arms. */
  entries: number; vertices: number; crossings: number; arms: number;
  /** Vertices where more than one / two distinct overs have wm > -2aa (gapmir10 vertsMoreThanOneOver / TwoOvers). */
  gt1: number; gt2: number;
  /** Per-border slots dropped past two (any wm / wm > -2aa), and the first such vertex (chain, k). */
  droppedAll: number; dropped: number; dropAt: [number, number] | null;
  ms: number;
  /** K1604 s12 (gfInheritGw): the geometric rows were baked here, on main, not taken from the tables (GfTables.inhR). */
  rowsHere?: boolean;
}

export interface GfInheritSource {
  /** GfGapTable.values' output (unflagged) and its per-chain header: base texel, count, closed (base -1 = no samples). */
  V: Float32Array; gBase: Int32Array; gCount: Int32Array; gClosed: Uint8Array;
  /** kcv[c].arcPer (the gap table's sample spacing per chain). */
  arcPer: (c: number) => number | undefined;
  fillHalf: number; margin: number; fade: number;
}

const f32 = Math.fround;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const fract = (x: number): number => x - Math.floor(x);
const pmod = (a: number, n: number): number => a - n * Math.floor(a / n);
const len = (x: number, y: number): number => Math.hypot(x, y);
const ss = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** K1604 s16: the KEY depth at arc s on chain c (eval.ts depth(), the shader's depth()): the neighbouring pins' hats,
 * each over min(its own window on the facing side, the pin gap). The bake's tipSink is left out (it only lowers a
 * group member's key, and the stage's mirror, which separated the places, left it out too). */
export function inhKeyDepth(T: Pick<GfTables, "cPinN" | "cPin0" | "cClosed" | "cLen" | "cS0" | "pinS" | "pinZ" | "pinWL" | "pinWR">, c: number, s: number): number {
  const n = T.cPinN[c]; if (n === 0) return 0;
  const b = T.cPin0[c]; let u = s; const L = T.cLen[c];
  if (T.cClosed[c]) { u = (s - T.cS0[c]) % L; if (u < 0) u += L; u += T.cS0[c]; }
  let lo = -1, hi = n;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.pinS[b + m] <= u) lo = m; else hi = m; }
  let zL = 0, dL = 0, zR = 0, dR = 0, wL = 0, wR = 0;
  if (T.cClosed[c]) {
    const iL = lo < 0 ? n - 1 : lo; const sL = lo < 0 ? T.pinS[b + iL] - L : T.pinS[b + iL];
    const iR = lo + 1 >= n ? 0 : lo + 1; const sR = lo + 1 >= n ? T.pinS[b + iR] + L : T.pinS[b + iR];
    const g = sR - sL; wL = Math.min(T.pinWR[b + iL], g); wR = Math.min(T.pinWL[b + iR], g);
    zL = T.pinZ[b + iL]; dL = u - sL; zR = T.pinZ[b + iR]; dR = sR - u;
  } else if (lo < 0) { zR = T.pinZ[b]; dR = T.pinS[b] - u; dL = Infinity; wR = T.pinWL[b]; }
  else if (lo + 1 >= n) { zL = T.pinZ[b + n - 1]; dL = u - T.pinS[b + n - 1]; dR = Infinity; wL = T.pinWR[b + n - 1]; }
  else {
    const g = T.pinS[b + lo + 1] - T.pinS[b + lo]; wL = Math.min(T.pinWR[b + lo], g); wR = Math.min(T.pinWL[b + lo + 1], g);
    zL = T.pinZ[b + lo]; dL = u - T.pinS[b + lo]; zR = T.pinZ[b + lo + 1]; dR = T.pinS[b + lo + 1] - u;
  }
  const hat = (z: number, d: number, ww: number): number => (ww <= 1e-12 ? (d <= 0 ? z : 0) : d >= ww ? 0 : z * (1 - d / ww));
  return hat(zL, dL, wL) + hat(zR, dR, wR);
}

/** K1604 s16: the cut a border sample must reach for THE TAPER FLAG (gfInheritRows) to count it. */
export const INH_MC_CUT = 0.05;
/** K1604 s16 (variant b): how far above the gate (in key depth) O must lie where that cut passes for the flag to count
 * it. 0 = master's gate itself; the touching places a4_1950 (0.034) and a3V's x57 (0.071) sit under 0.15, the good
 * places and joins at 0.229 and up (the mirror's mcBest). */
export const INH_MC_E = 0.15;

/** The bake (gapmir10.mts lines 173-268), on T's vertices as the packed table holds them (float32): its geometric
 * half (gfInheritRows) and main's finish (gfInheritFinish), in one call. */
export function gfInheritBake(T: GfTables, S: GfInheritSource): GfInheritBake {
  const t0 = performance.now();
  const B = gfInheritFinish(T, S, gfInheritRows(T, S.margin, S.fade));
  B.ms = performance.now() - t0;
  return B;
}

/** K1604 s12: THE BAKE'S GEOMETRIC HALF: everything that reads only T and the look's margin and fade, so the gf build
 * worker runs it on the tables it builds (gf_build.ts gfKeysFor: GfTables.inhR, with the margin and fade in inhG) and
 * main only finishes it per gap bake (gfInheritFinish: U's border code, the scan, the dedupe, the counts). One record
 * per inheriting arm, in the bake's order (crossing, junction, arm): [E, O, U, sJ, sg, leftOfU, maxT, right, sinX, xi,
 * n, mc], then the n rows the entry filter keeps, each (E's vertex k, wm, O's gap sample). mc is s16's TAPER FLAG:
 * 1 when master's hard depth gate (O above the key by zt) cuts E's border somewhere in this window, so lkInhRz's taper
 * below the gate may run; 0 (no master cut nearby) keeps the window's far term to the gate. The arithmetic and its order are
 * stage 11's; s12 indexes the junctions by under chain and narrows nearO's scan to the segments its arc test can pass,
 * both exact (the same candidates in the same order; gf_inherit.test.ts pins the packed table against s11's). */
export function gfInheritRows(T: GfTables, margin: number, fade: number): Float64Array {
  if (!T.inhX || !T.inhJ0 || !T.inhA) return new Float64Array(0);
  const uH = T.h, uAA = T.aa, uLkG = margin, uLkF = fade;
  const REACH = 2 * uH + uLkG + uLkF + 2 * uAA;
  // K1604 s16: the taper flag's border samples (E's border's inner edge, middle and outer edge) and lkCut at a full
  // border code (sc 1, 1; no ball; exg 1) at the mirror's pixel width 2aa: the flag read the same with U's own code
  const uW = T.W, zK = T.zt / uH, pxw = 2 * uAA;
  const MC_D = [uH - uW, uH - 0.5 * uW, uH - uAA];
  const cutAt = (d: number, sinT: number, wm: number): number => {
    const fw = Math.max(uLkF * Math.max(sinT, 0.2), 2 * uAA), e = d - uH - uLkG;
    const kk = clamp((e + 0.5 * pxw) / Math.max(fw, pxw), 0, 1);
    const fs = clamp(wm / Math.max(0.5 * uLkF, pxw), 0, 1); const sm = fs * fs * (3 - 2 * fs);
    return (1 - kk * kk * (3 - 2 * kk)) * ss(uH - uAA, uH + uAA, d) * clamp(wm / pxw + 0.5, 0, 1) * (1 + (sm - 1) * clamp(e / pxw, 0, 1));
  };
  const nVt = (c: number): number => T.cNV[c];
  const v0 = (c: number): number => T.cV0[c];
  const isClosed = (c: number): boolean => T.cClosed[c] > 0.5;
  const VX = (v: number): number => f32(T.vx[v]), VY = (v: number): number => f32(T.vy[v]), VS = (v: number): number => f32(T.vs[v]);
  const vArc = (c: number, k: number): number => VS(v0(c) + k);
  const perOf = (c: number): number => (isClosed(c) ? vArc(c, nVt(c) - 1) - vArc(c, 0) : 0);
  const gapIdx = (c: number, k: number): number => k - (!isClosed(c) && vArc(c, 0) < 0 ? 1 : 0);
  const lookQs = (c: number, s: number): [number, number] => {
    const cV0 = v0(c), cNV = nVt(c); let lo = 0, hi = cNV - 1;
    for (let it = 0; it < 24; it++) { if (hi - lo <= 1) break; const m = (lo + hi) >> 1; if (VS(cV0 + m) <= s) lo = m; else hi = m; }
    const a = VS(cV0 + lo), b = VS(cV0 + lo + 1);
    return [lo, b > a ? clamp((s - a) / (b - a), 0, 1) : 0];
  };
  const lkTan = (c: number, q: number): [number, number] => {
    const v = v0(c) + Math.trunc(q); const tx = VX(v + 1) - VX(v), ty = VY(v + 1) - VY(v), l = len(tx, ty);
    return l > 0 ? [tx / l, ty / l] : [1, 0];
  };
  const lkTanS = (c: number, q: [number, number]): [number, number] => {
    const vb = v0(c), nv = nVt(c), closed = isClosed(c); const k = Math.trunc(q[0]); const n = closed ? nv - 1 : nv;
    const im = closed ? pmod(k - 1, n) : Math.max(k - 1, 0), i0 = closed ? pmod(k, n) : k;
    const i1 = closed ? pmod(k + 1, n) : Math.min(k + 1, nv - 1), i2 = closed ? pmod(k + 2, n) : Math.min(k + 2, nv - 1);
    let ta0 = VX(vb + i1) - VX(vb + im), ta1 = VY(vb + i1) - VY(vb + im), tb0 = VX(vb + i2) - VX(vb + i0), tb1 = VY(vb + i2) - VY(vb + i0);
    const la = Math.max(len(ta0, ta1), 1e-6), lb = Math.max(len(tb0, tb1), 1e-6); ta0 /= la; ta1 /= la; tb0 /= lb; tb1 /= lb;
    const t0x = ta0 + (tb0 - ta0) * q[1], t0y = ta1 + (tb1 - ta1) * q[1]; const l = len(t0x, t0y);
    return l > 1e-6 ? [t0x / l, t0y / l] : lkTan(c, q[0]);
  };
  // nearO's segments in ascending k: a segment counts only when its arc midpoint lies within lo + its own arc length
  // of s0 (periodic on a closed chain), so only the midpoints within lo + the chain's longest segment (+ a float
  // margin) of s0 + m per can: a binary search over the (ascending) midpoints finds them, the test itself is unchanged
  // (a chain whose arcs ever decrease takes the full scan: its longest segment reads Infinity)
  const segMax = new Map<number, number>();
  const maxSeg = (o: number): number => {
    let m = segMax.get(o);
    if (m === undefined) {
      m = 0;
      for (let k = 0; k < nVt(o) - 1; k++) { const dA = vArc(o, k + 1) - vArc(o, k); m = dA >= 0 ? Math.max(m, dA) : Infinity; if (m === Infinity) break; }
      segMax.set(o, m);
    }
    return m;
  };
  const mid = (o: number, k: number): number => 0.5 * (vArc(o, k) + vArc(o, k + 1));
  const firstMid = (o: number, x: number): number => { let lo = 0, hi = nVt(o) - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (mid(o, m) < x) lo = m + 1; else hi = m; } return lo; };
  const nearO = (o: number, px: number, py: number, s0: number, lo: number): { d: number; k: number; arc: number } => {
    const n = nVt(o), per = perOf(o); let bd = 1e30, bk = -1, ba = 0;
    const seg = (k: number): void => {
      const a0 = vArc(o, k), a1 = vArc(o, k + 1);
      let da = 0.5 * (a0 + a1) - s0; if (per > 0) da -= per * Math.round(da / per); if (Math.abs(da) > lo + Math.abs(a1 - a0)) return;
      const Ax = VX(v0(o) + k), Ay = VY(v0(o) + k); const dx = VX(v0(o) + k + 1) - Ax, dy = VY(v0(o) + k + 1) - Ay, l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? clamp(((px - Ax) * dx + (py - Ay) * dy) / l2, 0, 1) : 0;
      const d = len(px - Ax - dx * t, py - Ay - dy * t); if (d < bd) { bd = d; bk = t < 0.5 ? k : k + 1; ba = a0 + (a1 - a0) * t; }
    };
    const R = lo + maxSeg(o) + 1e-6 * (1 + Math.abs(s0) + per);
    if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return { d: bd, k: bk, arc: ba }; }
    // the candidate k ranges [a, b), one per period shift m, merged in ascending k
    const ranges: [number, number][] = [];
    const m0 = per > 0 ? Math.floor((mid(o, 0) - s0 - R) / per) : 0, m1 = per > 0 ? Math.ceil((mid(o, n - 2) - s0 + R) / per) : 0;
    for (let m = m0; m <= m1; m++) {
      const c = s0 + m * per; const a = firstMid(o, c - R), b = firstMid(o, c + R + 1e-300);
      let e = b; while (e < n - 1 && mid(o, e) <= c + R) e++;
      if (e > a) ranges.push([a, e]);
    }
    ranges.sort((p, q) => p[0] - q[0]);
    let next = 0;
    for (const [a, b] of ranges) { for (let k = Math.max(a, next); k < b; k++) seg(k); next = Math.max(next, b); }
    return { d: bd, k: bk, arc: ba };
  };
  const X = T.inhX, J0 = T.inhJ0, AR = T.inhA;
  const nX = X.length / 4, nJ = J0.length - 1;
  // the junctions that can inherit along each under chain U: (ji, sJ) pairs in ascending ji, sJ the junction's first
  // through arm on U (a NaN s passes to the next), junctions without an END arm left out: the old per-crossing scan
  const byU = new Map<number, number[]>();
  for (let ji = 0; ji < nJ; ji++) {
    let anyEnd = false; const sU = new Map<number, number>();
    for (let a = J0[ji]; a < J0[ji + 1]; a++) {
      if (AR[4 * a] === 0) { const U = AR[4 * a + 1]; const cur = sU.get(U); if (cur === undefined || Number.isNaN(cur)) sU.set(U, AR[4 * a + 2]); }
      if (AR[4 * a] === 1) anyEnd = true;
    }
    if (!anyEnd) continue;
    for (const [U, sJ] of sU) { if (Number.isNaN(sJ)) continue; let L = byU.get(U); if (!L) { L = []; byU.set(U, L); } L.push(ji, sJ); }
  }
  const R: number[] = [];
  for (let xi = 0; xi < nX; xi++) {
    const O = X[4 * xi], oS = X[4 * xi + 1], U = X[4 * xi + 2], uS = X[4 * xi + 3];
    if (O < 0 || U < 0) continue;
    const JL = byU.get(U); if (!JL) continue;
    for (let jq = 0; jq < JL.length; jq += 2) {
      const ji = JL[jq], sJ = JL[jq + 1];
      let ds = uS - sJ; const perU = perOf(U); if (perU > 0) ds -= perU * Math.round(ds / perU);
      if (Math.abs(ds) > INH_RJ) continue;
      const qJ = lookQs(U, sJ); const tJ = lkTanS(U, qJ); const sg = ds >= 0 ? 1 : -1; const dU0 = sg * tJ[0], dU1 = sg * tJ[1];
      const tO = lkTanS(O, lookQs(O, oS)); const tUx = lkTanS(U, lookQs(U, uS)); const sinX = Math.abs(tUx[0] * tO[1] - tUx[1] * tO[0]);
      const LO = (2 * uH + uLkG + uLkF) / Math.max(sinX, 0.2) + 0.3;
      for (let a = J0[ji]; a < J0[ji + 1]; a++) {
        if (AR[4 * a] !== 1) continue;
        const E = AR[4 * a + 1], eS = AR[4 * a + 2], eDir = AR[4 * a + 3];
        if (E < 0 || E === O || E === U) continue;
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
        const h0 = R.length;
        R.push(E, O, U, sJ, sg, leftOfU ? 1 : 0, Math.abs(ds) + 0.5, right ? 1 : 0, sinX, xi, 0, mc);
        for (const r of rows) {
          if (r.t > tEnd + 0.3 || r.nk < 0) continue;
          R.push(r.k, clamp(tEnd - r.t, -0.3, 1), gapIdx(O, r.nk)); R[h0 + 10]++;
        }
      }
    }
  }
  return Float64Array.from(R);
}

/** K1604 s12: main's half of the bake, on gfInheritRows' records: U's border code (from the gap table's fresh values),
 * the over's scan, the entries per (chain, vertex) deduped per (over, side), and the mirror's counts. */
export function gfInheritFinish(T: GfTables, S: GfInheritSource, R: Float64Array): GfInheritBake {
  const t0 = performance.now();
  const byChain = new Map<number, Map<number, GfInheritEntry[]>>();
  const out: GfInheritBake = { byChain, entries: 0, vertices: 0, crossings: 0, arms: 0, gt1: 0, gt2: 0, droppedAll: 0, dropped: 0, dropAt: null, ms: 0 };
  if (R.length === 0) { out.ms = performance.now() - t0; return out; }
  const uAA = T.aa, fh = S.fillHalf;
  const nVt = (c: number): number => T.cNV[c];
  const v0 = (c: number): number => T.cV0[c];
  const isClosed = (c: number): boolean => T.cClosed[c] > 0.5;
  const VS = (v: number): number => f32(T.vs[v]);
  const vArc = (c: number, k: number): number => VS(v0(c) + k);
  const gapIdx = (c: number, k: number): number => k - (!isClosed(c) && vArc(c, 0) < 0 ? 1 : 0);
  const decSc = (pk: number): [number, number] => [(pk % 32) / 31, Math.trunc(pk / 32) / 31];
  const V = S.V;
  const uCode = (U: number, sJ: number, dir: number, O: number, leftSide: boolean, maxT: number): number | null => {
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
  };
  const xs = new Set<number>();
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
  }
  out.crossings = xs.size;
  for (const [E, M] of byChain) for (const [k, L0] of M) {
    out.vertices++;
    const os = new Set(L0.filter((q) => q.wm > -2 * uAA).map((q) => q.o)); if (os.size > 1) out.gt1++; if (os.size > 2) out.gt2++;
    for (const right of [true, false]) {
      const side = L0.filter((q) => q.right === right);
      if (side.length <= 2) continue;
      const keep = new Set([...side].sort((p, q) => q.wm - p.wm).slice(0, 2));
      for (const q of side) if (!keep.has(q)) { out.droppedAll++; if (q.wm > -2 * uAA) { out.dropped++; out.dropAt ??= [E, k]; } }
    }
  }
  out.ms = performance.now() - t0;
  return out;
}

/** The gap table's array with the inherited entries appended and the flags set (see the header), and uGi (the
 * header block's first texel; -1 = no entry, V returned as is). */
export function gfInheritPack(T: GfTables, S: GfInheritSource, B: GfInheritBake, out?: Float32Array): { V: Float32Array; gi: number; texels: number } {
  if (B.byChain.size === 0) return { V: S.V, gi: -1, texels: S.V.length / 4 };
  const nC = T.nC;
  const hb = S.V.length / 4;
  let n = hb + nC;
  const ranges = new Map<number, [number, number, number]>();
  for (const [E, M] of B.byChain) {
    if (S.gBase[E] < 0 || S.gCount[E] < 1 || M.size === 0) continue;
    let lo = Infinity, hi = -Infinity; for (const k of M.keys()) { lo = Math.min(lo, k); hi = Math.max(hi, k); }
    ranges.set(E, [n, lo, hi]); n += 8 * (hi - lo + 1);
  }
  const L = Math.max(1, Math.ceil(n / GF_TW)) * GF_TW * 4;
  // K1604 s12: a new array takes a quarter more rows than this table needs, so gf_app's pool (gwPool) can keep
  // reusing it while the windows grow a little; only the first L floats are the table (texels says so)
  const V = out && out.length >= L ? out : new Float32Array(Math.max(1, Math.ceil((1.25 * n) / GF_TW)) * GF_TW * 4);
  V.set(S.V);
  for (let i = S.V.length; i < L; i += 4) { V[i] = -1; V[i + 1] = 0; V[i + 2] = 0; V[i + 3] = 0; }
  for (let c = 0; c < nC; c++) { const R = ranges.get(c); if (R) { V[4 * (hb + c)] = R[0]; V[4 * (hb + c) + 1] = R[1]; V[4 * (hb + c) + 2] = R[2]; } }
  const isClosed = (c: number): boolean => T.cClosed[c] > 0.5;
  for (const [E, R] of ranges) {
    const M = B.byChain.get(E)!;
    const cnt = S.gCount[E]; const last = isClosed(E) ? cnt : cnt - 1;
    const ext = !isClosed(E) && Math.fround(T.vs[T.cV0[E]]) < 0 ? 1 : 0;
    for (const [k, L0] of M) {
      const at = R[0] + 8 * (k - R[1]);
      for (const right of [true, false]) {
        let side = L0.filter((q) => q.right === right);
        if (side.length > 2) { const keep = new Set([...side].sort((p, q) => q.wm - p.wm).slice(0, 2)); side = side.filter((q) => keep.has(q)); }
        side.forEach((q, s) => {
          const i = 4 * (at + (right ? 0 : 4) + 2 * s);
          V[i] = q.o; V[i + 1] = q.wm; V[i + 2] = q.nk; V[i + 3] = q.scan;
          V[i + 4] = q.sc[0]; V[i + 5] = q.sc[1]; V[i + 6] = q.sx; V[i + 7] = q.mc;
        });
      }
      const g = clamp(k - ext, 0, last);
      const w = 4 * (S.gBase[E] + g) + 3; if (V[w] < INH_FLAG / 2) V[w] += INH_FLAG;
    }
  }
  return { V, gi: hb, texels: L / 4 };
}

/** The gap table's per-chain header (GfGapTable.values' pb walk: lookValid chains only). */
export function gfGapHeads(r: GfInheritGapSource): { gBase: Int32Array; gCount: Int32Array; gClosed: Uint8Array } {
  const nC = r.chainSamples.length;
  const gBase = new Int32Array(nC).fill(-1), gCount = new Int32Array(nC), gClosed = new Uint8Array(nC);
  let pb = 0;
  for (let c = 0; c < nC; c++) {
    const sm = r.chainSamples[c], k = r.kcv[c];
    if (!(sm && sm.count >= 1 && k && k.nCtrl >= 1)) continue;
    gBase[c] = pb; gCount[c] = sm.count; gClosed[c] = k.closed ? 1 : 0;
    pb += sm.count + (k.closed ? 1 : 0);
  }
  return { gBase, gCount, gClosed };
}
export interface GfInheritGapSource {
  kcv: readonly ({ nCtrl: number; closed: boolean; arcPer: number } | undefined)[];
  chainSamples: readonly ({ count: number } | null | undefined)[];
}
/** gf_app's step: bake on T and the gap table's fresh output V (its first nPos texels, padded to whole rows, are the
 * table), and append (in V when it has room). gi 0 = no entry (the uniform's off value). */
export function gfInheritGw(T: GfTables, r: GfInheritGapSource, V: Float32Array, nPos: number, o: { fillHalf: number; margin: number; fade: number }):
  { V: Float32Array; gi: number; texels: number; bake: GfInheritBake } {
  const hb = Math.max(1, Math.ceil(nPos / GF_TW)) * GF_TW;
  const S: GfInheritSource = { V: V.subarray(0, 4 * hb), ...gfGapHeads(r), arcPer: (c) => r.kcv[c]?.arcPer, ...o };
  // K1604 s12: the rows the build worker baked with these tables (gf_build.ts gfKeysFor), when they were baked for this
  // margin and fade; else (a slider move since the post, an in-thread build without them) here
  const t0 = performance.now();
  const rows = T.inhR && T.inhG && T.inhG[0] === o.margin && T.inhG[1] === o.fade ? T.inhR : gfInheritRows(T, o.margin, o.fade);
  const bake = gfInheritFinish(T, S, rows);
  bake.ms = performance.now() - t0;
  bake.rowsHere = rows !== T.inhR;
  const P = gfInheritPack(T, S, bake, V);
  return { V: P.gi < 0 ? V : P.V, gi: Math.max(0, P.gi), texels: P.texels, bake };
}

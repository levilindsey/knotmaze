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

/** K1633 28B: gfInheritRows' last-build memo (the gf build worker keeps one; gf_app's in-thread builds keep
 * one). Per chain, copies of every table slice the rows read (vertex x/y/s and pin s/z/windows over the
 * chain's ranges, plus its header), compared bit for bit (Uint32 views): a chain whose slices differ in any
 * bit is dirty. Per pushed arm, its output floats with copies of the crossing quad and the junction's arm
 * records it read. An arm is reused only when its three chains (E, O, U) are all clean, the look scalars
 * (h, aa, W, zt, margin, fade) and the chain count match, and those two records match bit for bit: the arm's
 * output is a deterministic function of exactly those inputs (nearO / lookQs / lkTanS read only E/O/U
 * vertices, the taper flag reads only E's and O's pins and headers, the junction record gives sJ and the
 * arm's own s/dir, the crossing quad gives O and U and their arcs; K1604 s17: O's arcs at the junctions joining E
 * to O, kept as `own` and compared too), so a moved thread - any vertex, pin or record it could read changed -
 * always misses and recomputes; it can never read stale rows. Callers that pass no cache get the uncached bake,
 * value for value. */
export interface GfInheritRowCache {
  nC: number; nV: number; pinN: number; h: number; aa: number; W: number; zt: number; margin: number; fade: number;
  chains: { v0: number; nv: number; closed: number; len: number; s0: number; pin0: number; pinN: number;
    vx: Float64Array; vy: Float64Array; vs: Float64Array; pinS: Float64Array; pinZ: Float64Array; pinWL: Float64Array; pinWR: Float64Array }[] | null;
  arms: (GfInheritRowArm | undefined)[];
  byU: Map<number, number[]> | null; byUJ0: Int32Array | null; byUA: Float64Array | null;
  hold: boolean; stale: number;
  hits: number; misses: number;
}
interface GfInheritRowArm { E: number; O: number; U: number; xi: number; ji: number; a: number; x: Float64Array; ja: Float64Array; own: Float64Array; out: Float64Array }
export function gfInheritRowCache(): GfInheritRowCache {
  return { nC: -1, nV: -1, pinN: -1, h: 0, aa: 0, W: 0, zt: 0, margin: 0, fade: 0, chains: null, arms: [], byU: null, byUJ0: null, byUA: null, hold: false, stale: 0, hits: 0, misses: 0 };
}

/** K1633 28B: gfInheritGw's last-build memo on main (gf_app keeps one): the finish's per-arm pushes and the
 * pack's per-chain tails, reused only on exact input equality. The finish replays an arm's pushes when the
 * arm's rows match bit for bit, U's gap-table range and U's vertex arcs match bit for bit (U's border code,
 * the only other thing the arm's entries read, is a function of those and the rows' header), and the scan
 * (fillHalf, O's arcPer) recomputes the same; the pack copies a chain's tail when its header inputs and
 * every entry field match. A moved thread changes its chain's arcs or gap texels and always misses. */
export interface GfInheritGwCache {
  fV: Float32Array | null; fGBase: Int32Array | null; fGCount: Int32Array | null;
  fChain: { v0: number; nv: number; closed: number; vs: Float64Array }[] | null; fNC: number;
  fArms: ({ rows: Float64Array; scan: number; n: number; pushes: { k: number; e: GfInheritEntry }[] } | undefined)[];
  pArms: Map<number, { gBase: number; gCount: number; ext: number; lo: number; hi: number; snap: Float64Array; tail: Float32Array }>;
  hold: boolean; stale: number;
  hits: number; misses: number;
}
export function gfInheritGwCache(): GfInheritGwCache {
  return { fV: null, fGBase: null, fGCount: null, fChain: null, fNC: -1, fArms: [], pArms: new Map(), hold: false, stale: 0, hits: 0, misses: 0 };
}

const bitsEq64 = (prev: Float64Array, cur: Float64Array, off: number): boolean => {
  if (prev.length === 0) return true;
  const a = new Uint32Array(prev.buffer, prev.byteOffset, prev.length * 2);
  const b = new Uint32Array(cur.buffer, cur.byteOffset + off * 8, prev.length * 2);
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};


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
export function gfInheritRows(T: GfTables, margin: number, fade: number, cache?: GfInheritRowCache): Float64Array {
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
  // K1633 28B: every read below rounds through f32 (Math.fround per read, millions per bake); one rounded
  // copy of each vertex array per call, read directly after - the same values, value for value
  const FVX = Float32Array.from(T.vx), FVY = Float32Array.from(T.vy), FVS = Float32Array.from(T.vs);
  const VX = (v: number): number => FVX[v], VY = (v: number): number => FVY[v], VS = (v: number): number => FVS[v];
  const vArc = (c: number, k: number): number => VS(v0(c) + k);
  const perCache = new Map<number, number>();
  const perOf = (c: number): number => {
    let p = perCache.get(c);
    if (p === undefined) { p = isClosed(c) ? vArc(c, nVt(c) - 1) - vArc(c, 0) : 0; perCache.set(c, p); }
    return p;
  };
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
  const midCache = new Map<number, Float64Array>();
  const mid = (o: number, k: number): number => {
    let m = midCache.get(o);
    if (!m) { const n = nVt(o); m = new Float64Array(Math.max(0, n - 1)); for (let i = 0; i < n - 1; i++) m[i] = 0.5 * (vArc(o, i) + vArc(o, i + 1)); midCache.set(o, m); }
    return m[k];
  };
  const firstMid = (o: number, x: number): number => { let lo = 0, hi = nVt(o) - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (mid(o, m) < x) lo = m + 1; else hi = m; } return lo; };
  // K1633 28B: per chain, its segments' bounding boxes (from the same rounded vertices seg reads), and the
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
  const nearOut = { d: 0, k: -1, arc: 0 };
  const nearO = (o: number, px: number, py: number, s0: number, lo: number, bd0 = 1e30): { d: number; k: number; arc: number } => {
    const n = nVt(o), per = perOf(o), vb = v0(o), sb = segBoxOf(o); let bd = bd0, bk = -1, ba = 0;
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
    };
    const scan = (): void => {
      const R = lo + maxSeg(o) + 1e-6 * (1 + Math.abs(s0) + per);
      if (n < 64 || !Number.isFinite(R) || (per > 0 && 2 * R >= per)) { for (let k = 0; k < n - 1; k++) seg(k); return; }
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
      }
      let next = 0;
      for (const [a, b] of ranges) { for (let k = Math.max(a, next); k < b; k++) seg(k); next = Math.max(next, b); }
    };
    scan();
    if (bk < 0 && bd0 < 1e30) { bd = 1e30; scan(); }
    nearOut.d = bd; nearOut.k = bk; nearOut.arc = ba;
    return nearOut;
  };
  const X = T.inhX, J0 = T.inhJ0, AR = T.inhA;
  const nX = X.length / 4, nJ = J0.length - 1;
  // the junctions that can inherit along each under chain U: (ji, sJ) pairs in ascending ji, sJ the junction's first
  // through arm on U (a NaN s passes to the next), junctions without an END arm left out: the old per-crossing scan
  // K1633 28B: byU is a function of the junction records alone: kept while they are bit-identical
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
  }
  // K1604 s17, ONE GAP AT A TIGHT TWIST: per pair (E, C) of chains joined at a junction (both have an arm there), C's
  // arcs at those junctions. At a SELF-crossing (O == U), a row of E whose nearest point on O lies nearer, along O, to
  // one of O's arcs where E is joined to O than to the crossing reads E against its own attachment (the same thread),
  // not against O's over pass: it is not in reach. (A_3 (1042,1527): the bridge chain 23 runs from x182's under pass
  // to its over pass and drew a second gap where it joins the over pass.) Crossings of two chains are untouched.
  const ownAt = new Map<number, number[]>();
  for (let ji = 0; ji < nJ; ji++) {
    for (let a = J0[ji]; a < J0[ji + 1]; a++) {
      const E = AR[4 * a + 1]; if (E < 0) continue;
      for (let b = J0[ji]; b < J0[ji + 1]; b++) {
        const C = AR[4 * b + 1], sC = AR[4 * b + 2];
        if (C < 0 || C === E || Number.isNaN(sC)) continue;
        const key = E * T.nC + C; let l = ownAt.get(key); if (!l) { l = []; ownAt.set(key, l); } l.push(sC);
      }
    }
  }
  const NO_OWN = new Float64Array(0);
  // K1633 28B: which chains' row inputs changed in any bit since the cache's build (see GfInheritRowCache)
  let dirty: Uint8Array | null = null;
  if (cache) {
    const same = cache.chains !== null && cache.chains.length === T.nC && cache.nC === T.nC && cache.nV === T.vx.length && cache.pinN === T.pinS.length
      && cache.h === T.h && cache.aa === T.aa && cache.W === T.W && cache.zt === T.zt && cache.margin === margin && cache.fade === fade;
    dirty = new Uint8Array(T.nC);
    let nDirty = 0;
    for (let c = 0; c < T.nC; c++) {
      const p = same ? cache.chains![c] : null;
      dirty[c] = p && p.v0 === T.cV0[c] && p.nv === T.cNV[c] && p.closed === T.cClosed[c] && p.len === T.cLen[c] && p.s0 === T.cS0[c]
        && p.pin0 === T.cPin0[c] && p.pinN === T.cPinN[c]
        && bitsEq64(p.vx, T.vx, p.v0) && bitsEq64(p.vy, T.vy, p.v0) && bitsEq64(p.vs, T.vs, p.v0)
        && bitsEq64(p.pinS, T.pinS, p.pin0) && bitsEq64(p.pinZ, T.pinZ, p.pin0)
        && bitsEq64(p.pinWL, T.pinWL, p.pin0) && bitsEq64(p.pinWR, T.pinWR, p.pin0) ? 0 : 1;
      if (dirty[c]) nDirty++;
    }
    if (cache) cache.hold = cache.chains !== null && nDirty > 0.75 * T.nC && cache.stale < 31;
  }
  const newArms: (GfInheritRowArm | undefined)[] = [];
  const NO_ROWS = new Float64Array(0);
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
      let cand: { a: number; E: number; eS: number; eDir: number; own: Float64Array; stored: GfInheritRowArm | null }[] | null = null;
      for (let a = J0[ji]; a < J0[ji + 1]; a++) {
        if (AR[4 * a] !== 1) continue;
        const E = AR[4 * a + 1], eS = AR[4 * a + 2], eDir = AR[4 * a + 3];
        if (E < 0 || E === O || E === U) continue;
        let stored: GfInheritRowArm | null = null;
        const ownL = O === U ? ownAt.get(E * T.nC + O) : undefined, own = ownL ? Float64Array.from(ownL) : NO_OWN;
        if (cache && dirty && !dirty[E] && !dirty[O] && !dirty[U]) {
          const c0 = cache.arms[ord + (cand ? cand.length : 0)];
          if (c0 && c0.E === E && c0.O === O && c0.U === U && c0.xi === xi && c0.ji === ji && c0.a === a
            && bitsEq64(c0.x, X, 4 * xi) && bitsEq64(c0.ja, AR, 4 * J0[ji])
            && c0.own.length === own.length && bitsEq64(c0.own, own, 0)) stored = c0;
        }
        (cand ??= []).push({ a, E, eS, eDir, own, stored });
      }
      if (!cand) continue;
      let tJ: [number, number] = [1, 0], dU0 = 0, dU1 = 0, sinX = 0, LO = 0;
      if (cand.some((c) => !c.stored)) {
        const qJ = lookQs(U, sJ); tJ = lkTanS(U, qJ); dU0 = sg * tJ[0]; dU1 = sg * tJ[1];
        const tO = lkTanS(O, lookQs(O, oS)); const tUx = lkTanS(U, lookQs(U, uS)); sinX = Math.abs(tUx[0] * tO[1] - tUx[1] * tO[0]);
        LO = (2 * uH + uLkG + uLkF) / Math.max(sinX, 0.2) + 0.3;
      }
      for (let ci2 = 0; ci2 < cand.length; ci2++) {
        const c = cand[ci2], idx = ord + ci2;
        if (c.stored) {
          for (const v of c.stored.out) R.push(v);
          newArms[idx] = c.stored; if (cache) cache.hits++;
          continue;
        }
        if (cache) cache.misses++;
        const E = c.E, eS = c.eS, eDir = c.eDir;
        const qE = lookQs(E, eS); const tE = lkTanS(E, qE); const right = (tE[0] * dU1 - tE[1] * dU0) < 0;
        const dE0 = tE[0] * eDir, dE1 = tE[1] * eDir; const leftOfU = (tJ[0] * dE1 - tJ[1] * dE0) > 0;
        const n = nVt(E); const ks: [number, number][] = [];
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
        ks.sort((p, q) => p[0] - q[0]);
        let tLast = -1e9, started = false; const rows: { t: number; k: number; nk: number }[] = [];
        let pqx = 0, pqy = 0, pqd = -1;
        // K1604 s17: is O's point at arc s nearer (along O) to where E is joined to O than to the crossing?
        const own = c.own, perO = perOf(O);
        const ownAtArc = (s: number): boolean => {
          if (own.length === 0) return false;
          let dX = s - oS; if (perO > 0) dX -= perO * Math.round(dX / perO); dX = Math.abs(dX);
          for (let i = 0; i < own.length; i++) { let d = s - own[i]; if (perO > 0) d -= perO * Math.round(d / perO); if (Math.abs(d) < dX) return true; }
          return false;
        };
        for (const [t, k] of ks) {
          const vb = v0(E) + k; const qx = VX(vb), qy = VY(vb);
          const N = nearO(O, qx, qy, oS, LO, pqd >= 0 ? pqd + len(qx - pqx, qy - pqy) : 1e30);
          pqx = qx; pqy = qy; pqd = N.d;
          const inR = N.d <= REACH && !(N.k >= 0 && ownAtArc(N.arc)); rows.push({ t, k, nk: N.k });
          if (inR) { tLast = t; started = true; } else if (started && t > 0) break; else if (!started && t > 0.6) break;
        }
        if (!started) {
          if (cache) newArms[idx] = { E, O, U, xi, ji, a: c.a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), own, out: NO_ROWS };
          continue;
        }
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
            const qx = VX(vb) + nx * d, qy = VY(vb) + ny * d;
            const N = nearO(O, qx, qy, oS, LO, pqd >= 0 ? pqd + len(qx - pqx, qy - pqy) : 1e30);
            pqx = qx; pqy = qy; pqd = N.d;
            if (N.k < 0) continue;
            if (cutAt(N.d, sinX, wm) > INH_MC_CUT && inhKeyDepth(T, O, N.arc) - (zE - d * zK) - T.zt > INH_MC_E) { mc = 1; break; }
          }
        }
        const outA: number[] = [E, O, U, sJ, sg, leftOfU ? 1 : 0, Math.abs(ds) + 0.5, right ? 1 : 0, sinX, xi, 0, mc];
        for (const r of rows) {
          if (r.t > tEnd + 0.3 || r.nk < 0) continue;
          outA.push(r.k, clamp(tEnd - r.t, -0.3, 1), gapIdx(O, r.nk)); outA[10]++;
        }
        for (const v of outA) R.push(v);
        if (cache) newArms[idx] = { E, O, U, xi, ji, a: c.a, x: X.slice(4 * xi, 4 * xi + 4), ja: AR.slice(4 * J0[ji], 4 * J0[ji + 1]), own, out: Float64Array.from(outA) };
      }
      ord += cand.length;
    }
  }
  if (cache && !cache.hold) {
    cache.stale = 0;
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
  } else if (cache) cache.stale++;
    return Float64Array.from(R);
}

/** K1604 s12: main's half of the bake, on gfInheritRows' records: U's border code (from the gap table's fresh values),
 * the over's scan, the entries per (chain, vertex) deduped per (over, side), and the mirror's counts. */
export function gfInheritFinish(T: GfTables, S: GfInheritSource, R: Float64Array, cache?: GfInheritGwCache): GfInheritBake {
  const t0 = performance.now();
  const byChain = new Map<number, Map<number, GfInheritEntry[]>>();
  const out: GfInheritBake = { byChain, entries: 0, vertices: 0, crossings: 0, arms: 0, gt1: 0, gt2: 0, droppedAll: 0, dropped: 0, dropAt: null, ms: 0 };
  if (R.length === 0) { out.ms = performance.now() - t0; return out; }
  const uAA = T.aa, fh = S.fillHalf;
  const nVt = (c: number): number => T.cNV[c];
  const v0 = (c: number): number => T.cV0[c];
  const isClosed = (c: number): boolean => T.cClosed[c] > 0.5;
  // K1633 28B: the arcs through one rounded copy (f32 per read before, the same values)
  const FVS = Float32Array.from(T.vs);
  const VS = (v: number): number => FVS[v];
  const vArc = (c: number, k: number): number => VS(v0(c) + k);
  const gapIdx = (c: number, k: number): number => k - (!isClosed(c) && vArc(c, 0) < 0 ? 1 : 0);
  const decSc = (pk: number): [number, number] => [(pk % 32) / 31, Math.trunc(pk / 32) / 31];
  const V = S.V;
  const uCode = (U: number, sJ: number, dir: number, O: number, leftSide: boolean, maxT: number): number | null => {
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
  };
  // K1633 28B: chains whose vertex arcs changed in any bit (eager: one early-out pass), and, lazily, chains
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
  }
  const xs = new Set<number>();
  for (let i = 0; i < R.length;) {
    const i0 = i;
    const E = R[i], O = R[i + 1], U = R[i + 2], sJ = R[i + 3], sg = R[i + 4], leftOfU = R[i + 5] > 0, maxT = R[i + 6];
    const right = R[i + 7] > 0, sinX = R[i + 8], xi = R[i + 9], n = R[i + 10], mc = R[i + 11] > 0.5 ? 1 : 0;
    i += 12;
    const scan = Math.ceil(Math.max(0.6, 3 * fh) / (S.arcPer(O) ?? 0.077));
    let M = byChain.get(E); if (!M) { M = new Map(); byChain.set(E, M); }
    // K1633 28B: replay the memo's pushes for this arm when its finish inputs are bit-identical (see GfInheritGwCache)
    let memo: GfInheritGwCache["fArms"][number];
    if (cache && dirtyT && !dirtyT[U] && !vDirty(U)) {
      const cand = cache.fArms[ford];
      if (cand && cand.scan === scan && cand.n === n && bitsEq64(cand.rows, R, i0)) memo = cand;
    }
    if (memo) {
      out.entries += memo.n;
      for (const pu of memo.pushes) {
        let L0 = M.get(pu.k); if (!L0) { L0 = []; M.set(pu.k, L0); }
        if (!L0.some((q) => q.o === pu.e.o && q.right === pu.e.right)) L0.push(pu.e);
      }
      newFArms[ford] = memo; ford++; cache!.hits++;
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
        if (!L0.some((q) => q.o === O && q.right === right)) { const e: GfInheritEntry = { o: O, right, wm, nk, scan, sc, sx: sinX, x: xi, mc }; L0.push(e); if (cache) pushes.push({ k, e }); }
      }
      if (cache) { newFArms[ford] = { rows: R.slice(i0, i0 + 12 + 3 * n), scan, n, pushes }; cache.misses++; }
      ford++;
    }
    out.arms++; xs.add(xi);
  }
  if (cache) cache.hold = cache.fV !== null && nDirtyT > 0.75 * T.nC && cache.stale < 31;
  if (cache && !cache.hold) {
    cache.stale = 0;
    cache.fArms = newFArms;
    cache.fV = S.V.slice();
    cache.fGBase = S.gBase.slice(); cache.fGCount = S.gCount.slice();
    const prevFChain = cache.fNC === T.nC ? cache.fChain : null;
    cache.fNC = T.nC; cache.fChain = [];
    for (let c = 0; c < T.nC; c++) {
      const prev = prevFChain && !dirtyT![c] ? prevFChain[c] : null;
      cache.fChain.push(prev ?? { v0: T.cV0[c], nv: T.cNV[c], closed: T.cClosed[c], vs: T.vs.subarray(T.cV0[c], T.cV0[c] + T.cNV[c]).slice() });
    }
  } else if (cache && cache.hold) cache.stale++;
  out.crossings = xs.size;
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
  }
  out.ms = performance.now() - t0;
  return out;
}

/** The gap table's array with the inherited entries appended and the flags set (see the header), and uGi (the
 * header block's first texel; -1 = no entry, V returned as is). */
let packTpl: Float32Array | null = null;
export function gfInheritPack(T: GfTables, S: GfInheritSource, B: GfInheritBake, out?: Float32Array, cache?: GfInheritGwCache): { V: Float32Array; gi: number; texels: number } {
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
  // K1633 28B: the appended region's default texel (-1, 0, 0, 0) copied from a template (was: a per-float loop)
  if (!packTpl || packTpl.length < L - S.V.length) { const n = Math.max(4096, L - S.V.length); packTpl = new Float32Array(n); for (let i = 0; i < n; i += 4) packTpl[i] = -1; }
  for (let off = S.V.length; off < L;) { const n = Math.min(packTpl.length, L - off); V.set(packTpl.subarray(0, n), off); off += n; }
  for (let c = 0; c < nC; c++) { const R = ranges.get(c); if (R) { V[4 * (hb + c)] = R[0]; V[4 * (hb + c) + 1] = R[1]; V[4 * (hb + c) + 2] = R[2]; } }
  const isClosed = (c: number): boolean => T.cClosed[c] > 0.5;
  const newPArms: GfInheritGwCache["pArms"] | null = cache ? new Map() : null;
  for (const [E, R] of ranges) {
    const M = B.byChain.get(E)!;
    const cnt = S.gCount[E]; const last = isClosed(E) ? cnt : cnt - 1;
    const ext = !isClosed(E) && Math.fround(T.vs[T.cV0[E]]) < 0 ? 1 : 0;
    // K1633 28B: copy the memo's tail for this chain when its pack inputs match field for field (see GfInheritGwCache)
    let snap: Float64Array | null = null;
    if (cache && !cache.hold) {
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
    for (const [k, L0] of M) {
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
      }
      const g = clamp(k - ext, 0, last);
      const w = 4 * (S.gBase[E] + g) + 3; if (V[w] < INH_FLAG / 2) V[w] += INH_FLAG;
    }
    if (cache && !cache.hold && snap) newPArms!.set(E, { gBase: S.gBase[E], gCount: cnt, ext, lo: R[1], hi: R[2], snap, tail: V.slice(4 * R[0], 4 * (R[0] + 8 * (R[2] - R[1] + 1))) });
  }
  if (cache && !cache.hold) cache.pArms = newPArms!;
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
export function gfInheritGw(T: GfTables, r: GfInheritGapSource, V: Float32Array, nPos: number, o: { fillHalf: number; margin: number; fade: number }, cache?: GfInheritGwCache, rowCache?: GfInheritRowCache):
  { V: Float32Array; gi: number; texels: number; bake: GfInheritBake } {
  const hb = Math.max(1, Math.ceil(nPos / GF_TW)) * GF_TW;
  const S: GfInheritSource = { V: V.subarray(0, 4 * hb), ...gfGapHeads(r), arcPer: (c) => r.kcv[c]?.arcPer, ...o };
  // K1604 s12: the rows the build worker baked with these tables (gf_build.ts gfKeysFor), when they were baked for this
  // margin and fade; else (a slider move since the post, an in-thread build without them) here
  const t0 = performance.now();
  const rows = T.inhR && T.inhG && T.inhG[0] === o.margin && T.inhG[1] === o.fade ? T.inhR : gfInheritRows(T, o.margin, o.fade, rowCache);
  const bake = gfInheritFinish(T, S, rows, cache);
  bake.ms = performance.now() - t0;
  bake.rowsHere = rows !== T.inhR;
  const P = gfInheritPack(T, S, bake, V, cache);
  return { V: P.gi < 0 ? V : P.V, gi: Math.max(0, P.gi), texels: P.texels, bake };
}

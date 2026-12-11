// K1774 s2: the crossing-gap bake (GfGapTable) and the joint geometry it reads (gfJointArcs, gfJointClear), moved
// verbatim out of gf_look.ts (which re-exports all of it) so the gf build worker can bake the gap table beside the
// tables (gfGapBake, gf_build.ts gfKeysFor). This module imports nothing that draws: no pixi, so paint_math's arc
// reads (kCA, kLapOf, kRingArc, kArcOfCtrl) are copied below, line for line, and the worker bundle stays lean.
import type { KChain, KData } from "../paint_math";
import type { GfLookSource } from "./gf_look";
import { GF_TW } from "./gf_pack";

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

// paint_math.ts's GLSL twins kCA, kLapOf, kRingArc and kArcOfCtrl, copied (paint_math imports pixi through gap_mask)
function kCA(D: KData, c: KChain, i: number): number {
  return D.geom[(c.geom + 1 + (i >> 2)) * 4 + (i & 3)];
}
function kLapOf(fl: number, n: number, q = fl / n): number {
  const k = Math.floor(q);
  const r = fl - k * n;
  return r < 0 ? k - 1 : r >= n ? k + 1 : k;
}
function kRingArc(D: KData, c: KChain, x: number): number {
  const n = c.nCtrl;
  const fl = Math.floor(x);
  const lap = kLapOf(fl, n);
  const i0 = fl - n * lap;
  const a0 = kCA(D, c, i0);
  const a1 = i0 + 1 < n ? kCA(D, c, i0 + 1) : c.total;
  return a0 + (a1 - a0) * (x - fl);
}
function kArcOfCtrl(D: KData, c: KChain, x: number): number {
  const n = c.nCtrl;
  if (c.closed) {
    const a = kRingArc(D, c, x);
    return a >= c.total ? a - c.total : a;
  }
  const i = Math.max(0, Math.min(n - 1, Math.floor(x)));
  const a0 = kCA(D, c, i);
  const a1 = i + 1 < n ? kCA(D, c, i + 1) : c.total;
  return Math.min(c.total, a0 + (a1 - a0) * (x - i));
}

/** Whether chain ch takes a label colour (samples, a chain view, controls). */
export function lookValid(r: GfLookSource, ch: number): boolean {
  const sm = r.chainSamples[ch]; const c = r.kcv[ch];
  return !!sm && sm.count >= 1 && !!c && c.nCtrl >= 1;
}

/**
 * K1423 (24G): today's crossing-gap WINDOW for gf. Today's shader (gap_mask.ts gapKeepAt) cuts the under
 * thread only inside a window marched along it (ribbon/crossing_gaps.ts marchUnder, perp look): the window
 * ends where the centreline distance clears both half-widths + margin + fade, or fade / max(sin, 0.2) of arc
 * past the all-lanes exit (the eye-wall limit), capped by the room to the neighbouring passes (a twist twin
 * at half the gap); at its end the fade dissolves over the last half fade of arc (the window-end ramp).
 * lkGap had no window, so along an eye wall (centreline distance inside the fade band for the whole wall)
 * it cut the under thread end to end (seed5 ci248: gf amount 0.02 at today's 0.5 pixel). This bake marches
 * the same window per crossing on the sample polylines and stores, per kept under sample in the look
 * positions' layout, winM: the signed arc distance to the nearest window end (positive inside), the max
 * over the chain's crossings - gapKeepAt's m for the slot whose window ends soonest, which is the slot
 * lkGap's cut at that foot belongs to wherever an over pass is inside its fade band. lkGap applies today's
 * inWin and window-end fs to its cut. Not baked: the junction-clearance scales and protect (the measured
 * slots carry scales of 1), and the joint's own window cap (the junction lane, K1407).
 */
export interface GapSamples { positions: ArrayLike<number>; count: number; closed: boolean; total: number; arcPer: number }
export interface GfGapCrossing { overChain: number; overCtrl: number; underChain: number; underCtrl: number }
export interface GfGapSource extends GfLookSource {
  crossings: readonly GfGapCrossing[];
  fillHalf: number; margin: number; fade: number;
  /** K1458: each chain's fused-joint ctrls (the renderer's junctionArcCtrls) and their clearance (crossing_gaps.ts jointClear): today's joint window cap. */
  joints?: ReadonlyMap<number, readonly { ctrl: number }[]>;
  jointClear?: number;
  /**
   * K1584 s3: gf's own joint geometry (gfJointArcs: per chain, the fractional field-vertex index of each joint corner's
   * tangent point). Given, a crossing side's joint room runs to the nearest of these (less GAP_EXIT_PAD in s3; to the
   * tangent point itself, per border, since K1584 s4) and to the
   * nearest joint ctrl less a fill half-width, instead of to the joint ctrl less jointClear (the ribbon renderer's fillet
   * reach, 1.72 on link A, which held 123 of its sides at the clearance scales' floors, the tiny gap, with the joint's
   * outline still far off).
   */
  jointArcs?: ReadonlyMap<number, readonly number[]>;
  /**
   * K1584 s4: each jointArcs point's side of its chain (gfJointArcs' lats: +1 left, -1 right, 0 both). Given, the room
   * is per BORDER: a corner on the left limits only the left border's gap (link A_4 t84e: one border's close corner
   * cut the other's full gap to the tiny one), and the joint flags give way to per-border scales.
   */
  jointLats?: ReadonlyMap<number, readonly number[]>;
  /**
   * K1584 s7: each jointArcs point's corner's other chain (gfJointArcs' partners, same order). Given, a crossing's slots
   * from its nearest PAIR corner on (the corner's chains are the crossing's under and over, where the border turns into
   * the fillet that joins the two) carry GAP_FAR_OFF: the outline's far term is off there (the corner rule, K1595 Q4).
   */
  jointPartners?: ReadonlyMap<number, readonly number[]>;
  /**
   * K1584 s11: each jointArcs point's corner is a WEDGE (gfJointArcs' wedges, same order: 1 for a tight turn opening under
   * GAP_WEDGE_THETA, the shader's open form, else 0). A wedge corner sets no border's room (its window room stays): the
   * wedge's border bakes the ordinary gap, so past the corner list's reach (lkBall's tw 0) the wedge runs on open into
   * the ordinary gap instead of the narrowed one (A_5 k176: chain 59's border kept 0.45/0 there, a dark foot 10-12 px out).
   */
  jointWedges?: ReadonlyMap<number, readonly number[]>;
  /** K1482 s15: whether chain c's kept sample k (a field vertex) belongs to a fused joint's surface (eval.ts member(): a group, ramp > 0). */
  overMember?: (c: number, k: number) => boolean;
}
// crossing_gaps.ts's march constants, kept by value here (MARCH_STEP, GAP_EXIT_PAD, the uCap floors/reach).
export const GAP_MARCH_STEP = 0.07;
export const GAP_EXIT_PAD = 0.05;
const GAP_FAR = 64; // winM far outside any window
// K1458: the over range searched around the crossing (gapWindow's R), and how far past a window end the bake still names its over pass
const GAP_OVER_RANGE = 3.4;
const GAP_SLOT_OUT = 0.3;
/** K1584 s4: past a border's own gap end (its first clearing of the over's fill, margin and fade), one march step and
 *  the exit pad more before its cut closes (the march finds the clearing up to a step late). */
const GAP_END_PAD = GAP_MARCH_STEP + GAP_EXIT_PAD;
/** K1584 s5: crossing gaps carve into junction outlines (each border's gap runs whole to its own end, past its joint
 *  room); false restores stage 4's room-bounded border gaps (A/B probes only: env GF_S4ROOM=1 in Node). */
const GAP_CARVE = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.GF_S4ROOM !== "1";
const GAP_NOEND_ROOM = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.GF_NOENDROOM === "1";
// K1584 s12: a rule-K border that clears the over's margin keeps a clean gap (gapWindow); env GF_S12=0 turns it off for A/Bs
const GAP_S12 = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.GF_S12 !== "0";
/** K1584 s6: a ball (lkBall, ballScaleAt) scales the gap of its own chain's pixels whose foot lies within this much arc
 *  (world) of the corner's tangent point on that chain: past the ball's own reach, short of any other pass of the chain. */
export const GAP_BALL_ARC = 1.0;
/**
 * K1584 s10: the wedge's line (Levi, 2026-11-25, on stage 9's ranked ball sheets: balls #1 A_3 k63, #2 A_5 k176 and #3
 * A_6 k265 take the open wedge, #4 A_6 k331 on keep stage 8's). A tight turn whose opening angle (tables.ts kTheta,
 * packed as corner texel 5 .w = 1 + angle) is under this many radians opens its wedge (lkBall .y, ballOpenAt); every
 * tight turn still scales its gap by the distance from the ball's centre as stage 8 did. 45 degrees: k265 opens 44.87,
 * k331 45.18. (Stage 9 drew stage 5's gap past a line at 42.5; Levi wants stage 8's wedge on the loose side.)
 */
export const GAP_WEDGE_THETA = (45 * Math.PI) / 180;
/**
 * K1584 s10 (Levi: the tight wedge "should be wider at its outer side, where it leaves the ball: about the ordinary gap's
 * width there"): out to GAP_OPEN_FULL ball radii (fillet radius + W) from a tight wedge's centre, its own chain's gap
 * takes the ordinary border code (margin and fade 1; no closure, no far-off flag), blending back to the slot's own code
 * by GAP_OPEN_END radii (smoothstep). The s7 corner rule's narrow codes made stage 8's wedge a 1 px slit.
 */
export const GAP_OPEN_FULL = 2.0;
export const GAP_OPEN_END = 3.0;
/**
 * K1584 s7 corner rule: a bit above the right border code (codes stop at 1023), set on a slot whose outline far term is
 * off. x = over chain + (code + GAP_FAR_OFF) / 4096 keeps x's fraction under 0.5, so the chain still reads int(x + 0.5).
 */
export const GAP_FAR_OFF = 1024;
/**
 * K1604 s14 (Levi, 2026-11-28, on stage 11's feathers: row 11 "the fade ends abruptly, it'd be nice if it tapered or
 * ended more gradually"): an inherited over's far term (lkGap) cuts where that over lies above the pixel, a hard depth
 * gate (z > key + zt) that drew a straight edge across the fade where O's depth tent crosses it. Past the gate it now
 * tapers: the cut is scaled by how near (arc along O, out to GAP_INH_TAPER_ARC) O comes back above the pixel's key
 * (lkInhRz's search, GAP_INH_TAPER_STEPS steps each way), and by how little it lies below it (out to
 * GAP_INH_TAPER_DEPTH; deeper, no cut, as before). Above the gate nothing changes (row 9's look).
 */
export const GAP_INH_TAPER_ARC = 0.4;
export const GAP_INH_TAPER_DEPTH = 0.2;
export const GAP_INH_TAPER_STEPS = 4;
/**
 * K1656 s1 (candidate): the NAMED inherited over (lkGap's j loop, iN branch) had only the hard depth gate pkey > key + zt,
 * so where O's depth crosses the pixel's key along E's border the named cut switched from none to full within a pixel
 * (A_5 (1938,1080): gate margin -0.04 to +0.02 across one 2 px block, window 0.59 open, ink 0.98 -> 0.50). Past the gate
 * the named cut now eases in: scaled by ss(0, GAP_INH_NAMED_EASE, the arc along O from its near point to where O falls
 * back to the key), searched in GAP_INH_TAPER_STEPS steps each way (lkInhRzOn). Only ever less cut than master.
 * Only on windows without the taper flag (iTp 0): on a flagged window (A_5 (1232,380)) the ease greyed a corner's gap.
 */
export const GAP_INH_NAMED_EASE = 0.3;
/**
 * K1584 s8: how far (world, both as a distance and as arc along the under) the over's tangent point of a pair corner
 * may lie from the under's to count as the same corner's, and be projected onto the under (its fillet start there).
 */
const GAP_FILLET_REACH = 1.5;

type BallCorners = { nK: number; kTight?: ArrayLike<number>; kTheta: ArrayLike<number>; kCa: ArrayLike<number>; kCb: ArrayLike<number>; kSa: ArrayLike<number>; kSb: ArrayLike<number>; kCx: ArrayLike<number>; kCy: ArrayLike<number>; kR: ArrayLike<number> };
/**
 * K1584 s6: lkBall's CPU twin (its .x). The scale on the gap's margin and fade at (px, py) for a pixel labelled (c, arc):
 * the least |p - centre| / (fillet radius + W) over the tight-turn corners (kTight) in `ks` (default: every corner) that
 * have c as a chain with arc within GAP_BALL_ARC of that chain's tangent point; 1 when none does. Every tight turn, at any
 * angle (K1584 s10: the loose side of the line draws stage 8's wedge again; the line picks the wedge's form, ballOpenAt).
 */
export function ballScaleAt(T: BallCorners, W: number, c: number, arc: number, px: number, py: number, ks?: Iterable<number>): number {
  return ballAt(T, W, c, arc, px, py, ks).s;
}
/**
 * K1584 s10: lkBall's .y twin, the open form's weight at (px, py): for a tight turn opening under GAP_WEDGE_THETA (the
 * packed float 1 + kTheta against fround(1 + line), as the shader reads it) that has c as a chain near its tangent point,
 * 1 - smoothstep(GAP_OPEN_FULL, GAP_OPEN_END, r) at r = |p - centre| / (fillet radius + W); the most over such turns, 0
 * when none. Where it is 1 lkGap draws the ordinary border code (no closure, no far-off flag); between, it blends.
 */
export function ballOpenAt(T: BallCorners, W: number, c: number, arc: number, px: number, py: number, ks?: Iterable<number>): number {
  return ballAt(T, W, c, arc, px, py, ks).open;
}
function ballAt(T: BallCorners, W: number, c: number, arc: number, px: number, py: number, ks?: Iterable<number>): { s: number; open: number } {
  let s = 1; let open = 0;
  if (!T.kTight) return { s, open };
  const list = ks ?? Array.from({ length: T.nK }, (_, k) => k);
  const line = Math.fround(1 + GAP_WEDGE_THETA);
  for (const k of list) {
    if (T.kTight[k] !== 1) continue;
    const onA = T.kCa[k] === c && Math.abs(arc - T.kSa[k]) < GAP_BALL_ARC;
    const onB = T.kCb[k] === c && Math.abs(arc - T.kSb[k]) < GAP_BALL_ARC;
    if (!onA && !onB) continue;
    const r = Math.sqrt((px - T.kCx[k]) ** 2 + (py - T.kCy[k]) ** 2) / Math.max(T.kR[k] + W, 1e-6);
    s = Math.min(s, r);
    if (Math.fround(1 + T.kTheta[k]) < line) {
      const u = clamp01((r - GAP_OPEN_FULL) / (GAP_OPEN_END - GAP_OPEN_FULL));
      open = Math.max(open, 1 - u * u * (3 - 2 * u));
    }
  }
  return { s: clamp01(s), open };
}

/** K1584 s6: lkCut's CPU twin (the window terms left out: inside a window, wm large): the cut at distance d from the over
 *  centreline for half-width h, gap margin and fade, the side's scales (scM, scF) and the ball's scale bs. */
export function gapCutAt(d: number, h: number, margin: number, fade: number, sinT: number, aa: number, scM: number, scF: number, bs: number): number {
  const pxw = 2 * aa;
  const inner = (() => { const t = clamp01((d - (h - aa)) / (2 * aa)); return t * t * (3 - 2 * t); })();
  const b = scM > 0 ? bs : 1;
  const fw = Math.max(fade * scF * b * Math.max(sinT, 0.2), pxw);
  const e = d - h - margin * scM * b;
  const k = clamp01((e + 0.5 * pxw) / Math.max(fw, pxw));
  return (1 - k * k * (3 - 2 * k)) * inner;
}

// K1654 s1: gapWindow's scratch (the over polyline and its chunk boxes)
const gwS = {
  ox: new Float64Array(0), oy: new Float64Array(0), oa: new Float64Array(0),
  cX0: new Float64Array(0), cX1: new Float64Array(0), cY0: new Float64Array(0), cY1: new Float64Array(0),
};
export function gapPointAt(S: GapSamples, arc: number, o: { x: number; y: number }): void {
  const a = S.closed ? ((arc % S.total) + S.total) % S.total : Math.max(0, Math.min(S.total, arc));
  const fi = Math.max(0, Math.min(S.closed ? S.count : S.count - 1, a / S.arcPer));
  // K1643 s13: fi lies in [0, count] (closed) or [0, count - 1], so the two `% count` were a wrap at count alone
  const fl = Math.floor(fi), n = S.count;
  const i0 = fl < n ? fl : fl - n;
  const i1 = S.closed ? (i0 + 1 < n ? i0 + 1 : 0) : Math.min(i0 + 1, n - 1);
  const u = fi - fl;
  const P = S.positions;
  o.x = P[i0 * 2] + (P[i1 * 2] - P[i0 * 2]) * u;
  o.y = P[i0 * 2 + 1] + (P[i1 * 2 + 1] - P[i0 * 2 + 1]) * u;
}

/**
 * One crossing's window along the under thread (marchUnder's perp branch on the sample polylines):
 * [winNeg, winPos] of arc from the under centre. capNeg/capPos bound the march (the caller's neighbour
 * caps); a side whose distance never clears runs to its cap, as the solve's does.
 */
export function gapWindow(su: GapSamples, so: GapSamples, uC: number, oC: number, fillHalf: number, margin: number, fade: number, capNeg: number, capPos: number, roomNeg = 1e6, roomPos = 1e6, oNeg = GAP_OVER_RANGE, oPos = GAP_OVER_RANGE, selfEx = 0, bRooms?: readonly number[], bPairs?: readonly number[]): number[] {
  // the over polyline's reach around the crossing (the march's caps stay inside it). K1460 s3: a self
  // crossing's over range stops at the split (today's oCapNeg / oCapPos), and a point within selfEx of
  // the under point's own arc is no over pass (today's polyDist exclusion): without both, the polyline
  // held the under pass itself, the distance never cleared and the window ran to its cap around a kink loop.
  const stepO = Math.max(1, Math.round(0.1 / so.arcPer)) * so.arcPer; // today's coarse march spacing
  const nO = Math.max(2, Math.round((oNeg + oPos) / stepO) + 1);
  // K1654 s1: the polyline and chunk arrays are module scratch, grown on demand (one call at a time; every
  // read stays below nO / nChunk, which this call writes first), not seven arrays per crossing
  if (gwS.ox.length < nO) { const n = Math.max(nO, 2 * gwS.ox.length); gwS.ox = new Float64Array(n); gwS.oy = new Float64Array(n); gwS.oa = new Float64Array(n); }
  const ox = gwS.ox, oy = gwS.oy, oa = gwS.oa;
  const pt = { x: 0, y: 0 }, p0 = { x: 0, y: 0 }, p1 = { x: 0, y: 0 };
  for (let i = 0; i < nO; i++) { oa[i] = oC - oNeg + i * stepO; gapPointAt(so, oa[i], pt); ox[i] = pt.x; oy[i] = pt.y; }
  // K1643 s3: the over window chunked once per crossing into AABBs of 8 segments. dAt skips a chunk
  // whose lower bound is not below the best so far for every point it serves (the centre, and both
  // borders when wantB): no segment in it can beat that best under the strict < below, so the minimum
  // and the first index are unchanged. The 1e-6 growth covers rounding (forces.ts' reject likewise).
  const nSeg = nO - 1, nChunk = Math.max(1, Math.ceil(nSeg / 8));
  if (gwS.cX0.length < nChunk) {
    const n = Math.max(nChunk, 2 * gwS.cX0.length);
    gwS.cX0 = new Float64Array(n); gwS.cX1 = new Float64Array(n); gwS.cY0 = new Float64Array(n); gwS.cY1 = new Float64Array(n);
  }
  const cX0 = gwS.cX0, cX1 = gwS.cX1, cY0 = gwS.cY0, cY1 = gwS.cY1;
  for (let c = 0; c < nChunk; c++) {
    const s0 = c * 8, s1 = Math.min(s0 + 8, nSeg);
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    for (let i = s0; i <= s1; i++) { mnx = Math.min(mnx, ox[i]); mxx = Math.max(mxx, ox[i]); mny = Math.min(mny, oy[i]); mxy = Math.max(mxy, oy[i]); }
    cX0[c] = mnx - 1e-6; cX1[c] = mxx + 1e-6; cY0[c] = mny - 1e-6; cY1[c] = mxy + 1e-6;
  }
  const per = so.closed ? so.total : 0;
  const near = (a: number, arcU: number): boolean => {
    let da = a - arcU;
    if (per > 0) da -= per * Math.floor(da / per + 0.5);
    return Math.abs(da) < selfEx;
  };
  // K1584 s4: with per-border rooms, each border's own distance to the over polyline (its point fillHalf off the
  // centreline, +1 left / -1 right of the under tangent): an oblique crossing's two borders clear the over at
  // different arcs, so each border's scales are measured on its own clearing
  const bD = [0, 0];
  // K1643 s3: dAt's result through this scratch (centre distance, its nearest segment), not a { d, sin } per call.
  // K1643 s13: dAt measures only the points asked for (wC centre, wL left, wR right border), and with `lazy` it first
  // bounds each asked point's distance from above by its distance to the segment that was nearest last time (the same
  // d2 arithmetic as the scan, so the scan's minimum is never above it; 1e-9 relative spare): when every bound is
  // below its level (lC, lL, lR: the least level a caller still waits for that point to reach) nothing can fire there,
  // and dAt returns false without scanning. A true return means dD / dBi / bD hold the scan's exact results.
  let dD = 0, dBi = 0, hint = Math.min(nChunk - 1, Math.max(0, Math.floor(oNeg / stepO) >> 3));
  let lastC = -1, lastL = -1, lastR = -1;
  const ub = (px: number, py: number, i: number, arcU: number): number => {
    if (i < 0 || (selfEx > 0 && (near(oa[i], arcU) || near(oa[i + 1], arcU)))) return Infinity;
    const ax = ox[i], ay = oy[i], dx = ox[i + 1] - ax, dy = oy[i + 1] - ay;
    const l2 = dx * dx + dy * dy;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    const ex = px - ax - dx * u, ey = py - ay - dy * u;
    return Math.sqrt(ex * ex + ey * ey) * (1 + 1e-9);
  };
  // the under's tangent sine against the over's segment bi there (only where `all` fires: allSin)
  const sinAt = (arcU: number, bi: number): number => {
    gapPointAt(su, arcU - su.arcPer, p0); gapPointAt(su, arcU + su.arcPer, p1);
    let tux = p1.x - p0.x, tuy = p1.y - p0.y;
    const lu = Math.hypot(tux, tuy) || 1; tux /= lu; tuy /= lu;
    const oi = Math.max(0, Math.min(nO - 2, bi));
    let tox = ox[oi + 1] - ox[oi], toy = oy[oi + 1] - oy[oi];
    const lo = Math.hypot(tox, toy) || 1; tox /= lo; toy /= lo;
    return Math.abs(tux * toy - tuy * tox);
  };
  const dAt = (arcU: number, wC: boolean, wL: boolean, wR: boolean, lazy: boolean, lC: number, lL: number, lR: number): boolean => {
    gapPointAt(su, arcU, pt);
    let lx = 0, ly = 0, rx = 0, ry = 0;
    if (wL || wR) {
      gapPointAt(su, arcU - su.arcPer, p0); gapPointAt(su, arcU + su.arcPer, p1);
      let tux = p1.x - p0.x, tuy = p1.y - p0.y;
      const lu = Math.hypot(tux, tuy) || 1; tux /= lu; tuy /= lu;
      lx = pt.x - tuy * fillHalf; ly = pt.y + tux * fillHalf; rx = pt.x + tuy * fillHalf; ry = pt.y - tux * fillHalf;
    }
    if (lazy && !(wC && !(ub(pt.x, pt.y, lastC, arcU) < lC)) && !(wL && !(ub(lx, ly, lastL, arcU) < lL)) && !(wR && !(ub(rx, ry, lastR, arcU) < lR))) return false;
    let bd = Infinity, bi = 0, bl = Infinity, br = Infinity, blI = -1, brI = -1;
    // K1654 s1: chunks visited from the last call's nearest outward (hint, hint - 1, hint + 1, ...; the march moves a
    // little per call), so the chunks before the nearest skip too. The centre's result is the full scan's: the least
    // d2 and, among equal d2, the least segment index. Hence the update takes an equal d2 at a lower index, and a
    // chunk skips only when every segment in it is above (bd, bi) in that order: its bound above bd, or equal to bd
    // with its first index past bi. bl and br are plain minima, order-free, so their >= skip stands as it was.
    // Each point (centre, left, right) scans only the chunks it needs: a skipped point's result cannot move there.
    const h = hint;
    for (let q = 0; q < 2 * nChunk - 1; q++) {
      const c = (q & 1) !== 0 ? h - ((q + 1) >> 1) : h + (q >> 1);
      if (c < 0 || c >= nChunk) continue;
      const dxC = pt.x < cX0[c] ? cX0[c] - pt.x : pt.x > cX1[c] ? pt.x - cX1[c] : 0;
      const dyC = pt.y < cY0[c] ? cY0[c] - pt.y : pt.y > cY1[c] ? pt.y - cY1[c] : 0;
      const lb = dxC * dxC + dyC * dyC;
      const needC = wC && !(lb > bd || (lb === bd && c * 8 > bi));
      let needL = false, needR = false;
      if (wL) {
        const dxL = lx < cX0[c] ? cX0[c] - lx : lx > cX1[c] ? lx - cX1[c] : 0;
        const dyL = ly < cY0[c] ? cY0[c] - ly : ly > cY1[c] ? ly - cY1[c] : 0;
        needL = !(dxL * dxL + dyL * dyL >= bl);
      }
      if (wR) {
        const dxR = rx < cX0[c] ? cX0[c] - rx : rx > cX1[c] ? rx - cX1[c] : 0;
        const dyR = ry < cY0[c] ? cY0[c] - ry : ry > cY1[c] ? ry - cY1[c] : 0;
        needR = !(dxR * dxR + dyR * dyR >= br);
      }
      if (!needC && !needL && !needR) continue;
      const s1 = Math.min(c * 8 + 8, nSeg);
      for (let i = c * 8; i < s1; i++) {
        if (selfEx > 0 && (near(oa[i], arcU) || near(oa[i + 1], arcU))) continue;
        const ax = ox[i], ay = oy[i], dx = ox[i + 1] - ax, dy = oy[i + 1] - ay;
        const l2 = dx * dx + dy * dy;
        if (needC) {
          const u = l2 > 0 ? Math.max(0, Math.min(1, ((pt.x - ax) * dx + (pt.y - ay) * dy) / l2)) : 0;
          const ex = pt.x - ax - dx * u, ey = pt.y - ay - dy * u, d2 = ex * ex + ey * ey;
          if (d2 < bd || (d2 === bd && i < bi)) { bd = d2; bi = i; }
        }
        if (needL) {
          const ul = l2 > 0 ? Math.max(0, Math.min(1, ((lx - ax) * dx + (ly - ay) * dy) / l2)) : 0;
          const elx = lx - ax - dx * ul, ely = ly - ay - dy * ul;
          const v = elx * elx + ely * ely;
          if (v < bl) blI = i;
          bl = Math.min(bl, v);
        }
        if (needR) {
          const ur = l2 > 0 ? Math.max(0, Math.min(1, ((rx - ax) * dx + (ry - ay) * dy) / l2)) : 0;
          const erx = rx - ax - dx * ur, ery = ry - ay - dy * ur;
          const v = erx * erx + ery * ery;
          if (v < br) brI = i;
          br = Math.min(br, v);
        }
      }
    }
    if (wL) { bD[0] = Math.sqrt(bl); lastL = blI; }
    if (wR) { bD[1] = Math.sqrt(br); lastR = brI; }
    if (wC) { dD = Math.sqrt(bd); dBi = bi; hint = bi >> 3; lastC = bd < Infinity ? bi : -1; }
    return true;
  };
  // [winNeg, winPos, side scales (4), per-border scales (8), per-border cut ends (4: K1584 s4, 1e6 = none)]
  const sc6: number[] = [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1e6, 1e6, 1e6, 1e6];
  const march = (dir: number, cap: number, room: number): number => {
    const allD = 2 * fillHalf + margin, exitD = allD + fade;
    let all = Number.NaN, allSin = 1, win = Number.NaN, prevS = 0, prevD = Number.NaN, sil = Number.NaN, cut = Number.NaN;
    // K1584 s4: per border (left, right) when either border's room is near: where it clears the over's fill and its margin
    const rB = bRooms ? (dir > 0 ? [bRooms[2], bRooms[3]] : [bRooms[0], bRooms[1]]) : null;
    // K1584 s12: per border, the off of its pair corner (a joint corner with this crossing's over; the bake's pairB)
    const pB = bPairs ? (dir > 0 ? [bPairs[2], bPairs[3]] : [bPairs[0], bPairs[1]]) : null;
    const wantB = rB !== null && Math.min(rB[0], rB[1]) < 1e5;
    const silB = [Number.NaN, Number.NaN], cutB = [Number.NaN, Number.NaN], prevB = [Number.NaN, Number.NaN];
    // K1584 s4: where each border first clears the over's fill, margin and fade: the end of its own gap. Past it the
    // window may run on (the over, a joint member too, comes back within reach on the way into the joint: A_c j104,
    // or the over's end cap: A_c x111 by t48e); a cut there takes the joint's outline or leaves a sliver.
    const endB = [Number.NaN, Number.NaN];
    // K1643 s13: a step where no distance can reach a level it waits for is skipped (dAt's bound; only the angle exit
    // and the cap can end the window there), and a step that fires after a skipped one measures that one first, so
    // every crossing interpolates from the same two measurements as before. A border whose sil, cut and end are all set
    // is read no more, so it is no longer measured.
    let lazyPrev = false;
    for (let s = 0; ; s += GAP_MARCH_STEP) {
      const sc = Math.min(s, cap);
      const wL = wantB && (Number.isNaN(silB[0]) || Number.isNaN(cutB[0]) || Number.isNaN(endB[0]));
      const wR = wantB && (Number.isNaN(silB[1]) || Number.isNaN(cutB[1]) || Number.isNaN(endB[1]));
      const lC = Math.min(Number.isNaN(sil) ? fillHalf : Infinity, Number.isNaN(cut) ? fillHalf + margin : Infinity, Number.isNaN(all) ? allD : Infinity, exitD);
      const lL = wL ? Math.min(Number.isNaN(silB[0]) ? fillHalf : Infinity, Number.isNaN(cutB[0]) ? fillHalf + margin : Infinity, Number.isNaN(endB[0]) ? fillHalf + margin + fade : Infinity) : 0;
      const lR = wR ? Math.min(Number.isNaN(silB[1]) ? fillHalf : Infinity, Number.isNaN(cutB[1]) ? fillHalf + margin : Infinity, Number.isNaN(endB[1]) ? fillHalf + margin + fade : Infinity) : 0;
      if (!dAt(uC + dir * sc, true, wL, wR, true, lC, lL, lR)) {
        if (Number.isNaN(win) && !Number.isNaN(all) && sc >= all + fade / Math.max(allSin, 0.2) + GAP_MARCH_STEP) win = Math.min(cap, sc + GAP_EXIT_PAD);
        if (!Number.isNaN(win) || sc >= cap) break;
        prevS = sc; lazyPrev = true;
        continue;
      }
      const d = dD, bi = dBi, d0 = bD[0], d1 = bD[1];
      if (lazyPrev) {
        lazyPrev = false;
        const fires = (Number.isNaN(sil) && d >= fillHalf) || (Number.isNaN(cut) && d >= fillHalf + margin) || (Number.isNaN(all) && d >= allD) || (Number.isNaN(win) && d >= exitD)
          || (wL && ((Number.isNaN(silB[0]) && d0 >= fillHalf) || (Number.isNaN(cutB[0]) && d0 >= fillHalf + margin) || (Number.isNaN(endB[0]) && d0 >= fillHalf + margin + fade)))
          || (wR && ((Number.isNaN(silB[1]) && d1 >= fillHalf) || (Number.isNaN(cutB[1]) && d1 >= fillHalf + margin) || (Number.isNaN(endB[1]) && d1 >= fillHalf + margin + fade)));
        if (fires) {
          dAt(uC + dir * prevS, true, wL, wR, false, 0, 0, 0);
          prevD = dD; if (wL) prevB[0] = bD[0]; if (wR) prevB[1] = bD[1];
        }
      }
      const cross = (lvl: number): number => Number.isNaN(prevD) || d === prevD ? sc : prevS + (sc - prevS) * ((lvl - prevD) / (d - prevD));
      if (Number.isNaN(sil) && d >= fillHalf) sil = cross(fillHalf);
      if (Number.isNaN(cut) && d >= fillHalf + margin) cut = cross(fillHalf + margin);
      if (wantB) for (let b = 0; b < 2; b++) {
        if (!(b === 0 ? wL : wR)) continue;
        const db = b === 0 ? d0 : d1, pb = prevB[b];
        const crossB = (lvl: number): number => Number.isNaN(pb) || db === pb ? sc : prevS + (sc - prevS) * ((lvl - pb) / (db - pb));
        if (Number.isNaN(silB[b]) && db >= fillHalf) silB[b] = crossB(fillHalf);
        if (Number.isNaN(cutB[b]) && db >= fillHalf + margin) cutB[b] = crossB(fillHalf + margin);
        if (Number.isNaN(endB[b]) && db >= fillHalf + margin + fade) endB[b] = crossB(fillHalf + margin + fade);
        prevB[b] = db;
      }
      if (Number.isNaN(all) && d >= allD) { all = cross(allD); allSin = sinAt(uC + dir * sc, bi); }
      if (Number.isNaN(win) && d >= exitD) win = Math.min(cap, cross(exitD) + GAP_MARCH_STEP + GAP_EXIT_PAD);
      if (Number.isNaN(win) && !Number.isNaN(all) && sc >= all + fade / Math.max(allSin, 0.2) + GAP_MARCH_STEP) win = Math.min(cap, sc + GAP_EXIT_PAD);
      if (!Number.isNaN(win) || sc >= cap) break;
      prevD = d; prevS = sc;
    }
    const w = Number.isNaN(win) ? cap : win;
    // K1584 s4: each border's scales from its own room and clearing, with no floor: the gap shrinks to what fits before
    // the joint corner's tangent point on that border (where its outline turns into the joint's), and runs whole when
    // the room holds it. Nothing fits (the corner sits at the over's outline) gives 0, 0.
    // K1584 s5 (Levi: "we need to add support for having gaps carve into junctions"): a border's gap no longer yields
    // to its joint room. It keeps its full margin and fade and runs to its own end (endB), carving into the junction's
    // outline where the joint's corner sits at the over's edge. carveB keeps stage 4's room scales for A/Bs only.
    // K1584 s7 rule K (K1601, Levi on three loop tips: "an extra gap in the middle of a sharply turning border that isn't
    // actually at a crossing"): a border with no end of its own (it never clears the over's fill, margin and fade) whose
    // joint room lies past its own gap (its cut, else its fill exit, + fade + GAP_END_PAD) keeps stage 4's room scales and
    // stops at its room: past that room the border runs on round the loop's turn, which is no longer this crossing's.
    const keepK = [false, false];
    if (wantB && rB) for (let b = 0; b < 2; b++) {
      const rm = rB[b];
      if (!Number.isNaN(endB[b])) sc6[14 + (dir > 0 ? 2 : 0) + b] = endB[b];
      const g0 = Number.isNaN(cutB[b]) ? silB[b] : cutB[b];
      keepK[b] = GAP_CARVE && Number.isNaN(endB[b]) && rm < 1e5 && !Number.isNaN(g0) && rm >= g0 + fade + GAP_END_PAD;
      // K1584 s12 (Levi on A_3's small hook, k148): a rule-K border whose room is its PAIR corner (pB <= rm: a joint
      // corner with this crossing's over) and that clears the over's fill and margin (cutB) but never the fade's end
      // all the way to that room runs on beside the over into a joint with it; the room's scales left its fade
      // unfinished along the whole run (a gray smudge) and ended the cut square at the room (a dark triangle at the
      // joint). It keeps a clean gap instead: the full margin, no fade (a crisp cut on the level line, an angled end on
      // the over's outline), ending at its margin's edge. A border whose room is another corner (K1601's loop tips), or
      // that clears the fade before its room, keeps rule K.
      let clean = false;
      if (GAP_S12 && keepK[b] && !Number.isNaN(cutB[b]) && pB !== null && pB[b] <= rm) {
        clean = true;
        const lv = fillHalf + margin + fade;
        for (let s = cutB[b]; s <= rm && clean; s += GAP_MARCH_STEP) {
          if (dAt(uC + dir * Math.min(s, cap), false, b === 0, b === 1, true, 0, lv, lv) && bD[b] >= fillHalf + margin + fade) clean = false;
        }
      }
      if (clean) {
        const o = 6 + (dir > 0 ? 4 : 0) + 2 * b;
        sc6[o] = 1; sc6[o + 1] = 0;
        sc6[14 + (dir > 0 ? 2 : 0) + b] = cutB[b];
        continue;
      }
      // its end is the room (codeAt adds the pad back)
      if (keepK[b]) sc6[14 + (dir > 0 ? 2 : 0) + b] = Math.max(0, rm - GAP_END_PAD);
      if ((GAP_CARVE && !keepK[b]) || !(rm < 1e5)) continue;
      const ct = Math.min(Number.isNaN(cutB[b]) ? w : cutB[b], w), sl = Math.min(Number.isNaN(silB[b]) ? ct : silB[b], ct);
      const mArc = Math.max(ct - sl, 1e-6);
      const ms = Math.min(1, Math.max(0, (rm - sl) / mArc));
      const o = 6 + (dir > 0 ? 4 : 0) + 2 * b;
      sc6[o] = ms;
      sc6[o + 1] = fade > 0 ? Math.min(1, Math.max(0, (rm - (sl + mArc * ms)) / fade)) : 1;
    }
    // K1458: crossing_gaps.ts clearScales: near a fused joint the side's margin (floor 0.5) and then its fade
    // (floor 0.45) shrink by the shortfall only
    if (room < 1e5) {
      const ct = Math.min(Number.isNaN(cut) ? w : cut, w), sl = Math.min(Number.isNaN(sil) ? ct : sil, ct);
      const mArc = Math.max(ct - sl, 1e-6);
      const ms = Math.min(1, Math.max(0.5, (room - sl) / mArc));
      sc6[dir > 0 ? 4 : 2] = ms;
      if (fade > 0) sc6[dir > 0 ? 5 : 3] = Math.min(1, Math.max(0.45, (room - (sl + mArc * ms)) / fade));
    }
    // K1458: crossing_gaps.ts's K1218 S3 joint window cap (perp): once every lane is out, the window ends at the joint's room
    // K1476: the lanes never clear (two arms of one joint crossing just before it, then riding side by side
    // into it): there is no all-lanes exit to protect, and today's ribbon is handed to the fan inside the
    // joint's room, so the window ends at the room instead of running to its cap along the fan's arms.
    // K1584 s5: with per-border ends, a cleared window runs whole: each border's cut stops at its own end (endB), so the
    // room no longer caps it (the cap ended the far border's cut short of its gap, a closed side by a joint).
    if (GAP_CARVE && rB) {
      // K1584 s7 rule K: on a side with a rule-K border the window runs to the longest of those borders' rooms, the
      // other borders' own ends + GAP_END_PAD (a no-end border with a cut: w, as K1476 has it) and all + GAP_EXIT_PAD
      // (stage 5 stretched it to the cap, round the loop's turn); a side without one is untouched
      if (keepK[0] || keepK[1]) {
        let kw = 0, ke = Number.isNaN(all) ? 0 : all + GAP_EXIT_PAD;
        for (let b = 0; b < 2; b++) {
          if (keepK[b]) { kw = Math.max(kw, rB[b]); continue; }
          const r = !Number.isNaN(endB[b]) ? endB[b] + GAP_END_PAD : !Number.isNaN(cutB[b]) ? w : Number.NaN;
          if (!Number.isNaN(r)) ke = Math.max(ke, r);
        }
        return Math.min(w, Math.max(kw, ke));
      }
      if (!Number.isNaN(all)) return w;
      // K1476's case with a border that clears past the room (the centreline never clears within the cap: A_3 x166, x303,
      // x317, each beside a joint): the window runs to the last border's own end, each border's cut stopping at its own
      // end; a border with no end of its own keeps the room as its end (stage 4's window, no riding cut along the arm)
      // (a border that clears the over's fill and margin but not its fade within the cap reaches the cap: A_5 x127, x146)
      let e = Number.NaN;
      for (let b = 0; b < 2; b++) {
        const r = !Number.isNaN(endB[b]) ? endB[b] : !Number.isNaN(cutB[b]) ? w : Number.NaN;
        if (!Number.isNaN(r)) e = Number.isNaN(e) ? r : Math.max(e, r);
      }
      if (!Number.isNaN(e) && e + GAP_END_PAD > room) {
        if (GAP_NOEND_ROOM) for (let b = 0; b < 2; b++) if (Number.isNaN(endB[b])) sc6[14 + (dir > 0 ? 2 : 0) + b] = Math.max(0, room - GAP_END_PAD);
        return Math.min(w, e + GAP_END_PAD);
      }
    }
    return Number.isNaN(all) ? Math.min(w, room) : Math.min(w, Math.max(room, all + GAP_EXIT_PAD));
  };
  sc6[0] = march(-1, capNeg, roomNeg); sc6[1] = march(1, capPos, roomPos);
  return sc6;
}

/** K1482 s15: the joint flag's outline point, past the fill edge (scene units). */
const GAP_JOINT_OB = 0.04;
/** K1482 s15: the over arc around the crossing (each way) whose samples the joint flag reads. */
const GAP_JOINT_RA = 1.5;
/** K1584 s1: the under arc from a slot within which a member under sample keeps s18's flag on it. */
const GAP_JOINT_UA = 0.1;
/**
 * K1482 s15: the bake's joint flag for each slot a crossing wins (ks: the slots' under sample indices on su; km: the
 * over chain's kept index of each over sample). GfGapTable writes it into the slot's y fraction (over chain + 0.125 * bits) and lkGap reads it: per side
 * of the under thread (bit 1: left of its tangent at the slot, bit 2: right), whether the crossing's cut of that
 * side's OUTLINE takes stage 13's c1 reach (no margin, 0.3 of the fade). It does when, at the outline point beside
 * the slot's under sample (fillHalf + GAP_JOINT_OB off its centreline), the nearest over sample within GAP_JOINT_RA
 * of the crossing is a member of a fused joint's surface (mem: eval.ts member(), a group with ramp > 0) within the
 * cut's reach (fillHalf + margin + fade), and no non-member over sample lies within a fill half-width (s17: or the
 * side's outline point is nearer the member surface and within reach, on a run of slots holding a side so flagged). c1 decided
 * per piece at each pixel; deciding per slot side keeps its closed joint lines without its flip specks (link A: its
 * 15 better sites, no new speck; docs/design/K1482_s15_slot_flag.md, .claude/probes/K1482/out/s15).
 * s18 (un: the under chain and its kept indices): a side is also flagged when a member sample of the UNDER chain within
 * GAP_JOINT_RA (arc) of a slot lies within the cut's reach of its outline point: the crossing sits on an arm of a fused
 * joint, so the full cut's ending erased the arm's outline where it meets the joint's (link A j22/j88/t80s/t65s/t70s/t81s).
 */
export function gapJointFlags(mem: (c: number, k: number) => boolean, c: number, so: GapSamples, oC: number, km: ArrayLike<number>, ks: readonly number[], su: GapSamples, sc: { fh: number; mg: number; fd: number }, un?: { c: number; km: ArrayLike<number>; tight?: readonly boolean[] }): number[] {
  const out = new Array<number>(ks.length).fill(0);
  const pt = { x: 0, y: 0 };
  const mx: number[] = [], my: number[] = [], nx: number[] = [], ny: number[] = [];
  for (let q = Math.round((oC - GAP_JOINT_RA) / so.arcPer); q <= Math.round((oC + GAP_JOINT_RA) / so.arcPer); q++) {
    let k = q;
    if (so.closed) k = ((k % so.count) + so.count) % so.count; else if (k < 0 || k >= so.count) continue;
    gapPointAt(so, k * so.arcPer, pt);
    if (mem(c, km[k])) { mx.push(pt.x); my.push(pt.y); } else { nx.push(pt.x); ny.push(pt.y); }
  }
  const ux: number[] = [], uy: number[] = [], um = new Set<number>();
  if (un) {
    const R = Math.round(GAP_JOINT_RA / su.arcPer), seen = new Set<number>();
    for (const k0 of ks) for (let q = k0 - R; q <= k0 + R; q++) {
      let k = q;
      if (su.closed) k = ((k % su.count) + su.count) % su.count; else if (k < 0 || k >= su.count) continue;
      if (seen.has(k)) continue;
      seen.add(k);
      if (mem(un.c, un.km[k])) { ux.push(su.positions[2 * k]); uy.push(su.positions[2 * k + 1]); um.add(k); }
    }
  }
  if (!mx.length && !ux.length) return out;
  const reach2 = (sc.fh + sc.mg + sc.fd) ** 2, off = sc.fh + GAP_JOINT_OB, nn2 = sc.fh * sc.fh, uxy = su.positions;
  const last = su.count - 1;
  const near = new Array<number>(ks.length).fill(0), RU = Math.round(GAP_JOINT_UA / su.arcPer);
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i];
    const ka = su.closed ? (k + last) % su.count : Math.max(0, k - 1), kb = su.closed ? (k + 1) % su.count : Math.min(last, k + 1);
    let tx = uxy[2 * kb] - uxy[2 * ka], ty = uxy[2 * kb + 1] - uxy[2 * ka + 1];
    const tl = Math.sqrt(tx * tx + ty * ty) || 1; tx /= tl; ty /= tl;
    let bits = 0, nb = 0;
    // K1584 s1: s18's under rule holds only on slots at the joint itself (a member under sample within GAP_JOINT_UA of
    // arc). It used to hold on every slot within the cut's reach of a member sample, which took the gap from the
    // crossing's own exit too wherever a joint lay within about 1 of it (link A: 263 of its 1,400 border exits).
    // K1584 s3: and not on a slot inside its side's joint room when that side has room for the full gap (un.tight false:
    // the crossing's own exit, whose full gap ends before the joint's outline starts); slots past the room keep it.
    let uNear = false;
    if (!un?.tight || un.tight[i]) for (let q = k - RU; q <= k + RU && !uNear; q++) uNear = um.has(su.closed ? ((q % su.count) + su.count) % su.count : q);
    for (const [sd, bit] of [[1, 1], [-1, 2]] as const) {
      const qx = uxy[2 * k] - sd * ty * off, qy = uxy[2 * k + 1] + sd * tx * off; // the left normal is (-ty, tx)
      let dM = Infinity, dN = Infinity;
      for (let m = 0; m < mx.length; m++) { const dx = mx[m] - qx, dy = my[m] - qy; dM = Math.min(dM, dx * dx + dy * dy); }
      for (let m = 0; m < nx.length; m++) { const dx = nx[m] - qx, dy = ny[m] - qy; dN = Math.min(dN, dx * dx + dy * dy); }
      if (dM < reach2 && dM <= dN) { nb |= bit; if (dN >= nn2) bits |= bit; }
      if (uNear) for (let m = 0; m < ux.length; m++) { const dx = ux[m] - qx, dy = uy[m] - qy; if (dx * dx + dy * dy < reach2) { bits |= bit; break; } }
    }
    out[i] = bits; near[i] = nb;
  }
  // K1482 s17: a side's flag spreads along the slots, both ways, while its outline point stays nearer the member surface
  // than any non-member and within the cut's reach. The dN >= fh test alone ended the flag where the over thread's own
  // non-member samples (just past its membership boundary) came within a fill half-width, short of the window's end:
  // there the full cut erased the joint's outline (link A j158/t73e).
  const ord = ks.map((k, i) => { let d = k - ks[0]; if (su.closed) d = ((d % su.count) + su.count + (su.count >> 1)) % su.count - (su.count >> 1); return [d, i]; }).sort((a, b) => a[0] - b[0]);
  for (const bit of [1, 2]) {
    for (let j = 0; j < ord.length;) {
      if (!(near[ord[j][1]] & bit)) { j++; continue; }
      let e = j, any = false;
      while (e < ord.length && near[ord[e][1]] & bit) { any ||= (out[ord[e][1]] & bit) !== 0; e++; }
      if (any) for (let q = j; q < e; q++) out[ord[q][1]] |= bit;
      j = e;
    }
  }
  return out;
}

export class GfGapTable {
  /** The baked entries (samples, plus one a closed chain), in positions()' layout. */
  nPos = 0;
  ms = 0;
  /** K1458 probes: set to [] to collect (crossing, winNeg, winPos, capNeg, capPos) per crossing. */
  wins: number[] | null = null;

  /**
   * Each kept under sample's (winM, over chain, over arc, scan half-range), four floats per entry in
   * GfLookTable.positions' layout (see the header). K1458: the last three name the crossing whose
   * window wins there (its over chain; -1 = none) and the over arc nearest the sample, so lkGap
   * finds the over thread past form B's candidate reach (rc = h + W + 2aa: past it the list holds
   * no over piece, so the cut stopped there, a hard edge whatever the fade).
   */
  values(r: GfGapSource, out?: Float32Array): Float32Array {
    const t0 = performance.now();
    const V = this.assemble(r, this.part(r), out);
    this.ms = performance.now() - t0;
    return V;
  }

  /**
   * K1774 s3: values()' per-crossing half: each under chain's (winM, winner) entry from its crossings, in crossing
   * order. A crossing writes only its under chain's entry and reads only shared inputs and pure memos, so `own` (the
   * under chains to bake; absent = all) splits the bake by under chain across workers bit for bit (gf_worker.ts).
   */
  part(r: GfGapSource, own?: (ch: number) => boolean): Map<number, GfGapPart> {
    const D = r.kd;
    const G = D.geom;
    const nC = r.chainSamples.length;
    const sam = (ch: number): GapSamples | null => {
      if (ch < 0 || ch >= nC || !lookValid(r, ch)) return null;
      const c = r.kcv[ch]; const sm = r.chainSamples[ch]!;
      return { positions: sm.positions, count: sm.count, closed: c.closed, total: G[c.geom * 4], arcPer: G[c.geom * 4 + 1] };
    };
    const samMemo = new Map<number, GapSamples | null>();
    const samOf = (ch: number): GapSamples | null => {
      let m = samMemo.get(ch);
      if (m === undefined) { m = sam(ch); samMemo.set(ch, m); }
      return m;
    };
    const cents = r.crossings.map((x) => {
      const so = samOf(x.overChain), su = samOf(x.underChain);
      if (!so || !su) return null;
      return { x, so, su, oC: kArcOfCtrl(D, r.kcv[x.overChain], x.overCtrl), uC: kArcOfCtrl(D, r.kcv[x.underChain], x.underCtrl) };
    });
    // per under chain: sample index -> winM (the max over its crossings); K1458: its winner's over pass
    const byChain = new Map<number, { m: Float32Array; o: Float32Array }>();
    const CUT_REACH = Math.max(1.35, r.fillHalf * 6.5, 4.5);
    const scan = Math.max(0.6, 3 * r.fillHalf); // K1458: lkGap's scan half-range around the baked over arc
    const gpt = { x: 0, y: 0 };
    // sample index -> kept-sample index (positions()'s compaction: a repeat of the last kept sample,
    // and a closed chain's closing repeat of its first, fold into it)
    const kept = new Map<number, Int32Array>();
    const keptOf = (ch: number, S: GapSamples): Int32Array => {
      let m = kept.get(ch);
      if (m) return m;
      m = new Int32Array(S.count);
      const xy = S.positions;
      let kv = 0, l = -1;
      for (let k = 0; k < S.count; k++) {
        if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) { m[k] = kv - 1; continue; }
        m[k] = kv++;
        l = k;
      }
      if (S.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) for (let k = 0; k < S.count; k++) if (m[k] === kv - 1) m[k] = 0;
      kept.set(ch, m);
      return m;
    };
    // K1654 s1: kept index -> its first raw sample, per chain (each crossing on the chain read the same table)
    const rawM = new Map<number, number[]>();
    const rawOf = (ch: number, S: GapSamples): number[] => {
      let raw = rawM.get(ch);
      if (raw) return raw;
      const km = keptOf(ch, S);
      raw = [];
      for (let k = 0; k < S.count; k++) if (raw[km[k]] === undefined) raw[km[k]] = k;
      rawM.set(ch, raw);
      return raw;
    };
    // K1654 s1: each chain's passes, in the order the scan over every crossing met them (crossing order, over then
    // under), so a crossing reads only its under chain's passes, not every crossing's two
    type Cent = NonNullable<(typeof cents)[number]>;
    const passOn = new Map<number, { o: Cent; pi: number }[]>();
    for (const o of cents) {
      if (!o) continue;
      for (let pi = 0; pi < 2; pi++) {
        const pch = pi === 0 ? o.x.overChain : o.x.underChain;
        let l = passOn.get(pch);
        if (!l) { l = []; passOn.set(pch, l); }
        l.push({ o, pi });
      }
    }
    for (const e of cents) {
      if (!e || (own && !own(e.x.underChain))) continue;
      const { x, su, so, uC, oC } = e;
      const self = x.overChain === x.underChain;
      // the neighbouring passes on the under chain (setupUnder's uCaps: NB_CLEAR, twins at half)
      let gapN = Infinity, gapP = Infinity, twinN = false, twinP = false;
      for (const { o, pi } of passOn.get(x.underChain) ?? []) {
        {
          // o's two passes, over then under (the old passes array, inlined: same skips, same arithmetic)
          const ownOver = pi === 0 && o === e;
          if (o === e && !ownOver) continue;
          let fwd = (pi === 0 ? o.oC : o.uC) - uC;
          if (su.closed) fwd = ((fwd % su.total) + su.total) % su.total;
          const bwd = su.closed ? su.total - fwd : -fwd;
          const twin = ownOver || (pi === 0 ? o.x.underChain : o.x.overChain) === x.overChain;
          if (fwd > 1e-9 && fwd < gapP) { gapP = fwd; twinP = twin; }
          if (bwd > 1e-9 && bwd < gapN) { gapN = bwd; twinN = twin; }
        }
      }
      let splitP = Infinity, splitN = Infinity;
      if (self) {
        let fwd = uC - oC, bwd = oC - uC;
        if (su.closed) { fwd = ((fwd % su.total) + su.total) % su.total; bwd = su.total - fwd; }
        else { if (!(fwd > 0)) fwd = Infinity; if (!(bwd > 0)) bwd = Infinity; }
        splitP = Math.max(0.12, bwd / 2 - 0.08); // setupUnder: uCapPos takes splitBwd
        splitN = Math.max(0.12, fwd / 2 - 0.08);
      }
      const roomP = su.closed ? su.total / 4 : su.total - uC;
      const roomN = su.closed ? su.total / 4 : uC;
      const capP = Math.max(0.15, Math.min(CUT_REACH, (twinP ? 0.5 : 0.8) * gapP, splitP, roomP));
      const capN = Math.max(0.15, Math.min(CUT_REACH, (twinN ? 0.5 : 0.8) * gapN, splitN, roomN));
      // K1458: the room to the nearest fused joint on each side, past its clearance (crossing_gaps.ts jRoomNeg/Pos).
      // K1584 s3: with gf's joint geometry given (jointArcs), the room runs to the nearest joint corner's tangent point
      // (less the exit pad), where the joint's outline leaves the under thread's, and to the nearest joint ctrl less a
      // fill half-width; the clearance scales then yield only by the shortfall of that room.
      let jRoomP = 1e6, jRoomN = 1e6;
      // K1584 s4: and per border: [neg left, neg right, pos left, pos right]. The corner room runs to the tangent point
      // itself, no exit pad: the pad closed about 40% of the sides whose corner sits just past the over's outline
      // (A_3 x256 by t60e, a notch in s3), and the joint's outline only starts at the tangent point.
      const bRoom = [1e6, 1e6, 1e6, 1e6];
      const room = (arc: number, clear: number, lat = 0): void => {
        let d = arc - uC;
        if (su.closed) { d = ((d % su.total) + su.total) % su.total; if (d > su.total / 2) d -= su.total; }
        const v = Math.max(0, Math.abs(d) - clear), o = d >= 0 ? 2 : 0;
        if (d >= 0) jRoomP = Math.min(jRoomP, v);
        else jRoomN = Math.min(jRoomN, v);
        if (lat >= 0) bRoom[o] = Math.min(bRoom[o], v);
        if (lat <= 0) bRoom[o + 1] = Math.min(bRoom[o + 1], v);
      };
      const ja = r.jointArcs;
      const jl = r.joints?.get(x.underChain);
      // K1584 s4: with the corners' sides given, the joint ctrl caps the window alone (lat NaN: no border); a border's
      // room runs to its own corners, so a border no joint corner meets keeps the full gap beside a junction
      const jlat = r.jointLats?.get(x.underChain), ctrlLat = ja && r.jointLats ? Number.NaN : 0;
      if (jl) for (const jc of jl) room(kArcOfCtrl(D, r.kcv[x.underChain], jc.ctrl), ja ? r.fillHalf : (r.jointClear ?? 0), ctrlLat);
      const jt = ja?.get(x.underChain);
      // K1584 s7 corner rule (K1595 Q4; Levi on seven stems beside junctions: today's look, the stem joined to its cup):
      // per border, [neg left, neg right, pos left, pos right], the off of the nearest PAIR corner's tangent point, a
      // junction corner whose two chains are this crossing's under and over. There the under's border turns into the
      // fillet that joins it to the over, whose outline is the fillet's other half: the far term finds the over "near"
      // all along it and the window never clears, so the cut ran on round the corner into the junction.
      const jp = r.jointPartners?.get(x.underChain), jw = r.jointWedges?.get(x.underChain);
      const pairB = [1e6, 1e6, 1e6, 1e6];
      // K1584 s8 (Levi on the seven stems: today's look): per border, the off of the pair corner's FILLET START on the
      // under, the nearer to the crossing of the under's own tangent point (pairB) and the over's tangent point of the
      // same corner projected onto the under. Where the border runs alongside the over into the corner, the over's
      // tangent point lies nearer the crossing: the fillet's bend starts there, and s7's flag (at the under's tangent
      // point) left the far term cutting that bend (A_6 k197, A_d k148: a notch where today joins the stem to its cup).
      const pairF = [1e6, 1e6, 1e6, 1e6];
      const jtO = ja?.get(x.overChain), jpO = r.jointPartners?.get(x.overChain);
      let rawO: number[] | null = null;
      const pU = { x: 0, y: 0 }, pO = { x: 0, y: 0 }, pS = { x: 0, y: 0 };
      // the over's tangent point (its corner with the under) nearest the under's at `arc`, projected onto the under
      // (the nearest under sample within GAP_FILLET_REACH of arc): its off from the crossing, NaN when none lies in reach
      const overTpOff = (arc: number): number => {
        if (!jtO || !jpO) return Number.NaN;
        if (!rawO) {
          rawO = rawOf(x.overChain, so); // K1654 s1: the chain's table, built once
        }
        gapPointAt(su, arc, pU);
        let best = Infinity, bx = 0, by = 0;
        for (let q = 0; q < jtO.length; q++) {
          if (jpO[q] !== x.underChain) continue;
          const f = jtO[q], i = Math.max(0, Math.min(rawO.length - 1, Math.floor(f))), j = Math.min(rawO.length - 1, i + 1);
          gapPointAt(so, (rawO[i] + Math.max(0, Math.min(1, f - i)) * (rawO[j] - rawO[i])) * so.arcPer, pO);
          const dd = (pO.x - pU.x) ** 2 + (pO.y - pU.y) ** 2;
          if (dd < best) { best = dd; bx = pO.x; by = pO.y; }
        }
        if (!(best < GAP_FILLET_REACH * GAP_FILLET_REACH)) return Number.NaN;
        let bd = Infinity, ba = arc;
        const n = Math.ceil(GAP_FILLET_REACH / su.arcPer);
        for (let i = -n; i <= n; i++) {
          const a2 = arc + i * su.arcPer;
          if (!su.closed && (a2 < 0 || a2 > su.total)) continue;
          gapPointAt(su, a2, pS);
          const dd = (pS.x - bx) ** 2 + (pS.y - by) ** 2;
          if (dd < bd) { bd = dd; ba = a2; }
        }
        let d = ba - uC;
        if (su.closed) { d = ((d % su.total) + su.total) % su.total; if (d > su.total / 2) d -= su.total; }
        return d;
      };
      if (jt) {
        // field vertex (kept index) -> its first raw sample, the arc the window marches in
        const raw = rawOf(x.underChain, su);
        for (let q = 0; q < jt.length; q++) {
          const f = jt[q];
          const i = Math.max(0, Math.min(raw.length - 1, Math.floor(f))), j = Math.min(raw.length - 1, i + 1);
          const arc = (raw[i] + Math.max(0, Math.min(1, f - i)) * (raw[j] - raw[i])) * su.arcPer, lat = jlat ? jlat[q] ?? 0 : 0;
          // K1584 s11: a wedge corner limits the window alone (lat NaN: no border; jointWedges)
          room(arc, 0, jw?.[q] === 1 ? Number.NaN : lat);
          if (!jp || jp[q] !== x.overChain) continue;
          let d = arc - uC;
          if (su.closed) { d = ((d % su.total) + su.total) % su.total; if (d > su.total / 2) d -= su.total; }
          const o = d >= 0 ? 2 : 0;
          if (lat >= 0) pairB[o] = Math.min(pairB[o], Math.abs(d));
          if (lat <= 0) pairB[o + 1] = Math.min(pairB[o + 1], Math.abs(d));
          const dO = overTpOff(arc);
          const fS = dO === dO && (dO >= 0) === (d >= 0) ? Math.min(Math.abs(d), Math.abs(dO)) : Math.abs(d);
          if (lat >= 0) pairF[o] = Math.min(pairF[o], fS);
          if (lat <= 0) pairF[o + 1] = Math.min(pairF[o + 1], fS);
        }
      }
      const perB = r.jointLats !== undefined && ja !== undefined;
      // K1460 s3: a self crossing's over range and own-arc exclusion, as setupUnder hands marchUnder (oCapNeg/Pos
      // take splitBwd/Fwd; selfEx = both half-widths + margin + fade + the exit pad)
      const oRN = self ? Math.min(GAP_OVER_RANGE, splitP) : GAP_OVER_RANGE, oRP = self ? Math.min(GAP_OVER_RANGE, splitN) : GAP_OVER_RANGE;
      const selfEx = self ? 2 * r.fillHalf + r.margin + r.fade + GAP_EXIT_PAD : 0;
      const gw = gapWindow(su, so, uC, oC, r.fillHalf, r.margin, r.fade, capN, capP, jRoomN, jRoomP, oRN, oRP, selfEx, perB ? bRoom : undefined, pairB);
      // K1584 s7 corner rule (K1595 Q4 form b): from the nearest pair corner on, each side's slots carry the far-off flag
      // (the right code's 1024 bit): the shader's far term (lkNearOn) is off there, its loop term untouched. A slot
      // whose cell holds the tangent point is flagged too: the fillet's pixels carry the tangent point's s. Closing the
      // codes instead (form a) also shrank the loop term's cut, which moved two right loops (A_3 x49, A_d x241).
      const stopN = Math.min(pairB[0], pairB[1]), stopP = Math.min(pairB[2], pairB[3]);
      // K1584 s8: the flag starts earlier where a border's own gap (gw[14 + o]) runs on to its corner's fillet start:
      // from the latest point either border still needs the far term, that border's fillet start, the other's code
      // reach (its gap end + GAP_END_PAD + a sample, codeAt). A crossing's gap beside a junction whose borders end short
      // of their fillets keeps s7's flag, so its length is untouched (D_a x174: a shared min over both borders took
      // 3 px of its gap). The flag is per slot, both borders: a side where one border runs into its fillet while the
      // other's gap reaches past that fillet start keeps the far cut on the first's bend (A_c k310, reported).
      const flagOf = (o: number, stop: number): number => {
        if (!(stop < 1e5)) return Infinity;
        const f7 = stop - su.arcPer / 2;
        let into = false, need = 0;
        for (let b = 0; b < 2; b++) {
          const f = pairF[o + b], e = gw[14 + o + b];
          if (f < 1e5 && e >= f) { into = true; need = Math.max(need, f); } else need = Math.max(need, e + GAP_END_PAD + su.arcPer);
        }
        return into ? Math.min(f7, need) : f7;
      };
      const flagN = flagOf(0, stopN), flagP = flagOf(2, stopP);
      const wn = gw[0], wp = gw[1], msN = gw[2], fsN = gw[3], msP = gw[4], fsP = gw[5];
      // K1458: the side's clearance scales ride the scan field's fraction (gwScales)
      const pk = (ms: number, fs: number): number => Math.round(fs * 31) * 32 + Math.round(ms * 31);
      // K1584 s4: per border, the left border's code rides z's fraction and the right border's x's (quarter scale since
      // s7, which adds GAP_FAR_OFF, so the chain still reads int(x + 0.5)); code 0 (nothing fits before that border's joint corner, or the slot lies past
      // its room, on the joint's own outline) closes that border's cut as the old flag did. A code that rounds to 0
      // while something fits takes 1 (a margin of 1/31).
      const bCode = (ms: number, fs: number, live: boolean): number => live ? Math.max(1, pk(ms, fs)) : 0;
      this.wins?.push(cents.indexOf(e), wn, wp, capN, capP);
      let ent = byChain.get(x.underChain);
      if (!ent) { ent = { m: new Float32Array(su.count).fill(-GAP_FAR), o: new Float32Array(su.count * 3).fill(-1) }; byChain.set(x.underChain, ent); }
      const tmp = ent.m;
      const offOf = (k: number): number => {
        let off = k * su.arcPer - uC;
        if (su.closed) {
          // K1654 s1: ((off % T) + T) % T without its two fmod calls while |off| < T, bit for bit: there off % T is off,
          // y = off + T lies in [0, 2T], and fmod(y, T) is y below T, y - T (exact: Sterbenz) in [T, 2T), +0 at 2T
          const T = su.total;
          if (off > -T && off < T) { const y = off + T; off = y < T ? y : y < 2 * T ? y - T : 0; }
          else off = ((off % T) + T) % T;
          if (off > T / 2) off -= T;
        }
        return off;
      };
      if (su.closed) {
        // offOf(k) inline, the same operations in the same order
        const T = su.total, T2 = 2 * T, Th = T / 2, ap = su.arcPer;
        for (let k = 0; k < su.count; k++) {
          let off = k * ap - uC;
          if (off > -T && off < T) { const y = off + T; off = y < T ? y : y < T2 ? y - T : 0; }
          else off = ((off % T) + T) % T;
          if (off > Th) off -= T;
          const v = (off >= 0 ? wp : wn) - Math.abs(off);
          if (v > tmp[k]) tmp[k] = v;
        }
      } else {
        for (let k = 0; k < su.count; k++) {
          const off = k * su.arcPer - uC;
          const v = (off >= 0 ? wp : wn) - Math.abs(off);
          if (v > tmp[k]) tmp[k] = v;
        }
      }
      // K1458: where this crossing's window wins, the over arc nearest each under sample, marched out
      // from the crossing (each sample's descent starts at the last one's). A self crossing's over range
      // stops short of its own under pass (setupUnder's split).
      let ro = GAP_OVER_RANGE;
      if (self) {
        let sep = Math.abs(uC - oC);
        if (su.closed) sep = Math.min(sep % su.total, su.total - (sep % su.total));
        ro = Math.min(ro, Math.max(0.12, sep / 2 - 0.08));
      }
      let lo = oC - ro, hi = oC + ro;
      if (!so.closed) { lo = Math.max(0, lo); hi = Math.min(so.total, hi); }
      const step = so.arcPer;
      const kc = Math.round(uC / su.arcPer);
      const km = keptOf(x.overChain, so);
      const ks: number[] = [], wr: number[] = []; // K1482 s15: the slots this crossing wins (under sample) and their y, z (kept index, scan + pack)
      const rc: number[] = []; // K1584 s4: each slot's right-border code (x's fraction)
      // K1584 s4: each border's code at a slot: its own scales, or 0 past its joint room (the window runs on into the
      // joint, where the over thread, a member too, comes back within the cut's reach of the joint's outline: link A_c
      // j104; that stretch is the joint's own outline, which stays closed). Without jointLats both borders take the
      // side's scales. This replaces the joint flag (K1482 s15/s17/s18), which closed whole crossing sides.
      // K1584 s5: with GAP_CARVE the room closes nothing: the cut runs past the joint corner into the junction's outline,
      // to the border's own end (A_c j104's over coming back is past that end, so its stretch still stays closed).
      const codeAt = (off: number, b: number): number => {
        if (!perB) return off >= 0 ? pk(msP, fsP) : pk(msN, fsN);
        const o = (off >= 0 ? 2 : 0) + b, rm = bRoom[o];
        if (!GAP_CARVE && rm < 1e5 && Math.abs(off) > rm) return 0;
        // past the border's own gap (it cleared the over's fill, margin and fade) the window cuts nothing of it
        if (Math.abs(off) > gw[14 + o] + GAP_END_PAD + su.arcPer) return 0;
        const ms = gw[6 + 2 * o], fs = gw[7 + 2 * o];
        return bCode(ms, fs, ms > 0);
      };
      for (const dir of [1, -1]) {
        let a = oC;
        for (let j = dir > 0 ? 0 : 1; j <= su.count; j++) {
          let k = kc + dir * j;
          if (su.closed) k = ((k % su.count) + su.count) % su.count;
          else if (k < 0 || k >= su.count) break;
          if (su.closed && j > su.count / 2) break;
          const off = offOf(k);
          const v = (off >= 0 ? wp : wn) - Math.abs(off);
          if (!(v > -GAP_SLOT_OUT)) break;
          if (Math.fround(v) < tmp[k]) continue; // tmp is float32: its own window rounded up must still win
          const ux = su.positions[2 * k], uy = su.positions[2 * k + 1];
          const d2 = (s: number): number => {
            gapPointAt(so, so.closed ? ((s % so.total) + so.total) % so.total : s, gpt);
            const dx = gpt.x - ux, dy = gpt.y - uy;
            return dx * dx + dy * dy;
          };
          let d = d2(a);
          for (let it = 0; it < 4096; it++) {
            const aP = Math.min(a + step, hi), aN = Math.max(a - step, lo);
            const dP = d2(aP), dN = d2(aN);
            if (dP < d && dP <= dN) { a = aP; d = dP; } else if (dN < d) { a = aN; d = dN; } else break;
          }
          let s = a, w = scan;
          if (hi - lo > 2 * scan) s = Math.max(lo + scan, Math.min(hi - scan, a));
          else { s = (lo + hi) / 2; w = (hi - lo) / 2; }
          if (so.closed) s = ((s % so.total) + so.total) % so.total;
          // the shader scans the field's vertices, which are the kept samples: bake their index
          ks.push(k);
          rc.push(codeAt(off, 1) + (Math.abs(off) >= (off >= 0 ? flagP : flagN) ? GAP_FAR_OFF : 0));
          wr.push(km[Math.max(0, Math.min(so.count - 1, Math.round(s / so.arcPer)))], Math.ceil(w / so.arcPer) + codeAt(off, 0) / 1024);
        }
      }
      for (let i = 0; i < ks.length; i++) {
        const k = ks[i];
        ent.o[3 * k] = x.overChain + rc[i] / 4096;
        ent.o[3 * k + 1] = wr[2 * i];
        ent.o[3 * k + 2] = wr[2 * i + 1];
      }
    }
    return byChain;
  }

  /** K1774 s3: values()' layout half: the table from every under chain's part() entry (sets nPos). */
  assemble(r: GfGapSource, byChain: ReadonlyMap<number, GfGapPart>, out?: Float32Array): Float32Array {
    const nC = r.chainSamples.length;
    let nPos = 0;
    for (let ch = 0; ch < nC; ch++) if (lookValid(r, ch)) nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    const len = Math.max(1, Math.ceil(nPos / GF_TW)) * GF_TW * 4;
    const V = out && out.length >= len ? out : new Float32Array(len);
    for (let i = 0; i < len; i += 4) { V[i] = -GAP_FAR; V[i + 1] = -1; V[i + 2] = 0; V[i + 3] = 0; }
    let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValid(r, ch)) continue;
      const c = r.kcv[ch];
      const count = r.chainSamples[ch]!.count;
      const ent = byChain.get(ch);
      if (ent) {
        // compact to the kept samples and pad the tail, exactly as positions() does
        const xy = r.chainSamples[ch]!.positions;
        const put = (i: number, k: number): void => {
          V[4 * i] = ent.m[k]; V[4 * i + 1] = ent.o[3 * k]; V[4 * i + 2] = ent.o[3 * k + 1]; V[4 * i + 3] = ent.o[3 * k + 2];
        };
        let kv = 0;
        let l = -1;
        for (let k = 0; k < count; k++) {
          if (l >= 0 && xy[2 * k] === xy[2 * l] && xy[2 * k + 1] === xy[2 * l + 1]) continue;
          put(pb + kv++, k);
          l = k;
        }
        if (c.closed && kv > 1 && xy[2 * l] === xy[0] && xy[2 * l + 1] === xy[1]) kv--;
        const end = count + (c.closed ? 1 : 0);
        const padFrom = 4 * (c.closed ? pb : pb + kv - 1);
        for (let k = kv; k < end; k++) for (let q = 0; q < 4; q++) V[4 * (pb + k) + q] = V[padFrom + q];
      }
      pb += count + (c.closed ? 1 : 0);
    }
    this.nPos = nPos;
    return V;
  }
}

/** K1774 s3: one under chain's part() entry: winM per sample, and per sample its winner's (over chain + code, kept over
 * index, scan + code) triple. */
export interface GfGapPart { m: Float32Array; o: Float32Array }

/** K1458: a fused joint's clearance along a crossing's under thread (crossing_gaps.ts jointClear; JOINT_CLEAR_REACH_SCALE 0.55). */
export function gfJointClear(fillHalf: number, filletReachPerHalf: number, cuspRadius: number, gap: number): number {
  return Math.max(fillHalf * 1.1, fillHalf * filletReachPerHalf * cuspRadius * 0.55) + gap;
}

/** K1584 s3: the tables' fields gfJointArcs reads (tables.ts GfTables). */
export interface GfJointArcTables {
  nK: number; kThru: ArrayLike<number>; kCa: ArrayLike<number>; kCb: ArrayLike<number>; kSa: ArrayLike<number>; kSb: ArrayLike<number>;
  cV0: ArrayLike<number>; cNV: ArrayLike<number>; cClosed: ArrayLike<number>; cLen: ArrayLike<number>; vs: ArrayLike<number>;
  /** K1584 s4: the corner centres and the field vertices, for each tangent point's side (gfJointArcs' lats). */
  kCx?: ArrayLike<number>; kCy?: ArrayLike<number>; vx?: ArrayLike<number>; vy?: ArrayLike<number>;
  /** K1584 s11: the tight-turn gate and each corner's opening, for each point's wedge flag (gfJointArcs' wedges). */
  kTight?: ArrayLike<number>; kTheta?: ArrayLike<number>;
  /** K1687: the retry's far-try corners (GfTables.kFar), which only ink a border's turn: no joint room of their own. */
  kFar?: ArrayLike<number>;
}

/**
 * K1584 s3: where each chain's outline turns into a fused joint's: every joint corner's tangent point on it (tables
 * kCa/kSa and kCb/kSb; a through pass's bend corner, kThru, is no joint), as a fractional field-vertex index (the kept
 * sample, past an open chain's pad vertex). GfGapTable measures a crossing side's joint room to these (GfGapSource.jointArcs).
 * K1584 s4: given lats (and T's corner centres and vertices), each point's side of its chain, in the same order: +1 when
 * the corner's centre lies left of the chain's direction (the left normal (-ty, tx)), -1 right, 0 unknown (both
 * borders). That border alone turns into the joint's outline there (GfGapSource.jointLats).
 * K1584 s7: given partners, each point's corner's other chain, in the same order (GfGapSource.jointPartners).
 * K1584 s11: given wedges, 1 where the point's corner is a tight turn opening under GAP_WEDGE_THETA (the test lkBall's
 * open form makes, on the same float32 values), else 0, in the same order (GfGapSource.jointWedges).
 */
export function gfJointArcs(T: GfJointArcTables, lats?: Map<number, number[]>, partners?: Map<number, number[]>, wedges?: Map<number, number[]>): Map<number, number[]> {
  const out = new Map<number, number[]>();
  const line = Math.fround(1 + GAP_WEDGE_THETA);
  const wedgeOf = (k: number): number => (T.kTight?.[k] === 1 && T.kTheta && Math.fround(1 + T.kTheta[k]) < line ? 1 : 0);
  const latOf = (k: number, c: number, f: number): number => {
    if (!T.kCx || !T.kCy || !T.vx || !T.vy) return 0;
    const v0 = T.cV0[c], n = T.cNV[c], pad = T.cClosed[c] !== 1 && T.vs[v0] < 0 ? 1 : 0, b = v0 + pad, last = v0 + n - 1;
    let i = Math.min(last, b + Math.floor(f)), j = Math.min(last, i + 1);
    if (j === i) i = Math.max(b, j - 1);
    if (j === i) return 0;
    const u = Math.max(0, Math.min(1, f - (i - b)));
    const tx = T.vx[j] - T.vx[i], ty = T.vy[j] - T.vy[i];
    const px = T.vx[i] + tx * u, py = T.vy[i] + ty * u;
    const cr = tx * (T.kCy[k] - py) - ty * (T.kCx[k] - px);
    return Number.isFinite(cr) && cr !== 0 ? Math.sign(cr) : 0;
  };
  for (let k = 0; k < T.nK; k++) {
    if (T.kThru[k] === 1 || T.kFar?.[k] === 1) continue;
    for (const [c, s0, pc] of [[T.kCa[k], T.kSa[k], T.kCb[k]], [T.kCb[k], T.kSb[k], T.kCa[k]]]) {
      if (!(c >= 0 && c < T.cV0.length) || !Number.isFinite(s0)) continue;
      const v0 = T.cV0[c], n = T.cNV[c], closed = T.cClosed[c] === 1, pad = !closed && T.vs[v0] < 0 ? 1 : 0;
      let lo = v0 + pad, hi = v0 + n - 1;
      if (hi < lo) continue;
      let s = s0;
      if (closed && T.cLen[c] > 0) s = T.vs[lo] + ((((s - T.vs[lo]) % T.cLen[c]) + T.cLen[c]) % T.cLen[c]);
      let f: number;
      if (s <= T.vs[lo]) f = 0;
      else if (s >= T.vs[hi]) f = hi - lo;
      else {
        const b = lo;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.vs[m] <= s) lo = m; else hi = m; }
        const ds = T.vs[hi] - T.vs[lo];
        f = lo - b + (ds > 0 ? (s - T.vs[lo]) / ds : 0);
      }
      let L = out.get(c);
      if (!L) { L = []; out.set(c, L); }
      L.push(f);
      if (lats) {
        let A = lats.get(c);
        if (!A) { A = []; lats.set(c, A); }
        A.push(latOf(k, c, f));
      }
      if (partners) {
        let P = partners.get(c);
        if (!P) { P = []; partners.set(c, P); }
        P.push(pc);
      }
      if (wedges) {
        let Wd = wedges.get(c);
        if (!Wd) { Wd = []; wedges.set(c, Wd); }
        Wd.push(wedgeOf(k));
      }
    }
  }
  return out;
}

// ---- K1774 s2: the gap table baked by the gf build worker ------------------------------------------------------------
// During a drag every tables install baked GfGapTable on main (gf_app.ts gwSnap: 18 a second, 16 ms each, over half of
// main's time). The worker now bakes it beside the tables (gf_build.ts gfKeysFor), from the build's own snapshot (the
// posted SceneExportInput, the same moment's positions as the other tables), into GfTables.gwV / gwG / gwH; gwSnap takes
// it when the look's inputs in gwG still match its own, and bakes on main as before otherwise (a slider move since the
// post, an in-thread build, a build posted without them). For the same snapshot the two are equal bit for bit
// (test/render/gf_gap_worker.test.ts, on real-scene captures): gfGapSourceOf rebuilds exactly what the renderer hands
// the bake (KGEOM's arc table through writeGeomTable's arithmetic, KSTATIC's nCtrl and closed, the drawn samples, the
// crossings at their render ctrl, the fused-joint ctrls, gfJointArcs on the same tables).

/** K1774 s2: what a build posts for the worker's gap bake (gf_app.ts inhArg): gwSnap's fillHalf, margin, fade and
 * jointClear, and the renderer's junctionArcCtrls as [chain, ctrls] pairs (only the ctrl is read). */
export interface GfGapArg { fillHalf: number; margin: number; fade: number; jointClear: number; joints: [number, number[]][] }
/** K1774 s2: the snapshot's fields gfGapSourceOf reads (scene_export.ts SceneExportInput's chains and crossings). */
export interface GfGapInput {
  chains: readonly {
    closed: boolean; count: number; positions: ArrayLike<number>; totalLength: number;
    controlArcLengths: ArrayLike<number>; particles: ArrayLike<number>;
  }[];
  crossings: readonly { over: { chain: number; ctrl: number; displayF?: number }; under: { chain: number; ctrl: number; displayF?: number } }[];
}

/** paint_math.ts writeGeomTable's header and arcs, the same arithmetic (a float64 total and count, stored float32). */
function gwWriteGeom(geom: Float32Array, base: number, total: number, count: number, closed: boolean, cal: ArrayLike<number>): number {
  const o = base * 4;
  geom[o] = total;
  geom[o + 1] = total / (closed ? count : Math.max(1, count - 1));
  geom[o + 2] = 1e9;
  geom[o + 3] = 0;
  const n = cal.length;
  for (let i = 0; i < n; i++) geom[o + 4 + i] = cal[i];
  return 1 + Math.ceil(n / 4);
}

/** K1774 s2: the GfGapSource the renderer would hand gwSnap for this snapshot (T: the installed tables, for gfJointArcs). */
export function gfGapSourceOf(input: GfGapInput, o: GfGapArg, T: GfJointArcTables | null): GfGapSource {
  return gfGapSourceWith(input, o, gfGapJointsOf(T));
}

/** K1774 s3: gfGapSourceOf with T's joint maps already computed (gfGapJointsOf). */
export function gfGapSourceWith(input: GfGapInput, o: GfGapArg, J: GfGapJoints | null): GfGapSource {
  const chains = input.chains, nC = chains.length;
  let texels = 0;
  for (const c of chains) texels += 1 + Math.ceil(c.controlArcLengths.length / 4);
  const geom = new Float32Array(Math.max(1, texels) * 4), stat = new Float32Array(Math.max(1, nC) * 8);
  const kcv: KChain[] = [];
  const chainSamples: GfLookSource["chainSamples"] = [];
  let base = 0;
  for (let ch = 0; ch < nC; ch++) {
    const c = chains[ch], nCtrl = c.particles.length;
    stat[ch * 8] = nCtrl; stat[ch * 8 + 1] = c.closed ? 1 : 0; stat[ch * 8 + 2] = c.count; stat[ch * 8 + 4] = base;
    const n = gwWriteGeom(geom, base, c.totalLength, c.count, c.closed, c.controlArcLengths);
    kcv.push({ ch, nCtrl, closed: c.closed, count: c.count, idx: 0, geom: base, src0: 0, srcN: 0, total: geom[base * 4], arcPer: geom[base * 4 + 1], fxDone: 1e9, paintOn: false });
    chainSamples.push({ positions: c.positions, count: c.count });
    base += n;
  }
  const kd = { stat, geom } as unknown as KData; // the bake reads KGEOM only (kArcOfCtrl, the samples' total and arcPer)
  const rc = (p: { ctrl: number; displayF?: number }): number => p.displayF ?? p.ctrl; // sampling.ts renderCtrl
  const crossings = input.crossings.map((x) => ({ overChain: x.over.chain, overCtrl: rc(x.over), underChain: x.under.chain, underCtrl: rc(x.under) }));
  const joints = new Map(o.joints.map(([c, cs]) => [c, cs.map((ctrl) => ({ ctrl }))] as const));
  return {
    kd, kcv, chainSamples, crossings, fillHalf: o.fillHalf, margin: o.margin, fade: o.fade,
    joints, jointClear: o.jointClear, jointArcs: J?.arcs, jointLats: J?.lats, jointPartners: J?.partners, jointWedges: J?.wedges,
  };
}

/** K1774 s3: gfJointArcs' four maps on T (null without tables), the source's joint fields: computed once per build and
 * posted to the slices that bake the gap table's parts (structured clones of the same numbers). */
export interface GfGapJoints { arcs: Map<number, number[]>; lats: Map<number, number[]>; partners: Map<number, number[]>; wedges: Map<number, number[]> }
export function gfGapJointsOf(T: GfJointArcTables | null): GfGapJoints | null {
  if (!T) return null;
  const lats = new Map<number, number[]>(), partners = new Map<number, number[]>(), wedges = new Map<number, number[]>();
  const arcs = gfJointArcs(T, lats, partners, wedges);
  return { arcs, lats, partners, wedges };
}

/** K1774 s3: gfGapJointsOf's four maps in one Float64Array for a slice's message (four Maps of arrays cost the
 * post a clone each): per map its entry count, then per entry the chain, the length and the values, in map order. */
export function gfGapJointsPack(J: GfGapJoints): Float64Array {
  const M = [J.arcs, J.lats, J.partners, J.wedges];
  let n = 4;
  for (const m of M) for (const v of m.values()) n += 2 + v.length;
  const F = new Float64Array(n);
  let h = 0;
  for (const m of M) {
    F[h++] = m.size;
    for (const [k, v] of m) { F[h++] = k; F[h++] = v.length; for (let i = 0; i < v.length; i++) F[h++] = v[i]; }
  }
  return F;
}

/** K1774 s3: gfGapJointsPack's maps again (the same numbers, the same order). */
export function gfGapJointsUnpack(F: Float64Array): GfGapJoints {
  let h = 0;
  const M: Map<number, number[]>[] = [];
  for (let q = 0; q < 4; q++) {
    const m = new Map<number, number[]>(), ne = F[h++];
    for (let e = 0; e < ne; e++) {
      const k = F[h++], len = F[h++], v: number[] = [];
      for (let i = 0; i < len; i++) v.push(F[h++]);
      m.set(k, v);
    }
    M.push(m);
  }
  return { arcs: M[0], lats: M[1], partners: M[2], wedges: M[3] };
}

/** gfInheritGw's chain heads, four per chain (nCtrl, closed, arcPer, sample count). */
function gapHeads(src: GfGapSource): Float64Array {
  const H = new Float64Array(src.kcv.length * 4);
  src.kcv.forEach((c, ch) => { H[ch * 4] = c.nCtrl; H[ch * 4 + 1] = c.closed ? 1 : 0; H[ch * 4 + 2] = c.arcPer; H[ch * 4 + 3] = src.chainSamples[ch]?.count ?? 0; });
  return H;
}

/** K1774 s2: the worker's bake. V: the gap table (GfGapTable.values); G: (fillHalf, margin, fade, jointClear) it was
 * baked for, then nPos and the bake's ms; H: four per chain (nCtrl, closed, arcPer, sample count) for gfInheritGw. */
export function gfGapBake(input: GfGapInput, o: GfGapArg, T: GfJointArcTables | null): { V: Float32Array; G: Float64Array; H: Float64Array } {
  const t0 = performance.now();
  const src = gfGapSourceOf(input, o, T);
  const tab = new GfGapTable();
  const V = tab.values(src);
  return { V, G: Float64Array.of(o.fillHalf, o.margin, o.fade, o.jointClear, tab.nPos, performance.now() - t0), H: gapHeads(src) };
}

// ---- K1774 s3: the gap bake split across the build worker's slices ---------------------------------------------------
// Stage 2's bake added ~20 ms to each worker build (40 -> 60 ms: installs 17.8 -> 13.1 a second in A_4's drag). The
// slices (gf_slice_worker.ts) sit idle once the corners are solved, so the worker posts each slice a group of under
// chains (gfGapGroups) with the build's snapshot and joints, runs the keys meanwhile, and assembles their part()
// entries (gfGapBakeFrom): a crossing writes only its under chain's entry, so the table is gfGapBake's bit for bit
// (test/render/gf_gap_worker.test.ts, every split).

/** K1774 s3: a slice's share: the part() entries of its under chains, concatenated in ch's order (chain ch[i]'s m is
 * m[at[i], at[i + 1]), its o the same range times 3). */
export interface GfGapParts { ch: number[]; at: number[]; m: Float32Array; o: Float32Array }

/** K1774 s3: the input's fields the bake reads, packed in one ArrayBuffer for a slice's message: posting it copies
 * one buffer (a per-chain object graph cost the worker ~1 ms per slice). A float64 head (nC, nX, positions in the
 * float32 tail; per chain closed, count, totalLength, particle count, positions' and arcs' lengths; per crossing over
 * then under: chain, ctrl, has displayF, displayF), each chain's arcs (and positions, when one is not a
 * Float32Array), then the float32 positions: gfGapUnpack hands the bake the same numbers in the same array types. */
export function gfGapPack(input: GfGapInput): ArrayBuffer {
  const C = input.chains, X = input.crossings;
  const f32 = C.every((c) => c.positions instanceof Float32Array);
  let n64 = 3 + 6 * C.length + 8 * X.length, n32 = 0;
  for (const c of C) { n64 += c.controlArcLengths.length; if (f32) n32 += c.positions.length; else n64 += c.positions.length; }
  const buf = new ArrayBuffer(8 * n64 + 4 * n32);
  const F = new Float64Array(buf, 0, n64), P = new Float32Array(buf, 8 * n64, n32);
  F[0] = C.length; F[1] = X.length; F[2] = f32 ? 1 : 0;
  let h = 3, d = 3 + 6 * C.length + 8 * X.length, q = 0;
  for (const c of C) {
    F[h++] = c.closed ? 1 : 0; F[h++] = c.count; F[h++] = c.totalLength; F[h++] = c.particles.length;
    F[h++] = c.positions.length; F[h++] = c.controlArcLengths.length;
  }
  for (const x of X) {
    for (const p of [x.over, x.under]) { F[h++] = p.chain; F[h++] = p.ctrl; F[h++] = p.displayF !== undefined ? 1 : 0; F[h++] = p.displayF ?? 0; }
  }
  for (const c of C) {
    F.set(c.controlArcLengths, d); d += c.controlArcLengths.length;
    if (f32) { P.set(c.positions, q); q += c.positions.length; } else { F.set(c.positions, d); d += c.positions.length; }
  }
  return buf;
}

/** K1774 s3: gfGapPack's input again (positions and arcs as views into the buffer). */
export function gfGapUnpack(buf: ArrayBuffer): GfGapInput {
  const H = new Float64Array(buf, 0, 3), nC = H[0], nX = H[1], f32 = H[2] > 0.5;
  let n64 = 3 + 6 * nC + 8 * nX;
  const F0 = new Float64Array(buf, 0, n64);
  for (let ch = 0; ch < nC; ch++) n64 += F0[3 + 6 * ch + 5] + (f32 ? 0 : F0[3 + 6 * ch + 4]);
  const F = new Float64Array(buf, 0, n64), P = f32 ? new Float32Array(buf, 8 * n64) : null;
  let h = 3, d = 3 + 6 * nC + 8 * nX, q = 0;
  const chains: GfGapInput["chains"][number][] = [];
  for (let ch = 0; ch < nC; ch++, h += 6) {
    const np = F[h + 4], na = F[h + 5];
    const controlArcLengths = F.subarray(d, d + na); d += na;
    let positions: Float32Array | Float64Array;
    if (P) { positions = P.subarray(q, q + np); q += np; } else { positions = F.subarray(d, d + np); d += np; }
    chains.push({ closed: F[h] > 0.5, count: F[h + 1], totalLength: F[h + 2], particles: { length: F[h + 3] }, positions, controlArcLengths });
  }
  const pass = (i: number): { chain: number; ctrl: number; displayF?: number } =>
    F[i + 2] > 0.5 ? { chain: F[i], ctrl: F[i + 1], displayF: F[i + 3] } : { chain: F[i], ctrl: F[i + 1] };
  const crossings: GfGapInput["crossings"][number][] = [];
  for (let x = 0; x < nX; x++, h += 8) crossings.push({ over: pass(h), under: pass(h + 4) });
  return { chains, crossings };
}

/** K1774 s3: the under chains split into n groups (n >= 1), by their cost (crossings times the chain's samples, the
 * per-crossing window's reach), heaviest first to the lightest group. Empty groups are dropped. */
export function gfGapGroups(input: GfGapInput, n: number): number[][] {
  const w = new Map<number, number>();
  for (const x of input.crossings) {
    const ch = x.under.chain, c = input.chains[ch];
    if (!c) continue;
    w.set(ch, (w.get(ch) ?? 0) + 64 + c.count);
  }
  const order = [...w.keys()].sort((a, b) => w.get(b)! - w.get(a)! || a - b);
  const G: number[][] = Array.from({ length: Math.max(1, n) }, () => []), load = new Array<number>(G.length).fill(0);
  for (const ch of order) {
    let best = 0;
    for (let i = 1; i < G.length; i++) if (load[i] < load[best]) best = i;
    G[best].push(ch);
    load[best] += w.get(ch)!;
  }
  return G.filter((g) => g.length > 0);
}

/** K1774 s3: a slice's bake: part() on the build's source, for its under chains only. */
export function gfGapPartOf(input: GfGapInput, o: GfGapArg, J: GfGapJoints | null, chains: readonly number[]): GfGapParts {
  const own = new Set(chains);
  const P = new GfGapTable().part(gfGapSourceWith(input, o, J), (ch) => own.has(ch));
  // one m and one o array for the slice's reply (two transfers, not two per chain)
  const ch: number[] = [], at: number[] = [0];
  for (const [c, e] of P) { ch.push(c); at.push(at[at.length - 1] + e.m.length); }
  const m = new Float32Array(at[at.length - 1]), oo = new Float32Array(3 * at[at.length - 1]);
  let i = 0;
  for (const e of P.values()) { m.set(e.m, at[i]); oo.set(e.o, 3 * at[i]); i++; }
  return { ch, at, m, o: oo };
}

/** K1774 s3: gfGapBake's V, G and H from the slices' parts (t0: when the bake began, for G's ms). */
export function gfGapBakeFrom(input: GfGapInput, o: GfGapArg, J: GfGapJoints | null, parts: readonly GfGapParts[], t0: number): { V: Float32Array; G: Float64Array; H: Float64Array } {
  const src = gfGapSourceWith(input, o, J);
  const by = new Map<number, GfGapPart>();
  for (const p of parts) {
    for (let i = 0; i < p.ch.length; i++) by.set(p.ch[i], { m: p.m.subarray(p.at[i], p.at[i + 1]), o: p.o.subarray(3 * p.at[i], 3 * p.at[i + 1]) });
  }
  const tab = new GfGapTable();
  const V = tab.assemble(src, by);
  return { V, G: Float64Array.of(o.fillHalf, o.margin, o.fade, o.jointClear, tab.nPos, performance.now() - t0), H: gapHeads(src) };
}

/** K1774 s2: gfInheritGw's chain heads (gf_inherit.ts GfInheritGapSource) at the worker bake's moment, from gwH. */
export function gfGapHeadsOf(H: Float64Array): { kcv: { nCtrl: number; closed: boolean; arcPer: number }[]; chainSamples: { count: number }[] } {
  const kcv: { nCtrl: number; closed: boolean; arcPer: number }[] = [], chainSamples: { count: number }[] = [];
  for (let i = 0; i + 3 < H.length; i += 4) { kcv.push({ nCtrl: H[i], closed: H[i + 1] > 0.5, arcPer: H[i + 2] }); chainSamples.push({ count: H[i + 3] }); }
  return { kcv, chainSamples };
}
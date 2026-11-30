// K1643 s3: the gap window, exactly cheaper. GfGapTable.values must stay bit-identical:
// on settled states of links A, D and L and one mid-drag state of A (frozen positions,
// recorded by .claude/probes/K1643/gap_fixtures.ts on master: graph + physics stepped
// 100 x 0.1 s, 10 for the drag state, splines sampled as the renderer samples them),
// the optimized table differs from the unchanged one by 0 floats. The reference below
// (gapWindowRef, GfGapTableRef) is the pre-change code kept verbatim, apart from the
// renames noted there; the SHA-256 pins are the same outputs hashed on master, so a
// future edit that moves either side fails here instead of drifting silently.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GAP_FAR_OFF, GfGapTable, gapWindow, type GapSamples, type GfGapSource } from "../../src/render/gpu_field/gf_look";
import { kArcOfCtrl, writeGeomTable, type KChain, type KData } from "../../src/render/paint_math";
import { GF_TW } from "../../src/render/gpu_field/gf_pack";

const PINS: Record<string, string> = {
  A_settled: "d4a00c51a1689dafce8667024e096303d30be33ab26fc56bda77484475014b91",
  D_settled: "247653a1ba38de87b7c21164eb558e0edddc336f34f3bd1f6f6872b108616eae",
  L_settled: "867d1141d7e021dd34341b33dbc6f5e8a84b1b8f7f4ed5aaadb6e16c0db525a6",
  A_drag: "118447ac19b1459ad26d6b86bfa931a83d9788ab33d99e4c0f35f120768364ff",
};
const NAMES = Object.keys(PINS);

interface FxChain { closed: boolean; nCtrl: number; geom: number; total: number; count: number; posB64: string; calB64: string }
interface Fx {
  fillHalf: number; margin: number; fade: number; jointClear: number; valuesSha: string;
  chains: FxChain[]; crossings: { overChain: number; overCtrl: number; underChain: number; underCtrl: number }[];
  joints: [number, number[]][];
}
const f32 = (b: string): Float32Array => { const u = Buffer.from(b, "base64"); const f = new Float32Array(u.byteLength / 4); new Uint8Array(f.buffer).set(u); return f; };
const f64 = (b: string): Float64Array => { const u = Buffer.from(b, "base64"); const f = new Float64Array(u.byteLength / 8); new Uint8Array(f.buffer).set(u); return f; };
const loadFx = (name: string): Fx => JSON.parse(readFileSync(fileURLToPath(new URL(`./gf_gap_fixtures/${name}.json`, import.meta.url)), "utf8")) as Fx;

function fixture(name: string): GfGapSource {
  const fx = loadFx(name);
  let texels = 0;
  for (const c of fx.chains) texels = Math.max(texels, c.geom + 1 + Math.ceil(c.nCtrl / 4));
  const geom = new Float32Array(texels * 4);
  const kcv = fx.chains.map((c, i) => {
    writeGeomTable(geom, c.geom, c.total, c.count, c.closed, f64(c.calB64), 1e9, 0);
    return { ch: i, nCtrl: c.nCtrl, closed: c.closed, count: c.count, idx: 0, geom: c.geom, src0: 0, srcN: 0, total: c.total, arcPer: geom[c.geom * 4 + 1], fxDone: 1e9, paintOn: false } as unknown as KChain;
  });
  const kd = { stat: new Float32Array(0), geom, reveal: new Float32Array(0), paint: new Float32Array(0) } as unknown as KData;
  return {
    kd, kcv,
    chainSamples: fx.chains.map((c) => ({ positions: f32(c.posB64), count: c.count })),
    crossings: fx.crossings, fillHalf: fx.fillHalf, margin: fx.margin, fade: fx.fade,
    joints: new Map(fx.joints.map(([ch, ctrls]) => [ch, ctrls.map((ctrl) => ({ ctrl }))])),
    jointClear: fx.jointClear,
  };
}

/** Differing floats, bit for bit (NaN payloads and -0 count: the two sides run the same ops). */
function diffFloats(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) return -1;
  const ua = new Uint32Array(a.buffer, a.byteOffset, a.length), ub = new Uint32Array(b.buffer, b.byteOffset, b.length);
  let n = 0;
  for (let i = 0; i < ua.length; i++) if (ua[i] !== ub[i]) n++;
  return n;
}
const sha256 = (a: Float32Array): string => createHash("sha256").update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest("hex");

// ---------------------------------------------------------------------------
// The unchanged gap code, kept verbatim from gf_look.ts at master 27e918805
// (the renames gapPointAtRef / gapWindowRef / lookValidRef / GfGapTableRef and
// the callee swap inside GfGapTableRef.values are the only changes).
// crossing_gaps.ts's march constants, kept by value here (MARCH_STEP, GAP_EXIT_PAD, the uCap floors/reach).
const GAP_MARCH_STEP = 0.07;
const GAP_EXIT_PAD = 0.05;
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
/**
 * K1584 s8: how far (world, both as a distance and as arc along the under) the over's tangent point of a pair corner
 * may lie from the under's to count as the same corner's, and be projected onto the under (its fillet start there).
 */
const GAP_FILLET_REACH = 1.5;

/** Whether chain ch takes a label colour (samples, a chain view, controls). */
function lookValidRef(r: GfGapSource, ch: number): boolean {
  const sm = r.chainSamples[ch]; const c = r.kcv[ch];
  return !!sm && sm.count >= 1 && !!c && c.nCtrl >= 1;
}

function gapPointAtRef(S: GapSamples, arc: number, o: { x: number; y: number }): void {
  const a = S.closed ? ((arc % S.total) + S.total) % S.total : Math.max(0, Math.min(S.total, arc));
  const fi = Math.max(0, Math.min(S.closed ? S.count : S.count - 1, a / S.arcPer));
  const i0 = Math.floor(fi) % S.count;
  const i1 = S.closed ? (i0 + 1) % S.count : Math.min(i0 + 1, S.count - 1);
  const u = fi - Math.floor(fi);
  const P = S.positions;
  o.x = P[i0 * 2] + (P[i1 * 2] - P[i0 * 2]) * u;
  o.y = P[i0 * 2 + 1] + (P[i1 * 2 + 1] - P[i0 * 2 + 1]) * u;
}

/**
 * One crossing's window along the under thread (marchUnder's perp branch on the sample polylines):
 * [winNeg, winPos] of arc from the under centre. capNeg/capPos bound the march (the caller's neighbour
 * caps); a side whose distance never clears runs to its cap, as the solve's does.
 */
function gapWindowRef(su: GapSamples, so: GapSamples, uC: number, oC: number, fillHalf: number, margin: number, fade: number, capNeg: number, capPos: number, roomNeg = 1e6, roomPos = 1e6, oNeg = GAP_OVER_RANGE, oPos = GAP_OVER_RANGE, selfEx = 0, bRooms?: readonly number[], bPairs?: readonly number[]): number[] {
  // the over polyline's reach around the crossing (the march's caps stay inside it). K1460 s3: a self
  // crossing's over range stops at the split (today's oCapNeg / oCapPos), and a point within selfEx of
  // the under point's own arc is no over pass (today's polyDist exclusion): without both, the polyline
  // held the under pass itself, the distance never cleared and the window ran to its cap around a kink loop.
  const stepO = Math.max(1, Math.round(0.1 / so.arcPer)) * so.arcPer; // today's coarse march spacing
  const nO = Math.max(2, Math.round((oNeg + oPos) / stepO) + 1);
  const ox = new Float64Array(nO), oy = new Float64Array(nO), oa = new Float64Array(nO);
  const pt = { x: 0, y: 0 }, p0 = { x: 0, y: 0 }, p1 = { x: 0, y: 0 };
  for (let i = 0; i < nO; i++) { oa[i] = oC - oNeg + i * stepO; gapPointAtRef(so, oa[i], pt); ox[i] = pt.x; oy[i] = pt.y; }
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
  const dAt = (arcU: number, wantB = false): { d: number; sin: number } => {
    gapPointAtRef(su, arcU, pt);
    gapPointAtRef(su, arcU - su.arcPer, p0); gapPointAtRef(su, arcU + su.arcPer, p1);
    let tux = p1.x - p0.x, tuy = p1.y - p0.y;
    const lu = Math.hypot(tux, tuy) || 1; tux /= lu; tuy /= lu;
    const lx = pt.x - tuy * fillHalf, ly = pt.y + tux * fillHalf, rx = pt.x + tuy * fillHalf, ry = pt.y - tux * fillHalf;
    let bd = Infinity, bi = 0, bl = Infinity, br = Infinity;
    for (let i = 0; i + 1 < nO; i++) {
      if (selfEx > 0 && (near(oa[i], arcU) || near(oa[i + 1], arcU))) continue;
      const ax = ox[i], ay = oy[i], dx = ox[i + 1] - ax, dy = oy[i + 1] - ay;
      const l2 = dx * dx + dy * dy;
      const u = l2 > 0 ? Math.max(0, Math.min(1, ((pt.x - ax) * dx + (pt.y - ay) * dy) / l2)) : 0;
      const ex = pt.x - ax - dx * u, ey = pt.y - ay - dy * u, d2 = ex * ex + ey * ey;
      if (d2 < bd) { bd = d2; bi = i; }
      if (wantB) {
        const ul = l2 > 0 ? Math.max(0, Math.min(1, ((lx - ax) * dx + (ly - ay) * dy) / l2)) : 0;
        const elx = lx - ax - dx * ul, ely = ly - ay - dy * ul;
        bl = Math.min(bl, elx * elx + ely * ely);
        const ur = l2 > 0 ? Math.max(0, Math.min(1, ((rx - ax) * dx + (ry - ay) * dy) / l2)) : 0;
        const erx = rx - ax - dx * ur, ery = ry - ay - dy * ur;
        br = Math.min(br, erx * erx + ery * ery);
      }
    }
    bD[0] = Math.sqrt(bl); bD[1] = Math.sqrt(br);
    const oi = Math.max(0, Math.min(nO - 2, bi));
    let tox = ox[oi + 1] - ox[oi], toy = oy[oi + 1] - oy[oi];
    const lo = Math.hypot(tox, toy) || 1; tox /= lo; toy /= lo;
    return { d: Math.sqrt(bd), sin: Math.abs(tux * toy - tuy * tox) };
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
    for (let s = 0; ; s += GAP_MARCH_STEP) {
      const sc = Math.min(s, cap);
      const { d, sin } = dAt(uC + dir * sc, wantB);
      const cross = (lvl: number): number => Number.isNaN(prevD) || d === prevD ? sc : prevS + (sc - prevS) * ((lvl - prevD) / (d - prevD));
      if (Number.isNaN(sil) && d >= fillHalf) sil = cross(fillHalf);
      if (Number.isNaN(cut) && d >= fillHalf + margin) cut = cross(fillHalf + margin);
      if (wantB) for (let b = 0; b < 2; b++) {
        const db = bD[b], pb = prevB[b];
        const crossB = (lvl: number): number => Number.isNaN(pb) || db === pb ? sc : prevS + (sc - prevS) * ((lvl - pb) / (db - pb));
        if (Number.isNaN(silB[b]) && db >= fillHalf) silB[b] = crossB(fillHalf);
        if (Number.isNaN(cutB[b]) && db >= fillHalf + margin) cutB[b] = crossB(fillHalf + margin);
        if (Number.isNaN(endB[b]) && db >= fillHalf + margin + fade) endB[b] = crossB(fillHalf + margin + fade);
        prevB[b] = db;
      }
      if (Number.isNaN(all) && d >= allD) { all = cross(allD); allSin = sin; }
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
        for (let s = cutB[b]; s <= rm && clean; s += GAP_MARCH_STEP) { dAt(uC + dir * Math.min(s, cap), true); if (bD[b] >= fillHalf + margin + fade) clean = false; }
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

class GfGapTableRef {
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
    const D = r.kd;
    const G = D.geom;
    const nC = r.chainSamples.length;
    const sam = (ch: number): GapSamples | null => {
      if (ch < 0 || ch >= nC || !lookValidRef(r, ch)) return null;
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
    for (const e of cents) {
      if (!e) continue;
      const { x, su, so, uC, oC } = e;
      const self = x.overChain === x.underChain;
      // the neighbouring passes on the under chain (setupUnder's uCaps: NB_CLEAR, twins at half)
      let gapN = Infinity, gapP = Infinity, twinN = false, twinP = false;
      for (const o of cents) {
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
          const kmO = keptOf(x.overChain, so);
          rawO = [];
          for (let k = 0; k < so.count; k++) if (rawO[kmO[k]] === undefined) rawO[kmO[k]] = k;
        }
        gapPointAtRef(su, arc, pU);
        let best = Infinity, bx = 0, by = 0;
        for (let q = 0; q < jtO.length; q++) {
          if (jpO[q] !== x.underChain) continue;
          const f = jtO[q], i = Math.max(0, Math.min(rawO.length - 1, Math.floor(f))), j = Math.min(rawO.length - 1, i + 1);
          gapPointAtRef(so, (rawO[i] + Math.max(0, Math.min(1, f - i)) * (rawO[j] - rawO[i])) * so.arcPer, pO);
          const dd = (pO.x - pU.x) ** 2 + (pO.y - pU.y) ** 2;
          if (dd < best) { best = dd; bx = pO.x; by = pO.y; }
        }
        if (!(best < GAP_FILLET_REACH * GAP_FILLET_REACH)) return Number.NaN;
        let bd = Infinity, ba = arc;
        const n = Math.ceil(GAP_FILLET_REACH / su.arcPer);
        for (let i = -n; i <= n; i++) {
          const a2 = arc + i * su.arcPer;
          if (!su.closed && (a2 < 0 || a2 > su.total)) continue;
          gapPointAtRef(su, a2, pS);
          const dd = (pS.x - bx) ** 2 + (pS.y - by) ** 2;
          if (dd < bd) { bd = dd; ba = a2; }
        }
        let d = ba - uC;
        if (su.closed) { d = ((d % su.total) + su.total) % su.total; if (d > su.total / 2) d -= su.total; }
        return d;
      };
      if (jt) {
        // field vertex (kept index) -> its first raw sample, the arc the window marches in
        const km = keptOf(x.underChain, su), raw: number[] = [];
        for (let k = 0; k < su.count; k++) if (raw[km[k]] === undefined) raw[km[k]] = k;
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
      const gw = gapWindowRef(su, so, uC, oC, r.fillHalf, r.margin, r.fade, capN, capP, jRoomN, jRoomP, oRN, oRP, selfEx, perB ? bRoom : undefined, pairB);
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
        if (su.closed) { off = ((off % su.total) + su.total) % su.total; if (off > su.total / 2) off -= su.total; }
        return off;
      };
      for (let k = 0; k < su.count; k++) {
        const off = offOf(k);
        const v = (off >= 0 ? wp : wn) - Math.abs(off);
        if (v > tmp[k]) tmp[k] = v;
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
            gapPointAtRef(so, so.closed ? ((s % so.total) + so.total) % so.total : s, gpt);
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
    let nPos = 0;
    for (let ch = 0; ch < nC; ch++) if (lookValidRef(r, ch)) nPos += r.chainSamples[ch]!.count + (r.kcv[ch].closed ? 1 : 0);
    const len = Math.max(1, Math.ceil(nPos / GF_TW)) * GF_TW * 4;
    const V = out && out.length >= len ? out : new Float32Array(len);
    for (let i = 0; i < len; i += 4) { V[i] = -GAP_FAR; V[i + 1] = -1; V[i + 2] = 0; V[i + 3] = 0; }
    let pb = 0;
    for (let ch = 0; ch < nC; ch++) {
      if (!lookValidRef(r, ch)) continue;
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
    this.ms = performance.now() - t0;
    return V;
  }
}

function diffNums(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) return -1;
  let n = 0;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) n++;
  return n;
}
const samOf = (r: GfGapSource, ch: number): GapSamples => {
  const c = r.kcv[ch]; const sm = r.chainSamples[ch]!;
  return { positions: sm.positions, count: sm.count, closed: c.closed, total: r.kd.geom[c.geom * 4], arcPer: r.kd.geom[c.geom * 4 + 1] };
};

describe("K1643 s3: GfGapTable.values on frozen states of A, D and L (0 differing floats)", () => {
  for (const name of NAMES) {
    it(`${name}: bit-identical to the unchanged table, and to its recorded digest`, () => {
      const src = fixture(name);
      expect(loadFx(name).valuesSha).toBe(PINS[name]);
      const V = new GfGapTable().values(src);
      expect(sha256(V)).toBe(PINS[name]);
      expect(diffFloats(V, new GfGapTableRef().values(src))).toBe(0);
    }, 120000);
  }
});

describe("K1643 s3: gapWindow on the fixtures' crossings (centre, borders, self passes)", () => {
  for (const name of ["A_settled", "D_settled", "L_settled", "A_drag"]) {
    it(`${name}: every crossing's window bit-identical`, () => {
      const src = fixture(name);
      const D = src.kd;
      let diffs = 0, calls = 0;
      const cmp = (su: GapSamples, so: GapSamples, uC: number, oC: number, capN: number, capP: number, rN: number, rP: number, oN: number, oP: number, selfEx: number, bR?: readonly number[], bP?: readonly number[]): void => {
        calls++;
        diffs += diffNums(
          gapWindow(su, so, uC, oC, src.fillHalf, src.margin, src.fade, capN, capP, rN, rP, oN, oP, selfEx, bR, bP),
          gapWindowRef(su, so, uC, oC, src.fillHalf, src.margin, src.fade, capN, capP, rN, rP, oN, oP, selfEx, bR, bP));
      };
      for (const x of src.crossings) {
        const su = samOf(src, x.underChain), so = samOf(src, x.overChain);
        const uC = kArcOfCtrl(D, src.kcv[x.underChain], x.underCtrl), oC = kArcOfCtrl(D, src.kcv[x.overChain], x.overCtrl);
        cmp(su, so, uC, oC, 4.5, 4.5, 1e6, 1e6, GAP_OVER_RANGE, GAP_OVER_RANGE, 0);
        // per-border rooms (wantB: both borders marched too), with pair corners for the s12 clean path
        cmp(su, so, uC, oC, 4.5, 4.5, 1e6, 1e6, GAP_OVER_RANGE, GAP_OVER_RANGE, 0, [0.6, 0.45, 0.9, 0.55], [0.5, 1e6, 0.7, 1e6]);
        // joint-room caps (the side scales' floors)
        cmp(su, so, uC, oC, 4.5, 4.5, 0.8, 0.7, GAP_OVER_RANGE, GAP_OVER_RANGE, 0);
        if (x.overChain === x.underChain) {
          let fwd = uC - oC, bwd = oC - uC;
          if (su.closed) { fwd = ((fwd % su.total) + su.total) % su.total; bwd = su.total - fwd; }
          else { if (!(fwd > 0)) fwd = Infinity; if (!(bwd > 0)) bwd = Infinity; }
          const splitP = Math.max(0.12, bwd / 2 - 0.08), splitN = Math.max(0.12, fwd / 2 - 0.08);
          const selfEx = 2 * src.fillHalf + src.margin + src.fade + GAP_EXIT_PAD;
          cmp(su, so, uC, oC, 4.5, 4.5, 1e6, 1e6, Math.min(GAP_OVER_RANGE, splitP), Math.min(GAP_OVER_RANGE, splitN), selfEx);
          cmp(su, so, uC, oC, 4.5, 4.5, 1e6, 1e6, Math.min(GAP_OVER_RANGE, splitP), Math.min(GAP_OVER_RANGE, splitN), selfEx, [0.6, 0.45, 0.9, 0.55], [0.5, 1e6, 0.7, 1e6]);
        }
      }
      expect(calls).toBeGreaterThan(1000);
      expect(diffs).toBe(0);
    }, 120000);
  }
});

describe("K1643 s3: GfGapTable.values with joint arcs (per-border rooms, the corner rule)", () => {
  // a right-angle crossing with a pair corner past it (gf_gap.test.ts' stage-4 fixture's shape)
  const H = 0.13, MARGIN = 0.07, FADE = 0.14;
  const line = (x0: number, y0: number, x1: number, y1: number): { positions: Float32Array; count: number; total: number } => {
    const count = 201, positions = new Float32Array(count * 2);
    for (let k = 0; k < count; k++) { positions[2 * k] = x0 + ((x1 - x0) * k) / (count - 1); positions[2 * k + 1] = y0 + ((y1 - y0) * k) / (count - 1); }
    return { positions, count, total: Math.hypot(x1 - x0, y1 - y0) };
  };
  const over = line(10, -10, 10, 10), under = line(0, 0, 20, 0);
  const geom = new Float32Array(16);
  geom[0] = over.total; geom[1] = over.total / (over.count - 1); geom[4] = 0; geom[5] = over.total;
  geom[8] = under.total; geom[9] = under.total / (under.count - 1); geom[12] = 0; geom[13] = under.total;
  const kd = { stat: new Float32Array(4), geom, reveal: new Float32Array(4), paint: new Float32Array(4) } as unknown as KData;
  const kcv = [
    { ch: 0, nCtrl: 2, closed: false, geom: 0, total: over.total },
    { ch: 1, nCtrl: 2, closed: false, geom: 2, total: under.total },
  ] as unknown as KChain[];
  const src = (wedge: number): GfGapSource => ({
    kd, kcv,
    chainSamples: [{ positions: over.positions, count: over.count }, { positions: under.positions, count: under.count }],
    crossings: [{ overChain: 0, overCtrl: 0.5, underChain: 1, underCtrl: 0.5 }],
    fillHalf: H, margin: MARGIN, fade: FADE,
    joints: new Map([[1, [{ ctrl: 14 / under.total }]]]),
    jointArcs: new Map([[1, [10.42 / (under.total / (under.count - 1))]]]),
    jointLats: new Map([[1, [0]]]),
    jointPartners: new Map([[1, [0]]]),
    jointWedges: new Map([[1, [wedge]]]),
  });
  it("bit-identical with a pair corner, and with it flagged a wedge", () => {
    for (const w of [0, 1]) {
      const s = src(w);
      expect(diffFloats(new GfGapTable().values(s), new GfGapTableRef().values(s))).toBe(0);
    }
  });
});

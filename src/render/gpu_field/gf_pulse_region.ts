// K1649 s1: the pulses' screen region. On a frame whose only reason to draw is the pulses' clocks, gf
// redraws only the pixels those clocks can change (gf_app.ts frame(), GfPass.draw's clip). The clocks reach
// the pass only through lkPulse (gf_look.ts: uKPulseU, uKReachU), which is 0 unless the pixel's label sits on
// a sample GfDynTable.values flags: a sample inside a pulse arm's span, cJunction..cFar. So the region is
// those samples' box, padded by samples, inflated by the farthest a pixel can sit from its label (a
// segment's candidate reach, a junction fan's corner reach), in target pixels.

import { kArcOfCtrl, kArcU, kWrap, type KChain, type KData } from "../paint_math";
import type { GfPulseArm } from "./gf_look";
import type { GfMap } from "./gf_pass";
import type { GfTables } from "./tables";

export interface PulseRegionSource {
  kd: KData;
  kcv: KChain[];
  chainSamples: ({ positions: ArrayLike<number>; count: number } | null)[];
  paintPulses: readonly GfPulseArm[];
}

export type PxRect = [number, number, number, number];

/**
 * The world box [x0, y0, x1, y1] of the samples the pulse arms flag (GfDynTable.values' rule), each widened by
 * pad samples on both sides; null when no arm flags a sample or an arm's span is not finite (the caller then
 * draws whole).
 */
export function pulseSampleBox(r: PulseRegionSource, pad = 2): PxRect | null {
  const D = r.kd;
  const G = D.geom;
  const nC = r.chainSamples.length;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const p of r.paintPulses) {
    if (!(p.chain >= 0 && p.chain < nC)) continue;
    const sm = r.chainSamples[p.chain];
    const c = r.kcv[p.chain];
    if (!sm || sm.count < 1 || !c || c.nCtrl < 1) continue;
    const count = sm.count;
    const xy = sm.positions;
    const total = G[c.geom * 4];
    const arcPer = G[c.geom * 4 + 1];
    const aJ = kArcOfCtrl(D, c, p.cJunction);
    const aF = kArcOfCtrl(D, c, p.cFar);
    let span: number;
    let dirPos: boolean;
    if (c.closed) {
      dirPos = p.cFar > p.cJunction;
      const uJ = kArcU(D, c, p.cJunction);
      const uF = kArcU(D, c, p.cFar);
      span = dirPos ? uF - uJ : uJ - uF;
    } else {
      dirPos = aF >= aJ;
      span = Math.abs(aF - aJ);
    }
    if (!Number.isFinite(span) || !Number.isFinite(aJ) || !Number.isFinite(total) || !Number.isFinite(arcPer)) return null;
    if (span <= 1e-6) continue;
    for (let k = 0; k < count; k++) {
      const arc = k * arcPer;
      const d = c.closed ? kWrap(dirPos ? arc - aJ : aJ - arc, total) : dirPos ? arc - aJ : aJ - arc;
      if (d < 0 || d > span) continue;
      for (let j = k - pad; j <= k + pad; j++) {
        const i = c.closed ? ((j % count) + count) % count : Math.max(0, Math.min(count - 1, j));
        const x = xy[2 * i];
        const y = xy[2 * i + 1];
        if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x0 <= x1 && y0 <= y1 ? [x0, y0, x1, y1] : null;
}

/**
 * How far (world) a pixel can sit from its label's sample, generously: a segment pixel within the candidate
 * reach rc (h + W + 2aa) of its foot; a junction fan pixel within its corner's reach (kRmax + W + 3aa, a thru
 * corner kRV + W + 4aa) of the corner, which sits within that reach of the arm's junction sample: twice it.
 */
export function pulseReach(T: Pick<GfTables, "h" | "W" | "aa" | "rc" | "kRmax" | "kRV">): number {
  // every corner the arrays hold (the home retry's alternates included, whichever nK the pass draws with)
  let k = 0;
  for (const a of T.kRmax) if (a > k || !Number.isFinite(a)) k = Number.isFinite(a) ? a : Infinity;
  for (const b of T.kRV ?? []) if (b > k || !Number.isFinite(b)) k = Number.isFinite(b) ? b : Infinity;
  const e = T.W + 4 * T.aa;
  const R = Math.max(T.rc + T.h, 2 * (k + e)) + e;
  return Number.isFinite(R) ? R : Infinity;
}

/**
 * The target-pixel clip of a world box inflated by reach, through map (world x = map[0] fx + map[1], y =
 * map[2] fy + map[3], as GfPass.gridRect inverts it), padded by padPx, its edges on even pixels (whole 2x2
 * quads) and clamped to rect. May come back empty (x1 <= x0 or y1 <= y0): the box is off the target.
 */
export function pulseClip(box: PxRect, reach: number, map: GfMap, rect: PxRect, padPx = 4): PxRect {
  if (!Number.isFinite(reach)) return [rect[0], rect[1], rect[2], rect[3]];
  const wx = [box[0] - reach, box[2] + reach];
  const wy = [box[1] - reach, box[3] + reach];
  const fx = [(wx[0] - map[1]) / map[0], (wx[1] - map[1]) / map[0]];
  const fy = [(wy[0] - map[3]) / map[2], (wy[1] - map[3]) / map[2]];
  let x0 = Math.floor(Math.min(fx[0], fx[1])) - padPx;
  let y0 = Math.floor(Math.min(fy[0], fy[1])) - padPx;
  let x1 = Math.ceil(Math.max(fx[0], fx[1])) + padPx;
  let y1 = Math.ceil(Math.max(fy[0], fy[1])) + padPx;
  if (![x0, y0, x1, y1].every(Number.isFinite)) return [rect[0], rect[1], rect[2], rect[3]];
  x0 -= x0 & 1; y0 -= y0 & 1; x1 += x1 & 1; y1 += y1 & 1;
  x0 = Math.max(rect[0], x0); y0 = Math.max(rect[1], y0);
  x1 = Math.min(rect[2], x1); y1 = Math.min(rect[3], y1);
  return [x0, y0, Math.max(x0, x1), Math.max(y0, y1)];
}

// K1139 light-on (brief docs/design/K1139_lighton_brief.md): carry the pulse
// crests across a change of the pulse declaration, so a move keeps the light
// on. Pure (no pixi); paint_state.ts calls it from setPaint, and
// test/render/pulse_match.test.ts pins it.
//
// A crest train on a row is the set of points where its raw phase is 0 mod
// the spacing s: raw = dG + c (inward) or dG - c (outward), dG = dist0 + x,
// x the drawn distance from the row's junction end, c the side's clock plus
// the global SHIFT (paint_state.pulseShift, added to both clocks). A move
// re-roots the tree at the new head, so every row's dist0 (and some rows'
// orientation and direction) changes. The rows of the old and the new
// declaration that cover the same run are matched, and each one-ended pair
// whose crests run the same world way implies the shift that keeps its
// crests where they are. The shift most pairs agree on wins (the old shift
// when it does as well: physics drift moves no crest). Then:
// - a pair it keeps inherits the old row's fade state (settled, mostly);
// - a pair it cannot keep (the side branches at the junction a move left or
//   reached flip direction; a cycle's two-ended row) crossfades: XF fades
//   its crest train in over the floor while a GHOST train, the old one in
//   its old world direction and place (raw offset psi), fades out (a
//   two-ended pair's ghost is one train, linear along the new row's gA:
//   before stage 2 it had none, and the old crests vanished at the tap);
// - a new row with no match joined the lit tree and fades in whole;
// - an old row with no match left it, and stays declared as an OUT row that
//   fades out whole, its crests held in place (psi; a two-ended row shifts
//   its two distances instead).
// The first declaration after none starts settled: the global fade-in
// (pulseBorn) covers it, as before.
// Only a MOVE votes (k.moved: the head changed between declarations). Any
// other re-declaration (the knot settling, a far arm entering or leaving the
// reach, a redraw) keeps the shift and takes the new rows as master's: a
// load re-declared A_4's tree with dist0 2.18 -> 3.35 and voted a shift of
// 1.17 with no move made (stage 2, votes.mjs), so its still was no longer
// master's frame.

import { PAINT_CONST, PULSE_FLAG } from "../paint_const";
import type { PulseArm } from "../ribbon_renderer";

export interface PulseClock {
  // The unshifted clocks now (world): inward and outward trains.
  cIn: number;
  cOut: number;
  spacing: number;
  // The shift in force before this declaration.
  shift: number;
  // The fade clock now (paint_state: paintClock - fadeBase + 1).
  rel: number;
  // The head changed since the rows in force were declared (a move, an
  // undo, a restart). Only then does a vote run.
  moved: boolean;
}

export interface PulseMatch {
  rows: PulseArm[];
  shift: number;
  fading: boolean;
}

// A pair whose implied shift is within MATCH_TOL world of the chosen one is
// kept (its crests move at most that far).
export const MATCH_TOL = 0.02;

const F = PULSE_FLAG;

export function wrapS(x: number, s: number): number {
  return x - s * Math.floor(x / s);
}

function cdist(a: number, b: number, s: number): number {
  const d = wrapS(a - b, s);
  return Math.min(d, s - d);
}

// Signed representative of a - b mod s in [-s/2, s/2).
function sdiff(a: number, b: number, s: number): number {
  const d = wrapS(a - b + 0.5 * s, s) - 0.5 * s;
  return d;
}

function keyOf(p: PulseArm): string {
  const lo = Math.min(p.cJunction, p.cFar);
  const hi = Math.max(p.cJunction, p.cFar);
  return p.chain + ":" + lo.toFixed(3) + ":" + hi.toFixed(3);
}

export function rowFade(p: PulseArm, rel: number): number {
  const b = p.born ?? 0;
  if (!(b > 0.5)) return 1;
  const t = Math.min(1, Math.max(0, (rel - b) / PAINT_CONST.PULSE_FADE_IN));
  return t * t * (3 - 2 * t);
}

function settled(p: PulseArm): PulseArm {
  const q: PulseArm = { ...p };
  delete q.born;
  delete q.fx;
  delete q.psi;
  delete q.gc;
  delete q.ga;
  return q;
}

export function matchPulses(
  old: readonly PulseArm[],
  next: readonly PulseArm[],
  k: PulseClock,
  spanOf: (p: PulseArm) => number
): PulseMatch {
  const s = k.spacing;
  const clk = (dir: number): number => (dir > 0 ? k.cIn : k.cOut);
  const live = old.filter((p) => ((p.fx ?? 0) & F.OUT) === 0);
  if (live.length === 0) {
    // Nothing was lit (a load, a finish, a reset): start settled.
    return { rows: next.map(settled), shift: k.shift, fading: false };
  }
  const byKey = new Map<string, PulseArm>();
  for (const p of live) byKey.set(keyOf(p), p);
  // No move (the head is where it was: the knot settling, a hover, a redraw,
  // arms entering or leaving the reach as runs stretch): master's rows, any
  // fade in flight carried, the shift kept; an arm that joined fades in and
  // one that left fades out, and a kept arm whose crests would turn round
  // (a cycle's nearer end changing as it settles) does both. A vote here
  // follows the settling arms' dist0 (every arm past a stretching run drifts
  // by the same amount and outvotes the arms before it) and drifts the
  // phase, so a still with no move would no longer be master's frame.
  if (!k.moved) {
    let fading = false;
    const kept = new Set<PulseArm>();
    const rows = next.map((n) => {
      const f = byKey.get(keyOf(n));
      const o =
        f &&
        !kept.has(f) &&
        f.inward === n.inward &&
        !!f.two === !!n.two &&
        !!f.inwardB === !!n.inwardB
          ? f
          : undefined;
      if (!o) {
        fading = true;
        return { ...settled(n), born: k.rel };
      }
      kept.add(o);
      const q = settled(n);
      if ((o.born ?? 0) > 0.5 && rowFade(o, k.rel) < 1) {
        q.born = o.born;
        if (o.fx !== undefined) q.fx = o.fx;
        if (o.psi !== undefined) q.psi = o.psi;
        fading = true;
      }
      return q;
    });
    for (const o of old) {
      const isOut = ((o.fx ?? 0) & F.OUT) !== 0;
      if (isOut && rowFade(o, k.rel) < 1) {
        rows.push(o);
        fading = true;
      } else if (!isOut && !kept.has(o)) {
        // Left the lit tree with no move: fade out where it is.
        rows.push({ ...o, born: k.rel, fx: F.OUT, psi: 0 });
        fading = true;
      }
    }
    return { rows, shift: k.shift, fading };
  }
  // A train's phase constant in the new row's coordinate x: raw(x) = x + K
  // (mod s, up to sign) for a train of direction dir (+1 inward) on a row
  // with distance d0, offset psi and orientation a (-1 = reversed) on a run
  // of drawn length S.
  const trainK = (a: number, S: number, d0: number, dir: number, psi: number, shift: number): number =>
    a * (d0 + (a < 0 ? S : 0)) + a * dir * (clk(dir) + shift) + a * psi;
  // K1139 flip: where the light a ghost carries was lit, as its distance
  // from the old head along the new row, x = gc + ga * gA (gA the new
  // row's dist0 + d): the ghost keeps the reach it had (kPulseCrest), as an
  // OUT row does. src picks the old light: o's own ghost (its map, or none),
  // o's main train or side A (x = its gA), or a two-ended o's side B
  // (x = its gB). A point's gA on o is m0 + a * its gA on n.
  const ghostMap = (o: PulseArm, n: PulseArm, a: number, S: number, src: "ghost" | "A" | "B"): { gc?: number; ga?: number } => {
    let bc = 0;
    let ba = 1;
    if (src === "ghost") {
      if (o.gc === undefined || o.ga === undefined) return {};
      bc = o.gc;
      ba = o.ga;
    } else if (src === "B") {
      bc = (o.dB ?? 0) + S + (o.dist0 ?? 0);
      ba = -1;
    }
    const m0 = a > 0 ? (o.dist0 ?? 0) - (n.dist0 ?? 0) : (o.dist0 ?? 0) + S + (n.dist0 ?? 0);
    return { gc: bc + ba * m0, ga: ba * a };
  };
  // The offset a new train of direction dir needs to land on phase K.
  const psiFor = (K: number, d0n: number, dir: number, shift: number): number =>
    wrapS(K - d0n - dir * (clk(dir) + shift), s);

  interface Pair {
    n: PulseArm;
    o: PulseArm | null;
    a: number;
    S: number;
    one: boolean;
    implied: number | null;
  }
  const pairs: Pair[] = [];
  const used = new Set<PulseArm>();
  for (const n of next) {
    const o = byKey.get(keyOf(n)) ?? null;
    if (o) used.add(o);
    const one = !n.two && !(o && o.two);
    let a = 1;
    let S = 0;
    let implied: number | null = null;
    if (o) {
      a = Math.abs(o.cJunction - n.cJunction) < 1e-3 ? 1 : -1;
      S = spanOf(n);
      if (one && Number.isFinite(S)) {
        const sO = o.inward ? 1 : -1;
        const sN = n.inward ? 1 : -1;
        if (sN === a * sO) {
          // Main train continuity: psiFor(...) = 0 with shift = implied.
          const K = trainK(a, S, o.dist0 ?? 0, sO, 0, k.shift);
          implied = wrapS(sN * (K - (n.dist0 ?? 0)) - clk(sN), s);
        }
      }
    }
    pairs.push({ n, o, a, S, one, implied });
  }
  // The shift most pairs agree on; the old one when it does as well.
  const cands = pairs.filter((p) => p.implied !== null).map((p) => p.implied as number);
  let shift = k.shift;
  if (cands.length > 0) {
    const votes = (x: number): number => cands.filter((c) => cdist(c, x, s) < MATCH_TOL).length;
    let best = k.shift;
    let bestV = votes(k.shift);
    for (const c of cands) {
      const v = votes(c);
      if (v > bestV) {
        best = c;
        bestV = v;
      }
    }
    shift = best;
  }
  const dShift = sdiff(shift, k.shift, s);
  const rows: PulseArm[] = [];
  let fading = false;
  for (const p of pairs) {
    const { n, o, a, S } = p;
    if (!o) {
      // Joined the lit tree: fade in whole.
      rows.push({ ...settled(n), born: k.rel });
      fading = true;
      continue;
    }
    const oFx = o.fx ?? 0;
    if (p.implied !== null && cdist(p.implied, shift, s) < MATCH_TOL) {
      // Kept: inherit the old row's fade, its ghost carried over.
      const q = settled(n);
      // K1139 flip: a mapped row stays as it is past its fade until the
      // move's dot lands (paint_state settlePulseFades holds it).
      if ((o.born ?? 0) > 0.5 && (rowFade(o, k.rel) < 1 || o.gc !== undefined)) {
        q.born = o.born;
        if (oFx & F.GHOST) {
          const gO = oFx & F.GHOST_IN ? 1 : -1;
          const K = trainK(a, S, o.dist0 ?? 0, gO, o.psi ?? 0, k.shift);
          const gN = a * gO;
          q.fx = F.XF | F.GHOST | (gN > 0 ? F.GHOST_IN : 0);
          q.psi = psiFor(K, n.dist0 ?? 0, gN, shift);
          Object.assign(q, ghostMap(o, n, a, S, "ghost"));
        } else if (oFx & F.XF) q.fx = F.XF;
        fading = true;
      }
      rows.push(q);
      continue;
    }
    if (!p.one || !Number.isFinite(S)) {
      // A two-ended row: unchanged rows stay (their ghost too), others
      // crossfade from ONE old train, a ghost that runs along the new row's
      // gA over the whole run (kPulseV2): the old row's ghost while that
      // still dominates, a one-ended row's train, or the side of a
      // two-ended row that held more of the run (its other side, and the
      // old ridge's fade, are not carried: light-on stage 2).
      const same =
        dShift === 0 &&
        o.cJunction === n.cJunction &&
        o.cFar === n.cFar &&
        o.inward === n.inward &&
        !!o.two === !!n.two &&
        (o.dist0 ?? 0) === (n.dist0 ?? 0) &&
        (o.dB ?? 0) === (n.dB ?? 0) &&
        !!o.inwardB === !!n.inwardB;
      if (same) {
        const q = settled(n);
        if ((o.born ?? 0) > 0.5 && (rowFade(o, k.rel) < 1 || o.gc !== undefined)) {
          q.born = o.born;
          q.fx = oFx & (F.XF | F.GHOST | F.GHOST_IN);
          if (oFx & F.GHOST) Object.assign(q, { psi: o.psi ?? 0 }, ghostMap(o, n, a, S, "ghost"));
          fading = true;
        }
        rows.push(q);
      } else if (Number.isFinite(S)) {
        const useGhost = (oFx & F.GHOST) !== 0 && rowFade(o, k.rel) < 0.5;
        let K: number;
        let gN: number;
        let src: "ghost" | "A" | "B";
        if (useGhost || !o.two) {
          const gO = useGhost ? (oFx & F.GHOST_IN ? 1 : -1) : o.inward ? 1 : -1;
          K = trainK(a, S, o.dist0 ?? 0, gO, useGhost ? o.psi ?? 0 : 0, k.shift);
          gN = a * gO;
          src = useGhost ? "ghost" : "A";
        } else if (((o.dB ?? 0) + S - (o.dist0 ?? 0)) / 2 >= S / 2) {
          // Side A held more of the run (the old ridge at or past its middle).
          const gO = o.inward ? 1 : -1;
          K = trainK(a, S, o.dist0 ?? 0, gO, 0, k.shift);
          gN = a * gO;
          src = "A";
        } else {
          // Side B: a train from the far end, so reversed against the row.
          const gO = o.inwardB ? 1 : -1;
          K = trainK(-a, S, o.dB ?? 0, gO, 0, k.shift);
          gN = -a * gO;
          src = "B";
        }
        rows.push({
          ...settled(n),
          born: k.rel,
          fx: F.XF | F.GHOST | (gN > 0 ? F.GHOST_IN : 0),
          psi: psiFor(K, n.dist0 ?? 0, gN, shift),
          ...ghostMap(o, n, a, S, src),
        });
        fading = true;
      } else {
        rows.push({ ...settled(n), born: k.rel, fx: F.XF });
        fading = true;
      }
      continue;
    }
    // Crossfade from the old train, or from its ghost while that still
    // dominates (a second move inside the fade).
    const useGhost = (oFx & F.GHOST) !== 0 && rowFade(o, k.rel) < 0.5;
    const gO = useGhost ? (oFx & F.GHOST_IN ? 1 : -1) : o.inward ? 1 : -1;
    const K = trainK(a, S, o.dist0 ?? 0, gO, useGhost ? o.psi ?? 0 : 0, k.shift);
    const gN = a * gO;
    rows.push({
      ...settled(n),
      born: k.rel,
      fx: F.XF | F.GHOST | (gN > 0 ? F.GHOST_IN : 0),
      psi: psiFor(K, n.dist0 ?? 0, gN, shift),
      ...ghostMap(o, n, a, S, useGhost ? "ghost" : "A"),
    });
    fading = true;
  }
  // Rows that left the lit tree fade out where they are.
  const outs: PulseArm[] = [];
  for (const o of old) {
    const oFx = o.fx ?? 0;
    const isOut = (oFx & F.OUT) !== 0;
    if (!isOut && used.has(o)) continue;
    if (isOut && rowFade(o, k.rel) >= 1) continue;
    const q: PulseArm = { ...o };
    delete q.gc;
    delete q.ga;
    if (!isOut) {
      q.born = k.rel;
      q.fx = F.OUT;
      q.psi = 0;
    }
    if (o.two) {
      // Shift the two distances so both trains stay put.
      q.dist0 = (o.dist0 ?? 0) - (o.inward ? 1 : -1) * dShift;
      q.dB = (o.dB ?? 0) - (o.inwardB ? 1 : -1) * dShift;
    } else {
      q.psi = wrapS((q.psi ?? 0) - (o.inward ? 1 : -1) * dShift, s);
    }
    outs.push(q);
    fading = true;
  }
  return { rows: rows.concat(outs), shift: wrapS(shift, s), fading };
}

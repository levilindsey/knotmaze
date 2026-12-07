// K1139 light-on: matchPulses keeps crests in place across a change of the
// pulse declaration (src/render/ribbon/pulse_match.ts). Each case builds an
// old and a new declaration on runs of drawn length S, then reads the crest
// trains' WORLD positions (w along the run from its lower-ctrl end) before
// and after, from the same raw-phase formula the shaders use.
import { describe, expect, it } from "vitest";
import { PAINT_CONST, PULSE_FLAG } from "../../src/render/paint_const";
import { matchPulses, MATCH_TOL, rowFade, wrapS, type PulseClock } from "../../src/render/ribbon/pulse_match";
import type { PulseArm } from "../../src/render/ribbon_renderer";

const F = PULSE_FLAG;
const S = 10;
const spanOf = (): number => S;
const K: PulseClock = { cIn: 1.1, cOut: 0.7, spacing: 1.6, shift: 0.2, rel: 5, moved: true };
// The same clock with the head where it was (no move: no vote).
const KS: PulseClock = { ...K, moved: false };

function arm(chain: number, cJunction: number, cFar: number, inward: boolean, dist0 = 0, extra: Partial<PulseArm> = {}): PulseArm {
  return { chain, cJunction, cFar, inward, hovered: false, dist0, ...extra };
}

// The row's raw phase at world w (paint_glsl kPulseCrestF): the main train,
// or the ghost train (XF | GHOST rows).
function raw(p: PulseArm, w: number, shift: number, ghost = false): number {
  const x = p.cJunction < p.cFar ? w : S - w;
  const dG = (p.dist0 ?? 0) + x;
  const fx = p.fx ?? 0;
  const cIn = K.cIn + shift;
  const cOut = K.cOut + shift;
  if (ghost) return dG + (fx & F.GHOST_IN ? cIn : -cOut) + (p.psi ?? 0);
  return (p.inward ? dG + cIn : dG - cOut) + (fx & F.OUT ? (p.psi ?? 0) : 0);
}

// Crest positions (raw = 0 mod s) along [0, S], sorted.
function crests(p: PulseArm, shift: number, ghost = false): number[] {
  const s = K.spacing;
  const r0 = raw(p, 0, shift, ghost);
  const sig = raw(p, 1, shift, ghost) - r0;
  const out: number[] = [];
  for (let m = -20; m <= 20; m++) {
    const w = (m * s - r0) / sig;
    if (w >= 0 && w <= S) out.push(w);
  }
  return out.sort((a, b) => a - b);
}

// World direction a train's crests move as the clocks advance (+1 = toward
// larger w).
function drift(p: PulseArm, shift: number, ghost = false): number {
  const fx = p.fx ?? 0;
  const dir = ghost ? (fx & F.GHOST_IN ? 1 : -1) : p.inward ? 1 : -1;
  // raw grows with the clock by dir; a crest keeps raw, so x moves by -dir.
  const sgnX = p.cJunction < p.cFar ? 1 : -1;
  void shift;
  return -dir * sgnX;
}

function expectSameCrests(a: number[], b: number[]): void {
  expect(b.length).toBe(a.length);
  a.forEach((w, i) => expect(Math.abs(b[i] - w)).toBeLessThan(1e-9));
}

describe("matchPulses (K1139 light-on)", () => {
  it("starts settled after no declaration", () => {
    const next = [arm(0, 0, 10, true), arm(1, 0, 10, false)];
    const m = matchPulses([], next, K, spanOf);
    expect(m.fading).toBe(false);
    expect(m.shift).toBe(K.shift);
    for (const r of m.rows) expect(r.born ?? 0).toBe(0);
  });

  it("keeps a row whose head distance changes: crests stay, no fade", () => {
    const old = [arm(0, 0, 10, true, 3)];
    const next = [arm(0, 0, 10, true, 0)];
    const m = matchPulses(old, next, K, spanOf);
    expect(m.rows).toHaveLength(1);
    expect(m.rows[0].born ?? 0).toBe(0);
    expect(m.fading).toBe(false);
    expectSameCrests(crests(old[0], K.shift), crests(m.rows[0], m.shift));
  });

  it("keeps a row the move reverses (the walked run): crests stay, same world drift", () => {
    const old = [arm(0, 0, 10, true, 0)];
    const next = [arm(0, 10, 0, false, 0)];
    const m = matchPulses(old, next, K, spanOf);
    expect(m.rows[0].born ?? 0).toBe(0);
    expectSameCrests(crests(old[0], K.shift), crests(m.rows[0], m.shift));
    expect(drift(m.rows[0], m.shift)).toBe(drift(old[0], K.shift));
  });

  it("crossfades a row whose crests flip direction, its ghost where the old crests were", () => {
    const old = [arm(0, 0, 10, true, 2)];
    const next = [arm(0, 0, 10, false, 0)];
    const m = matchPulses(old, next, K, spanOf);
    const r = m.rows[0];
    expect(r.born).toBe(K.rel);
    expect((r.fx ?? 0) & (F.XF | F.GHOST)).toBe(F.XF | F.GHOST);
    expect(m.fading).toBe(true);
    expectSameCrests(crests(old[0], K.shift), crests(r, m.shift, true));
    expect(drift(r, m.shift, true)).toBe(drift(old[0], K.shift));
  });

  it("fades in a row that joined the lit tree, whole", () => {
    const old = [arm(0, 0, 10, true, 0)];
    const next = [arm(0, 0, 10, true, 0), arm(1, 0, 10, false, 0)];
    const m = matchPulses(old, next, K, spanOf);
    const joined = m.rows.find((r) => r.chain === 1) as PulseArm;
    expect(joined.born).toBe(K.rel);
    expect(joined.fx ?? 0).toBe(0);
    expect(m.rows.find((r) => r.chain === 0)?.born ?? 0).toBe(0);
  });

  it("fades out a row that left, its crests held in place under the new shift", () => {
    const old = [arm(0, 0, 10, true, 3), arm(1, 0, 10, true, 1)];
    const next = [arm(0, 0, 10, true, 0)];
    const m = matchPulses(old, next, K, spanOf);
    expect(m.shift).not.toBeCloseTo(K.shift, 6);
    const out = m.rows.find((r) => r.chain === 1) as PulseArm;
    expect(out.fx).toBe(F.OUT);
    expect(out.born).toBe(K.rel);
    expectSameCrests(crests(old[1], K.shift), crests(out, m.shift));
    // Once faded, the next declaration drops it.
    const later = { ...K, shift: m.shift, rel: K.rel + PAINT_CONST.PULSE_FADE_IN + 0.01 };
    expect(rowFade(out, later.rel)).toBe(1);
    const m2 = matchPulses(m.rows, next, later, spanOf);
    expect(m2.rows.some((r) => r.chain === 1)).toBe(false);
  });

  it("takes the shift most rows agree on; a dissenting row crossfades", () => {
    // Rows 0 and 1 both imply a shift of +3 (their head distance fell by 3);
    // row 2's fell by 1.
    const old = [arm(0, 0, 10, true, 3), arm(1, 0, 10, true, 3), arm(2, 0, 10, true, 1)];
    const next = [arm(0, 0, 10, true, 0), arm(1, 0, 10, true, 0), arm(2, 0, 10, true, 0)];
    const m = matchPulses(old, next, K, spanOf);
    const dw = wrapS(m.shift - (K.shift + 3), K.spacing);
    expect(Math.min(dw, K.spacing - dw)).toBeLessThan(MATCH_TOL);
    for (const c of [0, 1]) {
      const r = m.rows.find((q) => q.chain === c) as PulseArm;
      expect(r.born ?? 0).toBe(0);
      expectSameCrests(crests(old[c], K.shift), crests(r, m.shift));
    }
    const r2 = m.rows.find((q) => q.chain === 2) as PulseArm;
    expect((r2.fx ?? 0) & F.GHOST).toBe(F.GHOST);
    expectSameCrests(crests(old[2], K.shift), crests(r2, m.shift, true));
  });

  it("keeps the old shift when nothing moved (physics drift moves no crest)", () => {
    const old = [arm(0, 0, 10, true, 2), arm(1, 0, 10, false, 2)];
    const m = matchPulses(old, old.map((p) => ({ ...p })), K, spanOf);
    expect(m.shift).toBeCloseTo(K.shift, 12);
    expect(m.fading).toBe(false);
  });

  it("re-declares the same tree as master's rows: settling drift votes no shift", () => {
    // Two rows drift 0.05 (the knot settling), one does not: a vote would
    // take the drift as a shift and crossfade the third row (A_4's head
    // arms differed from master in a still with no move).
    const old = [arm(0, 0, 10, true, 2), arm(1, 0, 10, false, 2), arm(2, 0, 10, true, 0)];
    const next = [arm(0, 0, 10, true, 2.05), arm(1, 0, 10, false, 2.05), arm(2, 0, 10, true, 0)];
    const m = matchPulses(old, next, KS, spanOf);
    expect(m.shift).toBe(K.shift);
    expect(m.fading).toBe(false);
    for (const r of m.rows) {
      expect(r.born ?? 0).toBe(0);
      expect(r.fx ?? 0).toBe(0);
      expect(r.psi ?? 0).toBe(0);
    }
    expect(m.rows.map((r) => r.dist0)).toEqual([2.05, 2.05, 0]);
  });

  it("votes no shift with no move however far the rows drift (A_4's load)", () => {
    // Stage 2, votes.mjs on A_4: during the load the runs stretched (dist0
    // 2.18 -> 3.35 on every arm past the head's run) and the reach dropped
    // the far arms. A vote took 1.17 as the shift with no move made. With
    // the head unchanged the shift stays and the kept rows are master's.
    const old = [arm(0, 0, 6, false, 0), arm(0, 6, 22, false, 2.18), arm(1, 48, 40, false, 2.18), arm(2, 2, 0, false, 6.09)];
    const next = [arm(0, 0, 6, false, 0), arm(0, 6, 22, false, 3.35), arm(1, 48, 40, false, 3.35)];
    const m = matchPulses(old, next, KS, spanOf);
    expect(m.shift).toBe(K.shift);
    expect(m.rows.slice(0, 3).every((r) => (r.born ?? 0) === 0 && (r.fx ?? 0) === 0 && (r.psi ?? 0) === 0)).toBe(true);
    expect(m.rows.slice(0, 3).map((r) => r.dist0)).toEqual([0, 3.35, 3.35]);
    expect(m.rows[3].chain).toBe(2);
    expect((m.rows[3].fx ?? 0) & PULSE_FLAG.OUT).toBe(PULSE_FLAG.OUT);
    // The same declaration after a move votes (the drift reads as a shift).
    expect(matchPulses(old, next, K, spanOf).shift).not.toBe(K.shift);
  });

  it("crossfades a kept row whose crests turn round with no move", () => {
    // A cycle's nearer end changing as the knot settles: the row's crests
    // would jump; the new one fades in and the old one fades out in place.
    const old = [arm(0, 0, 10, true, 2), arm(1, 0, 10, false, 2)];
    const next = [arm(0, 0, 10, true, 2), arm(1, 0, 10, true, 3)];
    const m = matchPulses(old, next, KS, spanOf);
    expect(m.shift).toBe(K.shift);
    expect(m.fading).toBe(true);
    expect(m.rows[0].born ?? 0).toBe(0);
    expect(m.rows[1].born).toBe(K.rel);
    expect(m.rows[2].chain).toBe(1);
    expect((m.rows[2].fx ?? 0) & PULSE_FLAG.OUT).toBe(PULSE_FLAG.OUT);
    expectSameCrests(crests(old[1], K.shift), crests(m.rows[2], m.shift));
  });

  it("keeps the shift when a far arm joins or leaves with no move", () => {
    // The knot settling moves a far arm into the reach and another out of
    // it while the rest drift: no vote, the joined arm fades in, the left
    // one fades out, the kept ones stay settled.
    const old = [arm(0, 0, 10, true, 2), arm(1, 0, 10, false, 2), arm(2, 0, 10, true, 0), arm(4, 0, 10, true, 6)];
    const next = [arm(0, 0, 10, true, 2.1), arm(1, 0, 10, false, 2.1), arm(2, 0, 10, true, 0), arm(3, 0, 10, true, 5)];
    const m = matchPulses(old, next, KS, spanOf);
    expect(m.shift).toBe(K.shift);
    expect(m.fading).toBe(true);
    expect(m.rows.slice(0, 3).every((r) => (r.born ?? 0) === 0 && (r.fx ?? 0) === 0)).toBe(true);
    expect(m.rows[3].chain).toBe(3);
    expect(m.rows[3].born).toBe(K.rel);
    expect(m.rows[4].chain).toBe(4);
    expect((m.rows[4].fx ?? 0) & PULSE_FLAG.OUT).toBe(PULSE_FLAG.OUT);
  });

  it("carries a fading row's fade into a second move", () => {
    const old = [arm(0, 0, 10, true, 2)];
    const m1 = matchPulses(old, [arm(0, 0, 10, false, 0)], K, spanOf);
    const k2 = { ...K, shift: m1.shift, rel: K.rel + 0.1 };
    const m2 = matchPulses(m1.rows, [arm(0, 0, 10, false, 1)], k2, spanOf);
    const r = m2.rows[0];
    // Kept by the shift vote: it inherits born, and its ghost stays put.
    expect(r.born).toBe(K.rel);
    expectSameCrests(crests(m1.rows[0], m1.shift, true), crests(r, m2.shift, true));
  });

  // Stage 2 (rt.mjs's "ghost worst Infinity" on e238/e167): a pair with a
  // two-ended row had no ghost, so its old crests vanished at the tap. Its
  // ghost is one linear train along the new row's gA (kPulseV2 offsets side
  // B's by gA - gB), which `raw(..., true)` reads.
  const twoArm = (cJ: number, cF: number, inward: boolean, d0: number, dB: number, inwardB: boolean): PulseArm =>
    arm(0, cJ, cF, inward, d0, { two: true, dB, inwardB });

  it("crossfades one-ended to two-ended with a ghost where the old crests were", () => {
    const old = [arm(0, 0, 10, true, 2)];
    for (const next of [[twoArm(0, 10, false, 0, 3, true)], [twoArm(10, 0, false, 1, 3, true)]]) {
      const m = matchPulses(old, next, K, spanOf);
      const r = m.rows[0];
      expect(r.born).toBe(K.rel);
      expect((r.fx ?? 0) & (F.XF | F.GHOST)).toBe(F.XF | F.GHOST);
      expect(m.fading).toBe(true);
      expectSameCrests(crests(old[0], K.shift), crests(r, m.shift, true));
      expect(drift(r, m.shift, true)).toBe(drift(old[0], K.shift));
    }
  });

  it("crossfades two-ended rows from the side that held more of the run", () => {
    // Side A holds 0..7.5 (ridge (dB + S - dist0) / 2): its train is the ghost.
    const oldA = [twoArm(0, 10, true, 1, 6, false)];
    // Side B holds 2.5..10: its train runs from the far end (ctrl 10).
    const oldB = [twoArm(0, 10, true, 6, 1, false)];
    const sideA = arm(0, 0, 10, true, 1);
    const sideB = arm(0, 10, 0, false, 1);
    const cases: [PulseArm[], PulseArm, PulseArm[]][] = [
      [oldA, sideA, [arm(0, 0, 10, false, 0)]],
      [oldA, sideA, [twoArm(10, 0, true, 2, 4, true)]],
      [oldB, sideB, [arm(0, 10, 0, true, 3)]],
      [oldB, sideB, [twoArm(0, 10, true, 4, 2, true)]],
    ];
    for (const [old, side, next] of cases) {
      const m = matchPulses(old, next, K, spanOf);
      const r = m.rows[0];
      expect((r.fx ?? 0) & (F.XF | F.GHOST)).toBe(F.XF | F.GHOST);
      expectSameCrests(crests(side, K.shift), crests(r, m.shift, true));
      expect(drift(r, m.shift, true)).toBe(drift(side, K.shift));
    }
  });

  it("keeps a two-ended row's ghost through a re-declaration and a second move", () => {
    const old = [arm(0, 0, 10, true, 2)];
    const next = [twoArm(0, 10, false, 0, 3, true)];
    const m1 = matchPulses(old, next, K, spanOf);
    // The same rows again, no move: the ghost and its fade stay.
    const ks = { ...KS, shift: m1.shift, rel: K.rel + 0.05 };
    const m2 = matchPulses(m1.rows, next, ks, spanOf);
    expect(m2.rows[0].born).toBe(K.rel);
    expect((m2.rows[0].fx ?? 0) & F.GHOST).toBe(F.GHOST);
    expectSameCrests(crests(old[0], K.shift), crests(m2.rows[0], m2.shift, true));
    // A second move while the first ghost still dominates: that ghost carries on.
    const k3 = { ...K, shift: m2.shift, rel: K.rel + 0.1 };
    const m3 = matchPulses(m2.rows, [twoArm(0, 10, true, 1, 2, false)], k3, spanOf);
    expectSameCrests(crests(old[0], K.shift), crests(m3.rows[0], m3.shift, true));
  });
});

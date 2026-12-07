// K1139 light-on stage 2: a scene capture carries the pulses' matched state
// (paint_state.ts capturePulse / restorePulse; ribbon_renderer.ts captureScene /
// restoreScene). A restored scene paints the same pulses: the same effective
// rows and the same pulse uniforms at the same clock, main's identical
// re-declaration after the restore does not re-match, and the next move
// matches the same way on both pages.
import { describe, expect, it } from "vitest";
import { PaintState, type PulseCapture } from "../../src/render/ribbon/paint_state";
import { PAINT_CONST, PULSE_FLAG } from "../../src/render/paint_const";
import type { PulseArm, RibbonRenderer } from "../../src/render/ribbon_renderer";

function arm(chain: number, cJunction: number, cFar: number, inward: boolean, dist0 = 0): PulseArm {
  return { chain, cJunction, cFar, inward, hovered: false, dist0 };
}

// A façade stub: what setPaint's pulse path reads. No palette mode (no KPAINT
// write), and the route key already at an empty declaration's.
function part(): PaintState {
  const r = { pulseSpacing: 2.5, pulseReach: 3, style: { paletteMode: false }, routeKey: "[]|[]" };
  const ps = new PaintState(r as unknown as RibbonRenderer);
  // Node has no scene geometry: every row is 10 world long.
  (ps as unknown as { pulseRowSpan: () => number }).pulseRowSpan = () => 10;
  return ps;
}

// The fields the capture carries, read back from a part.
function state(ps: PaintState): PulseCapture {
  return JSON.parse(JSON.stringify(ps.capturePulse())) as PulseCapture;
}

describe("K1139 light-on stage 2: the pulse state in a scene capture", () => {
  // Two declarations a move apart: the walked run reverses, a row's crests
  // turn round (crossfade with a ghost), a row leaves (fades out), a row joins,
  // a kept row's head distance changes (it votes the shift).
  const before = [arm(0, 0, 10, true, 2), arm(1, 0, 10, true, 0), arm(2, 0, 10, true, 1), arm(5, 0, 10, true, 1)];
  const after = [arm(0, 0, 10, false, 0), arm(1, 0, 10, false, 3), arm(3, 0, 10, false, 0), arm(5, 0, 10, true, 2.3)];
  const third = [arm(0, 0, 10, true, 1), arm(4, 0, 10, true, 0)];

  function midFade(): PaintState {
    const a = part();
    a.paintClock = 3;
    a.pulseHead = "j1";
    a.setPaint([], before, []);
    a.paintClock = 7.25;
    a.pulseHead = "j2";
    a.setPaint([], after, []);
    a.paintClock = 7.25 + 0.4 * PAINT_CONST.PULSE_FADE_IN;
    a.pulseDot = 0.6;
    return a;
  }

  it("captures a mid-fade state with fading rows, a shift and a dot", () => {
    const c = state(midFade());
    expect(c.pulseFadeEnd).toBeGreaterThan(0);
    expect(c.rows.some((p) => (p.born ?? 0) > 0.5)).toBe(true);
    expect(c.rows.some((p) => ((p.fx ?? 0) & PULSE_FLAG.OUT) !== 0)).toBe(true);
    expect(c.rows.some((p) => ((p.fx ?? 0) & PULSE_FLAG.XF) !== 0)).toBe(true);
    expect(c.pulseShift).not.toBe(0);
    expect(c.pulseDot).toBe(0.6);
    expect(c.pulseIn).toBe(JSON.stringify(after));
  });

  it("a restored part paints the same pulses: rows and uniforms at the same clock", () => {
    const a = midFade();
    const b = part();
    b.restorePulse(JSON.parse(JSON.stringify(a.capturePulse())) as PulseCapture);
    b.paintClock = a.paintClock;
    expect(state(b)).toEqual(state(a));
    expect(b.paintPulses).toEqual(a.paintPulses);
    expect(b.pulseUniforms()).toEqual(a.pulseUniforms());
    // The restore copies: changing the restored rows leaves the source alone.
    b.paintPulses[0].dist0 = 99;
    expect(a.paintPulses[0].dist0).not.toBe(99);
  });

  it("main's identical re-declaration after a restore does not re-match", () => {
    const a = midFade();
    const b = part();
    b.restorePulse(a.capturePulse());
    b.paintClock = a.paintClock;
    const want = state(b);
    const born = b.pulseBorn;
    b.setPaint([], after.map((p) => ({ ...p })), []);
    expect(state(b)).toEqual(want);
    // Lit rows were restored, so the global fade-in does not restart.
    expect(b.pulseBorn).toBe(born);
  });

  it("the restored page continues as the original: fades settle and the next move matches alike", () => {
    const a = midFade();
    const b = part();
    b.restorePulse(a.capturePulse());
    b.paintClock = a.paintClock;
    for (const ps of [a, b]) {
      ps.paintClock += PAINT_CONST.PULSE_FADE_IN;
      ps.settlePulseFades();
    }
    expect(state(b)).toEqual(state(a));
    expect(b.pulseUniforms()).toEqual(a.pulseUniforms());
    for (const ps of [a, b]) {
      ps.pulseHead = "j3";
      ps.setPaint([], third, []);
      ps.paintClock += 0.3;
    }
    expect(state(b)).toEqual(state(a));
    expect(b.pulseUniforms()).toEqual(a.pulseUniforms());
    // A fresh part given the same declarations without the capture would
    // differ (the control): its rows carry no history.
    const c = part();
    c.paintClock = a.paintClock;
    c.pulseHead = "j3";
    c.setPaint([], third, []);
    expect(state(c)).not.toEqual(state(a));
  });
});

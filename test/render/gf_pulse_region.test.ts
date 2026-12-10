// K1649 s1: the pulses' region (gf_pulse_region.ts). A pulse-only frame redraws only the pixels whose label
// sits on a sample GfDynTable.values flags, so the box must hold every flagged sample (same rule, pinned here
// against the table itself), the clip must cover the box plus the reach in target pixels, and GfPass.draw's
// region signature must hold every uniform draw() sets but the pulses' clocks (the list below).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GfDynTable, type GfDynSource, type GfPulseArm } from "../../src/render/gpu_field/gf_look";
import { pulseClip, pulseReach, pulseSampleBox, type PxRect } from "../../src/render/gpu_field/gf_pulse_region";
import type { GfMap } from "../../src/render/gpu_field/gf_pass";
import type { KChain, KData } from "../../src/render/paint_math";

describe("K1649 s1 pulse region", () => {
  // As gf_dyn.test: chain 0 an open line (5 samples, controls at arcs 0..4), chain 1 a closed square (4 samples,
  // controls at arcs 0..3).
  const geom = new Float32Array(64);
  geom.set([4, 1, 0, 0, 0, 1, 2, 3, 4, 0, 0, 0], 0);
  geom.set([4, 1, 0, 0, 0, 1, 2, 3], 16);
  const kd = { stat: new Float32Array(16), geom, reveal: new Float32Array(4), paint: new Float32Array(4) } as KData;
  const kcv = [
    { ch: 0, nCtrl: 5, closed: false, count: 5, idx: 0, geom: 0, total: 4, arcPer: 1 },
    { ch: 1, nCtrl: 4, closed: true, count: 4, idx: 0, geom: 4, total: 4, arcPer: 1 },
  ] as unknown as KChain[];
  const chainSamples = [
    { positions: new Float32Array([0, 0, 1, 0, 2, 0, 3, 0, 4, 0]), count: 5 },
    { positions: new Float32Array([10, 10, 11, 10, 11, 11, 10, 11]), count: 4 },
  ];
  const src = (paintPulses: GfPulseArm[]): GfDynSource => ({
    kd, kcv, chainSamples, paintSpans: [], paintCaps: [], paintPulses, paintTele: null, teleGap: 0.5,
  });
  const arm = (chain: number, cJunction: number, cFar: number): GfPulseArm => ({ chain, cJunction, cFar, inward: false, hovered: false, dist0: 0 });
  // the bbox of the samples the table flags (no repeats here, so kept sample = sample)
  const flaggedBox = (pulses: GfPulseArm[]): PxRect | null => {
    const V = new GfDynTable().values(src(pulses));
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    let pb = 0;
    for (let ch = 0; ch < 2; ch++) {
      const s = chainSamples[ch];
      for (let k = 0; k < s.count; k++) {
        if (V[(pb + k) * 16 + 2] < 16) continue;
        const x = s.positions[2 * k]; const y = s.positions[2 * k + 1];
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      pb += s.count + (kcv[ch].closed ? 1 : 0);
    }
    return x0 <= x1 ? [x0, y0, x1, y1] : null;
  };
  const cases: GfPulseArm[][] = [
    [arm(0, 0, 4)],
    [arm(0, 1, 2)],
    [arm(0, 3, 1)],
    [arm(0, 2.5, 3.5)],
    [arm(1, 0, 2)],
    [arm(1, 3, 1)],
    [arm(1, 2, 3.5)],
    [arm(1, 3, 4.5)],
    [arm(0, 1, 2), arm(1, 0, 1)],
    [arm(0, 2, 2)],
  ];

  it("pad 0 is exactly the bbox of the samples GfDynTable flags", () => {
    for (const c of cases) expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: c }, 0)).toEqual(flaggedBox(c));
  });

  it("pads by samples: clamped on an open chain, wrapped on a closed one", () => {
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(0, 1, 2)] }, 0)).toEqual([1, 0, 2, 0]);
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(0, 1, 2)] }, 1)).toEqual([0, 0, 3, 0]);
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(0, 0, 0.5)] }, 2)).toEqual([0, 0, 2, 0]);
    // the ring's sample 0 alone (arc 0..0.5): pad 1 takes its last sample (10, 11) and sample 1 (11, 10)
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(1, 0, 0.5)] }, 0)).toEqual([10, 10, 10, 10]);
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(1, 0, 0.5)] }, 1)).toEqual([10, 10, 11, 11]);
  });

  it("no flagged sample, or anything not finite, gives null (the caller draws whole)", () => {
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [] })).toBeNull();
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(5, 0, 2)] })).toBeNull();
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(0, 2, 2)] })).toBeNull();
    const bad = [{ positions: new Float32Array([0, 0, NaN, 0, 2, 0, 3, 0, 4, 0]), count: 5 }, chainSamples[1]];
    expect(pulseSampleBox({ kd, kcv, chainSamples: bad, paintPulses: [arm(0, 0, 4)] })).toBeNull();
    expect(pulseSampleBox({ kd, kcv, chainSamples, paintPulses: [arm(0, NaN, 4)] })).toBeNull();
  });

  it("reach: the larger of the segment reach and twice a corner's, over every corner the arrays hold", () => {
    const T = { h: 1, W: 0.5, aa: 0.1, rc: 1.7, kRmax: Float64Array.from([0.3, 2]), kRV: Float64Array.from([1]) };
    expect(pulseReach(T)).toBeCloseTo(Math.max(1.7 + 1, 2 * (2 + 0.9)) + 0.9, 12);
    expect(pulseReach({ ...T, kRmax: new Float64Array(0), kRV: new Float64Array(0) })).toBeCloseTo(Math.max(2.7, 1.8) + 0.9, 12);
    expect(pulseReach({ ...T, kRmax: Float64Array.from([NaN]) })).toBe(Infinity);
  });

  it("clip: box plus reach through the map, padded, on even pixels, inside rect", () => {
    const id: GfMap = [1, 0, 1, 0];
    expect(pulseClip([10.2, 20.7, 30.1, 40.9], 0, id, [0, 0, 100, 100], 0)).toEqual([10, 20, 32, 42]);
    expect(pulseClip([10.2, 20.7, 30.1, 40.9], 2, id, [0, 0, 100, 100], 1)).toEqual([6, 16, 34, 44]);
    // y flipped (GL rows bottom up): world y = 100 - fy
    expect(pulseClip([10.2, 20.7, 30.1, 40.9], 0, [1, 0, -1, 100], [0, 0, 100, 100], 0)).toEqual([10, 58, 32, 80]);
    // a scaled camera: world = (f - 4) / 2
    expect(pulseClip([1, 1, 2, 2], 0, [0.5, -2, 0.5, -2], [0, 0, 100, 100], 0)).toEqual([6, 6, 8, 8]);
    expect(pulseClip([10.2, 20.7, 30.1, 40.9], 0, id, [13, 0, 25, 100], 0)).toEqual([13, 20, 25, 42]);
    // off the target: empty
    const off = pulseClip([500, 500, 600, 600], 1, id, [0, 0, 100, 100]);
    expect(off[2] <= off[0] || off[3] <= off[1]).toBe(true);
    // a reach or value not finite: the whole rect
    expect(pulseClip([1, 1, 2, 2], Infinity, id, [3, 4, 50, 60])).toEqual([3, 4, 50, 60]);
    expect(pulseClip([NaN, 1, 2, 2], 1, id, [3, 4, 50, 60])).toEqual([3, 4, 50, 60]);
  });

  it("GfPass.draw's uniforms are the ones its region signature was written for", () => {
    // A new uniform draw() sets must go into GfPass.regionSig (unless it is one of the pulses' clocks), else a
    // pulse-only frame would redraw only the pulses' region while that uniform moved: add it there, then here.
    // uHA (K1456 S6) is only the sampler unit of pass A's output, written by the same draw: not a region input.
    // uCJ (K1456 S9) likewise: the sampler unit of pass C's output, which pass A' reads in the same draw.
    const s = readFileSync(new URL("../../src/render/gpu_field/gf_pass.ts", import.meta.url), "utf8");
    const a = s.indexOf("\n  draw(target: GfTarget");
    const b = s.indexOf("\n  private regionSig(", a);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    const names = new Set([...s.slice(a, b).matchAll(/\bu\((?:"([^"]+)"|`([^`]+)`)\)/g)].map((m) => m[1] ?? m[2]));
    expect([...names].sort()).toEqual([
      "uAA", "uCJ", "uD", "uDyn", "uEx", "uExBr", "uExLive", "uExLook", "uExOn", "uExTw", "uFlow", "uFlowPerm[0]", "uFx", "uFxLive", "uFxPh", "uFxStyle",
      "uGDim", "uGapSh", "uGi", "uGold", "uGrid", "uGw", "uGwLive", "uH", "uHA", "uHomeZ", "uHov", "uKPulse2U", "uKPulseU", "uKReachU", "uLk", "uLkF",
      "uLkG", "uLkP", "uMap", "uMkA[0]", "uMkB[0]", "uOArm", "uOCell", "uOCh", "uOChL", "uOChk", "uOExK", "uOK", "uOKA",
      "uOKB", "uOKC", "uOKL", "uOKP", "uOPin", "uORvK", "uOV", "uP${i}", "uPt", "uPulseCol", "uPulseW", "uRc", "uRimA",
      "uRimB", "uRimC", "uRt", "uRv", "uSigma", "uTeleAtU", "uTeleScale", "uTeleU", "uW", "uWin", "uZt",
    ].sort());
  });
});

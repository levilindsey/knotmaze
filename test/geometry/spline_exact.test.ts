import { describe, it, expect } from "vitest";
import { generateLatticeKnotwork } from "../../src/core/lattice_grower";
import { ParticleSystem } from "../../src/physics/particle_system";
import {
  sampleClosedSpline,
  sampleOpenSpline,
  splineBend,
  type SplineSamples,
} from "../../src/geometry/spline_generator";
import { fabricScene, fabricGraph } from "../physics/fabric_scene";
import {
  oldSampleClosedSpline,
  oldSampleOpenSpline,
  type OldSamples,
} from "./fixtures/spline_pre_s14";

// K1643 s14: the samplers were rewritten for speed (chords and knots once per
// segment, hypot2 for Math.hypot, reused fine scratch). They must give the
// SAME BITS as the code they replaced, frozen in fixtures/spline_pre_s14.ts:
// positions, tangents, totalLength and controlArcLengths, on the control
// polylines real scenes hand the renderer (at load and after settling, plain
// and with a flow-like displacement), plus the degenerate cases.

const SAMPLE_SPACING = 0.09; // ribbon_renderer.ts passCounts
const MIN_SAMPLES = 48;

function f32bits(a: Float32Array): Uint32Array {
  return new Uint32Array(a.buffer, a.byteOffset, a.length);
}

// Count the arrays that differ, so one failure reports the whole scene.
function diff(a: SplineSamples, b: OldSamples): string[] {
  const out: string[] = [];
  if (a.count !== b.count) out.push(`count ${a.count} vs ${b.count}`);
  if (a.closed !== b.closed) out.push("closed");
  if (!Object.is(a.totalLength, b.totalLength)) out.push(`totalLength ${a.totalLength} vs ${b.totalLength}`);
  const pa = f32bits(a.positions), pb = f32bits(b.positions);
  if (pa.length !== pb.length || pa.some((v, i) => v !== pb[i])) out.push("positions");
  const ta = f32bits(a.tangents), tb = f32bits(b.tangents);
  if (ta.length !== tb.length || ta.some((v, i) => v !== tb[i])) out.push("tangents");
  const ca = a.controlArcLengths, cb = b.controlArcLengths;
  if (ca.length !== cb.length || ca.some((v, i) => !Object.is(v, cb[i]))) out.push("controlArcLengths");
  return out;
}

function passCount(controls: Float32Array): number {
  const n = controls.length / 2;
  let arc = 0;
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    arc += Math.hypot(controls[j * 2] - controls[k * 2], controls[j * 2 + 1] - controls[k * 2 + 1]);
  }
  return Math.max(MIN_SAMPLES, Math.round(arc / SAMPLE_SPACING));
}

// A deterministic, smooth-ish displacement like the renderer's flow offset.
function displace(controls: Float32Array, amp: number, phase: number): Float32Array {
  const out = new Float32Array(controls.length);
  for (let k = 0; k < controls.length; k += 2) {
    const x = controls[k], y = controls[k + 1];
    out[k] = x + amp * Math.sin(0.7 * y + phase) * Math.cos(0.3 * x);
    out[k + 1] = y + amp * Math.cos(0.5 * x - phase) * Math.sin(0.9 * y + 1.3);
  }
  return out;
}

// Every chain of a particle system, sampled as the renderer does.
function checkSystem(ps: ParticleSystem, label: string, counts: "real" | "all"): number {
  let checked = 0;
  const bad: string[] = [];
  ps.chains.forEach((chain, i) => {
    const base = new Float32Array(chain.length * 2);
    for (let k = 0; k < chain.length; k++) {
      base[k * 2] = ps.positions[chain[k] * 2];
      base[k * 2 + 1] = ps.positions[chain[k] * 2 + 1];
    }
    if (chain.length < 3) return;
    const brk = ps.chainBreakAfter[i] ?? -1;
    for (const controls of [base, displace(base, 0.12, i * 0.37)]) {
      const real = passCount(controls);
      const countList = counts === "real" ? [real] : [real, MIN_SAMPLES, 7, 3];
      for (const count of countList) {
        const got = brk < 0 ? sampleClosedSpline(controls, count) : sampleOpenSpline(controls, count, brk);
        const want = brk < 0 ? oldSampleClosedSpline(controls, count) : oldSampleOpenSpline(controls, count, brk);
        const d = diff(got, want);
        if (d.length) bad.push(`${label} chain ${i} (brk ${brk}, n ${chain.length}, count ${count}): ${d.join(", ")}`);
        checked++;
      }
    }
  });
  expect(bad.slice(0, 10)).toEqual([]);
  return checked;
}

describe("K1643 s14: the samplers give the frozen code's bits", () => {
  it("runs with the bend bound off (the default; the frozen copy has none)", () => {
    expect(splineBend.enabled).toBe(false);
  });

  // D, A, L (the K1643 rows) and the small test grid; at load (the lattice
  // zigzags) and after settling steps.
  const links = ["?196lh5l", "?4.FGH1HtvQeDjm6e4BII", "?3.FCBQ1H6L4-6NPbeg8HHN09w", "?7&gs=8"];
  for (const query of links) {
    it(`maze ${query}: every chain, at load and settled, plain and displaced`, () => {
      const { params, tuning } = fabricScene(query);
      const ps = new ParticleSystem(fabricGraph(params));
      let checked = checkSystem(ps, `${query} load`, query === "?7&gs=8" ? "all" : "real");
      for (let s = 0; s < 40; s++) ps.step(1 / 60, tuning);
      checked += checkSystem(ps, `${query} settled`, query === "?7&gs=8" ? "all" : "real");
      expect(checked).toBeGreaterThan(20);
    }, 60_000);
  }

  it("knot mode (closed chains), at load and settled, several counts", () => {
    for (const seed of [1, 7, 42]) {
      const graph = generateLatticeKnotwork({ gridSize: 6, weaveDensity: 0.3, turnBias: 0.6, randSeed: seed });
      const ps = new ParticleSystem(graph);
      checkSystem(ps, `knot ${seed} load`, "all");
      for (let s = 0; s < 30; s++) ps.step(1 / 60);
      checkSystem(ps, `knot ${seed} settled`, "all");
    }
  });

  it("random polylines at several scales, every break position", () => {
    let seed = 12345;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const bad: string[] = [];
    for (const scale of [1e-4, 0.05, 1, 37, 1e4]) {
      for (const n of [3, 4, 5, 9, 31]) {
        const controls = new Float32Array(n * 2);
        for (let k = 0; k < n * 2; k++) controls[k] = (rand() - 0.5) * scale;
        for (const count of [2, 3, 11, 64]) {
          const c1 = sampleClosedSpline(controls, count);
          const d1 = diff(c1, oldSampleClosedSpline(controls, count));
          if (d1.length) bad.push(`closed s${scale} n${n} c${count}: ${d1.join(", ")}`);
          for (let brk = 0; brk < n; brk++) {
            const o1 = sampleOpenSpline(controls, count, brk);
            const d2 = diff(o1, oldSampleOpenSpline(controls, count, brk));
            if (d2.length) bad.push(`open s${scale} n${n} c${count} b${brk}: ${d2.join(", ")}`);
          }
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it("degenerate controls: coincident points, a point chain, axis-aligned runs, signed zeros", () => {
    const cases: number[][] = [
      [0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1], // coincident pairs (the EPSILON floor)
      [2, 3, 2, 3, 2, 3, 2, 3], // all one point (zero length)
      [0, 0, 1, 0, 2, 0, 3, 0, 4, 0], // a straight run
      [-0, 0, 0, -0, 1, 0, 1, 1], // signed zeros
      [1e-7, 0, 0, 1e-7, -1e-7, 0, 0, -1e-7], // below EPSILON everywhere
      [0, 0, 1e6, 0, 1e6, 1e6, 0, 1e6], // large
    ];
    const bad: string[] = [];
    cases.forEach((c, ci) => {
      const controls = new Float32Array(c);
      const n = controls.length / 2;
      for (const count of [2, 5, 48]) {
        const d1 = diff(sampleClosedSpline(controls, count), oldSampleClosedSpline(controls, count));
        if (d1.length) bad.push(`case ${ci} closed c${count}: ${d1.join(", ")}`);
        for (let brk = 0; brk < n; brk++) {
          const d2 = diff(sampleOpenSpline(controls, count, brk), oldSampleOpenSpline(controls, count, brk));
          if (d2.length) bad.push(`case ${ci} open c${count} b${brk}: ${d2.join(", ")}`);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it("reuses its scratch safely: a big chain, then a small one, then the big again", () => {
    const big = new Float32Array(400 * 2);
    for (let k = 0; k < 400; k++) {
      big[k * 2] = Math.cos(k * 0.05) * (10 + k * 0.01);
      big[k * 2 + 1] = Math.sin(k * 0.05) * (10 + k * 0.01);
    }
    const small = new Float32Array([0, 0, 3, 1, 2, 4, -1, 2]);
    const a1 = sampleOpenSpline(big, 300, 17);
    const s1 = sampleClosedSpline(small, 40);
    const a2 = sampleOpenSpline(big, 300, 17);
    expect(diff(a1, oldSampleOpenSpline(big, 300, 17))).toEqual([]);
    expect(diff(s1, oldSampleClosedSpline(small, 40))).toEqual([]);
    expect(diff(a2, oldSampleOpenSpline(big, 300, 17))).toEqual([]);
    // Outputs are fresh arrays, never the scratch.
    expect(a1.positions).not.toBe(a2.positions);
  });
});

// K1649 s2: gf's flow warp (src/render/gpu_field/gf_flow.ts). The shader draws the same field the ribbon
// update displaced its controls by, so its JS mirror must equal simplex-noise's noise3D on the renderer's
// RNG, its derivatives must be the field's, and the inverse warp must land where the forward one started.
import { describe, expect, it } from "vitest";
import { createNoise3D } from "simplex-noise";
import { SeededRNG } from "../../src/util/random";
import {
  FLOW_AMP, FLOW_FREQ, FLOW_OX, FLOW_OY, GF_FLOW_GLSL,
  flowNoise, flowPerm, flowPermPacked, flowRngSeed, flowUnwarp,
} from "../../src/render/gpu_field/gf_flow";
import { gfFs } from "../../src/render/gpu_field/gf_glsl";

// A small deterministic point set over a maze-sized patch and a day of flow clock.
function points(n: number, seed: number): [number, number, number][] {
  const rng = new SeededRNG(seed);
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++) out.push([rng.next() * 80 - 10, rng.next() * 60 - 10, rng.next() * 3000]);
  return out;
}

describe("gf flow (K1649 s2)", () => {
  it("flowNoise is simplex-noise's noise3D on the renderer's RNG", () => {
    for (const fs of [undefined, 1, 7, 123456]) {
      const seed = flowRngSeed(fs);
      const rng = new SeededRNG(seed);
      const ref = createNoise3D(() => rng.next());
      const perm = flowPerm(seed);
      for (const [x, y, z] of points(400, 11)) {
        const a = ref(x * FLOW_FREQ, y * FLOW_FREQ, z);
        expect(Math.abs(flowNoise(perm, x * FLOW_FREQ, y * FLOW_FREQ, z) - a)).toBeLessThan(1e-12);
      }
    }
  });

  it("its x and y derivatives match finite differences", () => {
    const perm = flowPerm(flowRngSeed(3));
    const out = new Float64Array(3);
    const h = 1e-6;
    let worst = 0;
    for (const [x, y, z] of points(300, 5)) {
      flowNoise(perm, x, y, z, out);
      const fx = (flowNoise(perm, x + h, y, z) - flowNoise(perm, x - h, y, z)) / (2 * h);
      const fy = (flowNoise(perm, x, y + h, z) - flowNoise(perm, x, y - h, z)) / (2 * h);
      worst = Math.max(worst, Math.abs(out[1] - fx), Math.abs(out[2] - fy));
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it("the inverse warp lands where the forward warp started (flow 0.3 and slider max 1)", () => {
    const perm = flowPerm(flowRngSeed(1));
    const out = new Float64Array(2);
    for (const s of [0.3, 1]) {
      const amp = FLOW_AMP * s;
      let worst = 0;
      for (const [qx, qy, t] of points(500, 9)) {
        const px = qx + amp * flowNoise(perm, qx * FLOW_FREQ, qy * FLOW_FREQ, t);
        const py = qy + amp * flowNoise(perm, qx * FLOW_FREQ + FLOW_OX, qy * FLOW_FREQ + FLOW_OY, t);
        flowUnwarp(perm, amp, FLOW_FREQ, t, px, py, out);
        worst = Math.max(worst, Math.hypot(out[0] - qx, out[1] - qy));
      }
      expect(worst).toBeLessThan(s < 0.5 ? 1e-7 : 2e-3);
    }
  });

  it("amp 0 leaves the point exactly where it was", () => {
    const perm = flowPerm(flowRngSeed(1));
    const out = new Float64Array(2);
    for (const [x, y, t] of points(50, 2)) {
      flowUnwarp(perm, 0, FLOW_FREQ, t, x, y, out);
      expect(out[0]).toBe(x);
      expect(out[1]).toBe(y);
    }
  });

  it("the packed permutation unpacks to the permutation (the shader's gfPerm)", () => {
    const perm = flowPerm(flowRngSeed(42));
    const w = flowPermPacked(perm);
    expect(w.length).toBe(64);
    for (let i = 0; i < 256; i++) expect((w[i >> 2] >>> (8 * (i & 3))) & 255).toBe(perm[i]);
    expect([...perm].sort((a, b) => a - b)).toEqual(Array.from({ length: 256 }, (_, i) => i));
  });

  it("gf's fragment shader warps its world point through the flow", () => {
    expect(GF_FLOW_GLSL).toContain("vec2 gfFlowWarp(vec2 p)");
    const fs = gfFs(false);
    expect(fs).toContain(GF_FLOW_GLSL);
    expect(fs).toMatch(/vec2 p = gfFlowWarp\(/);
  });
});

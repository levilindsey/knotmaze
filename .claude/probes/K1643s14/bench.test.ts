// K1643 s14 microbench: the old samplers (test/geometry/fixtures/spline_pre_s14.ts)
// vs today's, on a scene's real chains with a moving flow-like displacement,
// interleaved A B B A. Node's V8, not Chrome: a proxy for the in-page cost.
// Env: BENCH_Q (default ?196lh5l = D), BENCH_FRAMES (default 300).
import { it } from "vitest";
import { ParticleSystem } from "../../../src/physics/particle_system";
import { sampleClosedSpline, sampleOpenSpline } from "../../../src/geometry/spline_generator";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";
import { oldSampleClosedSpline, oldSampleOpenSpline } from "../../../test/geometry/fixtures/spline_pre_s14";

it("bench", () => {
  const q = process.env.BENCH_Q ?? "?196lh5l";
  const frames = Number(process.env.BENCH_FRAMES ?? 300);
  const { params, tuning } = fabricScene(q);
  const ps = new ParticleSystem(fabricGraph(params));
  for (let s = 0; s < 60; s++) ps.step(1 / 60, tuning);
  const chains = ps.chains.map((chain, i) => {
    const base = new Float32Array(chain.length * 2);
    for (let k = 0; k < chain.length; k++) {
      base[k * 2] = ps.positions[chain[k] * 2];
      base[k * 2 + 1] = ps.positions[chain[k] * 2 + 1];
    }
    let arc = 0;
    const n = chain.length;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      arc += Math.hypot(base[j * 2] - base[k * 2], base[j * 2 + 1] - base[k * 2 + 1]);
    }
    return { base, ctl: new Float32Array(base.length), brk: ps.chainBreakAfter[i] ?? -1, count: Math.max(48, Math.round(arc / 0.09)) };
  });
  let sink = 0;
  const frame = (f: number, old: boolean): void => {
    for (const c of chains) {
      if (c.base.length < 6) continue;
      for (let k = 0; k < c.base.length; k += 2) {
        c.ctl[k] = c.base[k] + 0.1 * Math.sin(0.7 * c.base[k + 1] + f * 0.05);
        c.ctl[k + 1] = c.base[k + 1] + 0.1 * Math.cos(0.5 * c.base[k] - f * 0.05);
      }
      const s = old
        ? (c.brk < 0 ? oldSampleClosedSpline(c.ctl, c.count) : oldSampleOpenSpline(c.ctl, c.count, c.brk))
        : (c.brk < 0 ? sampleClosedSpline(c.ctl, c.count) : sampleOpenSpline(c.ctl, c.count, c.brk));
      sink += s.positions[0];
    }
  };
  const run = (old: boolean): number => {
    const t0 = performance.now();
    for (let f = 0; f < frames; f++) frame(f, old);
    return (performance.now() - t0) / frames;
  };
  run(true); run(false); // warm both
  const A1 = run(true), B1 = run(false), B2 = run(false), A2 = run(true);
  const ctl = chains.reduce((a, c) => a + c.base.length / 2, 0);
  const samples = chains.reduce((a, c) => a + c.count, 0);
  console.log(`K1643s14 bench ${q}: ${chains.length} chains, ${ctl} controls, ${samples} samples/frame`);
  console.log(`old ms/frame A1 ${A1.toFixed(3)} A2 ${A2.toFixed(3)} | new B1 ${B1.toFixed(3)} B2 ${B2.toFixed(3)} | new/old ${((B1 + B2) / (A1 + A2)).toFixed(3)} (sink ${sink.toFixed(1)})`);
});

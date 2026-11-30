// K1638: micro-cost of updateParkedRiders alone, on A_3's standing state.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/perfmicro.ts
import { ParticleSystem } from "../../../src/physics/particle_system";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import { parseParams } from "../../../src/ui/url_state";

const p = parseParams("?3.FGH1HtvQeDjm6e4BII");
const params = { ...p, title: "", glyphs2: "" };
const tuning = {
  temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
  smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = new ParticleSystem(buildSceneGraph(params).graph) as any;
while (ps.simTime < 12) ps.step(0.1, tuning);
const N = 20000;
const t0 = performance.now();
for (let i = 0; i < N; i++) ps.updateParkedRiders();
const us = ((performance.now() - t0) / N) * 1000;
console.log(JSON.stringify({ calls: N, usPerCall: +us.toFixed(3), note: "one call per frame; a step(0.1) frame runs 12 substeps of solver work" }));

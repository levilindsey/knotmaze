// K1638: step cost on a frozen state. Build A_3, settle to sim 12 (standing-rider state),
// then time N step(0.1) calls (positions keep evolving microscopely; cost is the measure).
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/perf.ts [steps=100]
import { ParticleSystem } from "../../../src/physics/particle_system";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import { parseParams } from "../../../src/ui/url_state";

const N = +(process.argv[2] ?? 100);
const query = "?3.FGH1HtvQeDjm6e4BII";
const p = parseParams(query);
const params = { ...p, title: "", glyphs2: "" };
const tuning = {
  temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
  smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
};
const ps = new ParticleSystem(buildSceneGraph(params).graph);
while (ps.simTime < 12) ps.step(0.1, tuning);
const t0 = performance.now();
for (let i = 0; i < N; i++) ps.step(0.1, tuning);
const ms = performance.now() - t0;
console.log(JSON.stringify({ steps: N, msPerStep01: +(ms / N).toFixed(3), totalMs: +ms.toFixed(1), riders: ps.ridersPending, maxMove: +ps.maxMove.toExponential(2) }));

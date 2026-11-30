// K1638: settle links to the sleep gate; write final positions (binary) + sleep time.
// Used to diff settled positions master vs fixed for mazes that already sleep.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/settle_pos.ts <outPrefix> <name=query> [...]
import { writeFileSync } from "node:fs";
import { ParticleSystem } from "../../../src/physics/particle_system";
import { SleepGate, physicsQuiet } from "../../../src/physics/sleep_gate";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import { parseParams } from "../../../src/ui/url_state";

const [prefix, ...pairs] = process.argv.slice(2);
for (const pair of pairs) {
  const i = pair.indexOf("=");
  const name = pair.slice(0, i), query = pair.slice(i + 1);
  const p = parseParams(query);
  const params = { ...p, title: "", glyphs2: "" };
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const ps = new ParticleSystem(buildSceneGraph(params).graph);
  const gate = new SleepGate();
  let slept = Infinity;
  while (ps.simTime < 60) {
    const s0 = ps.simTime;
    ps.step(0.1, tuning);
    if (gate.frame(physicsQuiet(ps), ps.simTime - s0)) { slept = ps.simTime; break; }
  }
  writeFileSync(`${prefix}_${name}.bin`, Buffer.from(ps.positions.buffer.slice(0)));
  console.log(JSON.stringify({ name, sleptAt: Number.isFinite(slept) ? +slept.toFixed(2) : null, tw: p.threadWidth, n: ps.particleCount }));
}

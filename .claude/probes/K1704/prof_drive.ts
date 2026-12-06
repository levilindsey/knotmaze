// K1704: CPU-profile driver - step one link from load in 0.1-s frames, nothing else.
//   node --cpu-prof --cpu-prof-dir=.claude/probes/K1704/prof scripts/run_node.mjs .claude/probes/K1704/prof_drive.ts <root> [link=A] [frames=40]
// Reduce with K1643s9's prof.mjs (root 'step') and regions.mjs-style line splits.
import { resolve } from "node:path";

const [, , root, linkArg, framesArg] = process.argv;
const LINK = linkArg ?? "A";
const FRAMES = +(framesArg ?? 40);
const QUERIES: Record<string, string> = {
  A: "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
  B: "?b.FMKB4DIQ&am=instant",
};
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl("src/core/scene_graph.ts"));
const { parseParams } = await import(/* @vite-ignore */ fsUrl("src/ui/url_state.ts"));

const p = parseParams(QUERIES[LINK]);
const tuning = {
  temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
  smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
};
const graph = buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
const ps = new ParticleSystem(graph);
const t0 = performance.now();
for (let f = 0; f < FRAMES; f++) ps.step(0.1, tuning);
console.log(`${LINK}: ${FRAMES} frames in ${(performance.now() - t0).toFixed(0)} ms, ${ps.particleCount} particles, sim ${ps.simTime.toFixed(2)}`);

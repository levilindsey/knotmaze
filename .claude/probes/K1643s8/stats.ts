// K1643 s8: counts inside applySegmentCollision's candidate walk (an instrumented copy of master's src under
// stats/src writes globalThis.__s8). 40 steps of 0.1 s from the load per link, like bench.ts.
//   node scripts/run_node.mjs .claude/probes/K1643s8/stats.ts <statsRoot> [frames=40]
import { resolve } from "node:path";

const [, , root, framesArg] = process.argv;
const FRAMES = +(framesArg ?? 40);
const jobs: Array<[string, string]> = [
  ["A", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant"],
  ["D", "?196lh5l"],
  ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
];
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl("src/core/scene_graph.ts"));
const { parseParams } = await import(/* @vite-ignore */ fsUrl("src/ui/url_state.ts"));
const G = globalThis as { __s8?: Record<string, number> };
for (const [name, query] of jobs) {
  const p = parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const ps = new ParticleSystem(buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph);
  G.__s8 = undefined;
  for (let f = 0; f < FRAMES; f++) ps.step(0.1, tuning);
  const S = G.__s8!;
  const per = (k: string): string => (S[k] / S.pass).toFixed(0);
  console.log(`${name}: n ${ps.particleCount}, passes ${S.pass}; per pass: i ${per("iv")}, cells ${per("cells")} (no j>i: ${per("emptyCell")}), entries ${per("ent")}, j<=i ${per("jle")}, junction ${per("jn")}, chain-adj ${per("ch")}, rejX ${per("rx")}, rejY ${per("ry")}, solves ${per("solve")}, push2D ${per("p2")}, push3D ${per("p3")}`);
}

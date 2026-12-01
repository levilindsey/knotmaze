// K1643 s8: record real applySegmentCollision passes to disk (v8.serialize) for pmicro.mjs.
// Uses the capture copy (cap/src = master + an argument recorder at the top of applySegmentCollision).
//   node scripts/run_node.mjs .claude/probes/K1643s8/capture.ts <capRoot> <outDir> [frames=5,20,39]
import { resolve, join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { serialize } from "node:v8";

const [, , capRoot, outDir, framesArg] = process.argv;
const CAPF = new Set((framesArg ?? "5,20,39").split(",").map(Number));
const LAST = Math.max(...CAPF);
const jobs: Array<[string, string]> = [
  ["A", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant"],
  ["D", "?196lh5l"],
  ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
];
const fsUrl = (p: string): string => "/@fs/" + resolve(capRoot, p).replace(/\\/g, "/");
const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl("src/core/scene_graph.ts"));
const { parseParams } = await import(/* @vite-ignore */ fsUrl("src/ui/url_state.ts"));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const G = globalThis as { __cap?: { on: boolean; list: any[] } };
mkdirSync(outDir, { recursive: true });
for (const [name, query] of jobs) {
  const p = parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const ps = new ParticleSystem(buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph);
  G.__cap = { on: false, list: [] };
  for (let f = 0; f <= LAST; f++) {
    G.__cap.on = CAPF.has(f);
    ps.step(0.1, tuning);
  }
  const buf = serialize(G.__cap.list);
  writeFileSync(join(outDir, `cap_${name}.bin`), buf);
  console.log(`${name}: ${G.__cap.list.length} passes, ${(buf.length / 1e6).toFixed(1)} MB`);
  G.__cap = undefined;
}

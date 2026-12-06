// K1704: record real applySegmentCollision / applyRepulsion calls from the cap copy
// (master + recorder/counters in .claude/probes/K1704/cap/src/physics/forces.ts) and print the pair funnel.
//   node scripts/run_node.mjs .claude/probes/K1704/cap_drive.ts [link=A] [frames=5,20,39]
import { resolve, join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { serialize } from "node:v8";

const [, , linkArg, framesArg] = process.argv;
const LINK = linkArg ?? "A";
const CAPF = new Set((framesArg ?? "5,20,39").split(",").map(Number));
const LAST = Math.max(...CAPF);
const QUERIES: Record<string, string> = {
  A: "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
  B: "?b.FMKB4DIQ&am=instant",
};
const capRoot = resolve(".claude/probes/K1704/cap");
const fsUrl = (p: string): string => "/@fs/" + resolve(capRoot, p).replace(/\\/g, "/");
const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl("src/core/scene_graph.ts"));
const { parseParams } = await import(/* @vite-ignore */ fsUrl("src/ui/url_state.ts"));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const G = globalThis as any;
G.__cnt = { cand: 0, cellRej: 0, boxRej: 0, band: 0, topo: 0, solve: 0, lineRej: 0, floor: 0, d3: 0, ll: 0, d3push: 0, rvisit: 0, rpush: 0, prop: 0, scan: 0 };

const p = parseParams(QUERIES[LINK]);
const tuning = {
  temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
  smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
};
const ps = new ParticleSystem(buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph);
mkdirSync(resolve(".claude/probes/K1704/out"), { recursive: true });
G.__cap = { on: false, list: [] };
for (let f = 0; f <= LAST; f++) {
  const before = { ...G.__cnt };
  G.__cap.on = CAPF.has(f);
  ps.step(0.1, tuning);
  if (CAPF.has(f)) {
    const d: Record<string, number> = {};
    for (const k of Object.keys(G.__cnt)) d[k] = G.__cnt[k] - before[k];
    const recs = G.__cap.list;
    const colKinds: Record<string, number> = {};
    for (const r of recs) if (r.fn === "col") colKinds[`stiff${r.stiffness}${r.collector ? "+col" : ""}${r.violations ? "+vio" : ""}`] = (colKinds[`stiff${r.stiffness}${r.collector ? "+col" : ""}${r.violations ? "+vio" : ""}`] ?? 0) + 1;
    console.log(`frame ${f}: records ${recs.length} ${JSON.stringify(colKinds)} funnel ${JSON.stringify(d)}`);
    writeFileSync(join(resolve(".claude/probes/K1704/out"), `cap_${LINK}_f${f}.bin`), serialize(recs));
    G.__cap.list = [];
  }
}
console.log(`${LINK}: done, ${ps.particleCount} particles`);

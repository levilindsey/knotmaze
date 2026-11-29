// K1636 s1 difficulty table: per census maze, the walk graph's junction count, optimal path length, dead ends,
// runs, plus the plan's splice counts. No physics.   npx tsx diff.mts <tag>   writes out/<tag>/diff.json
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build, MAZES } from "./common.mts";
import { buildWalkGraph } from "../../../src/core/walk_graph";
const HERE = dirname(fileURLToPath(import.meta.url));
const tag = process.argv[2] ?? "base";
const OUT = join(HERE, "out", tag);
mkdirSync(OUT, { recursive: true });
const res: any[] = [];
for (const name of Object.keys(MAZES)) {
  const { plan, graph } = build(MAZES[name]);
  const w = buildWalkGraph(graph)!;
  let junctions = 0, ends = 0;
  for (const v of w.vertices.values()) {
    if (v.isEnd) { if (v.id !== w.start && v.id !== w.exit) ends++; } else if (v.edges.length >= 3 || graph.nodes.get(v.id)!.type === "junction") junctions++;
  }
  const r = {
    name, junctions, optimal: +w.optimalLength.toFixed(3), deadEnds: ends, runs: w.edges.length,
    span: plan.spanningSplices.length, choice: plan.choiceSplices.length,
    merges: plan.spanningMerges.length + plan.fourWayMerges.length,
  };
  res.push(r);
  console.log(JSON.stringify(r));
}
writeFileSync(join(OUT, "diff.json"), JSON.stringify(res, null, 1));

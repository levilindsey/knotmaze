// K1636 s1: color_rule's "under ice" case per seed, master | now (draws, bites).   npx tsx colorpins.mts
import { generateLatticeKnotwork } from "../../../src/core/lattice_grower";
import { buildMazePlan, DEFAULT_MAZE_PARAMS } from "../../../src/core/maze_plan";
import { buildMazePlan as masterPlan } from "./master_plan";
import { applyMazePlan, applyMazeCuts } from "../../../src/core/maze_apply";
import { buildWalkGraph } from "../../../src/core/walk_graph";
import { walkerMapOf } from "../../../src/game/walker";
import { placeColors } from "../../../src/game/color_rule";
import { placeIce } from "../../../src/game/ice";

function maze(seed: number, which: "master" | "now") {
  const graph = generateLatticeKnotwork({ gridSize: 8, weaveDensity: 0.3, turnBias: 0.6, randSeed: seed });
  const mp = { ...DEFAULT_MAZE_PARAMS, deadEndDensity: 0.3 };
  const plan = which === "now" ? buildMazePlan(graph, mp) : (masterPlan(graph, mp) as ReturnType<typeof buildMazePlan>);
  applyMazeCuts(graph, plan, applyMazePlan(graph, plan));
  const walk = buildWalkGraph(graph)!;
  return { walk, cont: walkerMapOf(graph, walk).cont };
}
for (let seed = 1; seed <= 16; seed++) {
  const row: string[] = [];
  for (const w of ["master", "now"] as const) {
    const { walk, cont } = maze(seed, w);
    const icy = placeIce(walk, cont, 0.25, seed).layout!;
    const p = placeColors(walk, "alternate", seed, { cont, icy });
    row.push(`${w}: bites ${p.bites} draws ${p.draws}`);
  }
  console.log(`seed ${seed}  ${row.join("  |  ")}`);
}

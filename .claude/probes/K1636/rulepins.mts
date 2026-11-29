// K1636 s1: the rule tests' small mazes (test/game/rule_fixtures.ts ruleMaze, gs 8), master | now.
//   npx tsx rulepins.mts      per seed: walk runs, one-way core runs, junctions, optimal; and seeds 1..30
//                             whose controller places no hidden run under colorRule alternate (hidden_runs K763)
import { generateLatticeKnotwork } from "../../../src/core/lattice_grower";
import { buildMazePlan, DEFAULT_MAZE_PARAMS } from "../../../src/core/maze_plan";
import { buildMazePlan as masterPlan } from "./master_plan";
import { applyMazePlan, applyMazeCuts } from "../../../src/core/maze_apply";
import { buildWalkGraph } from "../../../src/core/walk_graph";
import { walkerMapOf } from "../../../src/game/walker";
import { oneWayCore } from "../../../src/game/one_way";
import { plainRule, ruleSearch } from "../../../src/game/rule_search";
import { FabricMazeController, type FabricRules } from "../../../src/game/fabric_controller";

function maze(seed: number, which: "master" | "now") {
  const graph = generateLatticeKnotwork({ gridSize: 8, weaveDensity: 0.3, turnBias: 0.6, randSeed: seed });
  const mp = { ...DEFAULT_MAZE_PARAMS, deadEndDensity: 0.3 };
  const plan = which === "now" ? buildMazePlan(graph, mp) : (masterPlan(graph, mp) as ReturnType<typeof buildMazePlan>);
  applyMazeCuts(graph, plan, applyMazePlan(graph, plan));
  const walk = buildWalkGraph(graph)!;
  return { graph, walk, cont: walkerMapOf(graph, walk).cont, plan };
}
for (const seed of [1, 2, 3, 5, 7, 8, 13, 21]) {
  const row: string[] = [];
  for (const w of ["master", "now"] as const) {
    const { walk, plan } = maze(seed, w);
    const core = oneWayCore(walk, ruleSearch(walk, plainRule(walk)).routeRuns);
    row.push(`${w}: runs ${walk.edges.length} core ${core.runs.length} choice ${plan.choiceSplices.length} opt ${walk.optimalLength.toFixed(2)}`);
  }
  console.log(`seed ${seed}  ${row.join("  |  ")}`);
}
const none: Record<string, number[]> = { master: [], now: [] };
for (const w of ["master", "now"] as const) {
  for (let seed = 1; seed <= 30; seed++) {
    const { walk, cont } = maze(seed, w);
    const c = new FabricMazeController(walk, false, null, { hiddenRuns: 2, colorRule: "alternate" } as FabricRules, { seed, cont: () => cont });
    if (c.ruleLook!.hidden === null) none[w].push(seed);
  }
}
console.log("no hidden run placed under alternate:", JSON.stringify(none));

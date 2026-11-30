// K1637 s1: K1636 common.mts with the plan from rule_plan.ts (env K1637_RULE/K1637_D); the replica check only when the rule is off.
// K1636 s1 probe helpers: build a link's graph, plan and final graph in Node (scene_graph's steps, plan kept).
import { parseParams } from "../../../src/ui/url_state";
import { generateLatticeKnotwork } from "../../../src/core/lattice_grower";
import { DEFAULT_MAZE_PARAMS } from "../../../src/core/maze_plan";
import { buildMazePlan, K1637_RULE } from "./rule_plan";
import type { MazePlan } from "../../../src/core/maze_plan";
import { applyMazePlan, applyMazeCuts } from "../../../src/core/maze_apply";
import { planAnchors } from "../../../src/core/shapes";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import type { TangleGraph } from "../../../src/core/types";
import { NODE_TYPE } from "../../../src/core/types";

export const MAZES: Record<string, string> = {};
for (const s of ["3", "4", "5", "6", "7", "8", "9", "a", "b", "c", "d"]) MAZES[`A_${s}`] = `?${s}.FGH1HtvQeDjm6e4BII`;
for (const s of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "a"]) MAZES[`D_${s}`] = `?${s}&tlk=border`;
MAZES["L"] = "?3.FCBQ1H6L4-6NPbeg8HHN09w";

export function build(q: string): { p: any; pre: TangleGraph; plan: MazePlan; graph: TangleGraph; hue: number[] } {
  const p: any = parseParams(q);
  const gen = { gridSize: p.gridSize, weaveDensity: p.weaveDensity, turnBias: p.turnBias, randSeed: p.seed, shape: p.shape };
  const mp = {
    ...DEFAULT_MAZE_PARAMS,
    branchDensity: p.branchDensity, fourWayFraction: p.fourWayFraction, deadEndDensity: p.deadEndDensity,
    deadEndLength: p.deadEndLength, hCutShare: p.hCutShare, exitCorridor: p.exitCorridor, exitFlank: p.exitFlank,
    exitTaperRadius: p.exitTaperRadius, exitTaperStrength: p.exitTaperStrength, greedyTrap: p.greedyTrap,
    trapTargetF: p.trapTargetF, trapTargetH: p.trapTargetH, trapMaxF: p.trapMaxF, trapMaxH: p.trapMaxH,
    trapMaxGrow: p.trapMaxGrow, trapRadius: p.trapRadius, trapIters: p.trapIters, trapTries: p.trapTries,
    trapSurplus: p.trapSurplus, entranceClearance: p.entranceClearance, exitClearance: p.exitClearance,
    junctionSpacing: p.junctionSpacing, ...planAnchors(p.shape, p.gridSize, p.startAnchor, p.exitAnchor),
  };
  if (p.greedyTrap !== "off") throw new Error("greedyTrap on: not replicated");
  const pre = generateLatticeKnotwork(gen);
  const graph = generateLatticeKnotwork(gen);
  const plan = buildMazePlan(pre, mp as any);
  const hue = applyMazePlan(graph, plan);
  applyMazeCuts(graph, plan, hue);
  const ref = buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  if (K1637_RULE === "off" && (ref.strands.length !== graph.strands.length || ref.nodes.size !== graph.nodes.size)) throw new Error("replica mismatch");
  return { p, pre, plan, graph, hue };
}

export const isX = (g: TangleGraph, id: string) => g.nodes.get(id)?.type === NODE_TYPE.CROSSING;
export const isJ = (g: TangleGraph, id: string) => g.nodes.get(id)?.type === NODE_TYPE.JUNCTION;
export function edgeLen(g: TangleGraph, eid: string): number {
  const pts = g.edges.get(eid)!.latticePoints; let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
}

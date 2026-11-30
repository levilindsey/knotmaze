// K1637 s1: difficulty now (src) | rule copy (rule_plan.ts, env K1637_RULE/K1637_D) over dailies 1..N. No physics.
//   npx tsx wide.mts [N=120]     writes out/wide/wide.json, prints the distribution
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { dailyParams } from "../../../src/ui/daily_link";
import { generateLatticeKnotwork } from "../../../src/core/lattice_grower";
import { buildMazePlan, DEFAULT_MAZE_PARAMS } from "../../../src/core/maze_plan";
import { buildMazePlan as masterPlan, K1637_STATS } from "./rule_plan";
import { applyMazePlan, applyMazeCuts } from "../../../src/core/maze_apply";
import { buildWalkGraph } from "../../../src/core/walk_graph";
import { planAnchors } from "../../../src/core/shapes";

const HERE = dirname(fileURLToPath(import.meta.url));
const N = +(process.argv[2] ?? 120);
function stats(p: any, which: "master" | "now") {
  const gen = { gridSize: p.gridSize, weaveDensity: p.weaveDensity, turnBias: p.turnBias, randSeed: p.seed, shape: p.shape };
  const mp: any = {
    ...DEFAULT_MAZE_PARAMS,
    branchDensity: p.branchDensity, fourWayFraction: p.fourWayFraction, deadEndDensity: p.deadEndDensity,
    deadEndLength: p.deadEndLength, hCutShare: p.hCutShare, exitCorridor: p.exitCorridor, exitFlank: p.exitFlank,
    exitTaperRadius: p.exitTaperRadius, exitTaperStrength: p.exitTaperStrength,
    entranceClearance: p.entranceClearance, exitClearance: p.exitClearance,
    junctionSpacing: p.junctionSpacing, ...planAnchors(p.shape, p.gridSize, p.startAnchor, p.exitAnchor),
  };
  const pre = generateLatticeKnotwork(gen);
  const graph = generateLatticeKnotwork(gen);
  const plan: any = which === "master" ? buildMazePlan(pre, mp) : masterPlan(pre, mp);
  applyMazeCuts(graph, plan, applyMazePlan(graph, plan));
  const w = buildWalkGraph(graph)!;
  let junctions = 0, ends = 0;
  for (const v of w.vertices.values()) {
    if (v.isEnd) { if (v.id !== w.start && v.id !== w.exit) ends++; } else if (v.edges.length >= 3 || graph.nodes.get(v.id)!.type === "junction") junctions++;
  }
  return { junctions, optimal: w.optimalLength, deadEnds: ends, choice: plan.choiceSplices.length };
}
const rows: any[] = [];
for (let n = 1; n <= N; n++) {
  const p: any = dailyParams(n);
  if (p.greedyTrap !== "off") throw new Error("greedyTrap on");
  const a = stats(p, "master"), b = stats(p, "now");
  rows.push({ n, a, b });
}
mkdirSync(join(HERE, "out", "wide_" + (process.env.K1637_RULE ?? "off") + (process.env.K1637_D ?? "")), { recursive: true });
writeFileSync(join(HERE, "out", "rule", "wide_" + (process.env.K1637_RULE ?? "off") + ".json"), JSON.stringify(rows));
const pct = (u: number, v: number) => ((v - u) / u) * 100;
const q = (xs: number[], f: number) => { const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
for (const k of ["junctions", "optimal", "deadEnds", "choice"] as const) {
  const d = rows.map((r) => pct(r.a[k], r.b[k]));
  const mean = d.reduce((s, x) => s + x, 0) / d.length;
  const sa = rows.reduce((s, r) => s + r.a[k], 0), sb = rows.reduce((s, r) => s + r.b[k], 0);
  console.log(`${k.padEnd(9)} total ${sa.toFixed(1)} | ${sb.toFixed(1)} (${pct(sa, sb).toFixed(2)}%)  per-maze mean ${mean.toFixed(2)}%  p10 ${q(d, 0.1).toFixed(1)} median ${q(d, 0.5).toFixed(1)} p90 ${q(d, 0.9).toFixed(1)}  min ${Math.min(...d).toFixed(1)} max ${Math.max(...d).toFixed(1)}  |d|>5%: ${d.filter((x) => Math.abs(x) > 5).length}  unchanged ${d.filter((x) => x === 0).length}/${d.length}`);
}
const same = rows.filter((r) => JSON.stringify(r.a) === JSON.stringify(r.b)).length;
console.log(`mazes with every stat unchanged: ${same}/${rows.length}  candidates kept ${K1637_STATS.kept} rejected ${K1637_STATS.rejected}`);

// diag1206 dragcost: the physics step's cost per substep at two src trees (K1643 s1's cull_bench, without the patch).
// Question: how much cheaper is a substep today than at the build the Pixel was last measured on (K1369 s4, effc15f0,
// about 10 ms a substep on the prime core)? Steps each link from load in 0.1-s frames (12 substeps each) on root O
// (an exported old src/, untracked) and root N (the checkout), alternating, and prints ms per substep. From load, not a
// drag: the ratio between the trees is the answer, not the absolute ms. Particle counts show whether a link builds the
// same design on both trees (a default change between them moves it). Run under the perf lock:
//   node scripts/run_node.mjs .claude/probes/diag1206/dragcost/step_bench.ts <rootO> <rootN> [rounds=3] [frames=40]
import { resolve } from "node:path";

const [, , rootO, rootN, roundsArg, framesArg] = process.argv;
const ROUNDS = +(roundsArg ?? 3);
const FRAMES = +(framesArg ?? 40);
const jobs: Array<[string, string]> = [
  ["A", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant"],
  ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
  ["B", "?b.FMKB4DIQ&am=instant"],
];
const fsUrl = (root: string, p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
async function load(root: string) {
  const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl(root, "src/physics/particle_system.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl(root, "src/core/scene_graph.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fsUrl(root, "src/ui/url_state.ts"));
  return { ParticleSystem, buildSceneGraph, parseParams };
}
const mods = { O: await load(rootO), N: await load(rootN) };

function run(k: "O" | "N", query: string) {
  const m = mods[k];
  const p = m.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  const t0 = performance.now();
  for (let f = 0; f < FRAMES; f++) ps.step(0.1, tuning);
  const ms = performance.now() - t0;
  return { msSub: ms / (FRAMES * 12), n: ps.particleCount, sim: ps.simTime };
}

const res: Record<string, number[]> = {};
const parts: Record<string, string> = {};
for (let r = 0; r < ROUNDS; r++) {
  for (const [name, query] of jobs) {
    for (const k of (r % 2 === 0 ? ["O", "N"] : ["N", "O"]) as Array<"O" | "N">) {
      const o = run(k, query);
      (res[`${name} ${k}`] ??= []).push(o.msSub);
      parts[`${name} ${k}`] = `particles ${o.n}, sim ${o.sim.toFixed(2)} s`;
    }
  }
}
const medOf = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const [name] of jobs) {
  const o = medOf(res[`${name} O`]), n = medOf(res[`${name} N`]);
  console.log(`SUMMARY ${name}: O ${o.toFixed(3)} ms/substep (${parts[`${name} O`]}), N ${n.toFixed(3)} ms/substep (${parts[`${name} N`]}), N/O ${(n / o).toFixed(3)}`);
}

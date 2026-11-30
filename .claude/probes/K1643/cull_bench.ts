// K1643 s1: what an exact AABB reject in applySegmentCollision's pair loop would buy (cull.patch, applied to
// a copy of src/ under exp_cull/, never to src/). Steps each link from load in 0.1-s frames on the checkout's
// src (arm M) and on the copy with the reject on (arm C), alternating, and prints ms per step, the candidate
// pairs the reject drops (one counting run per link), and whether the two arms' positions stay bit-identical.
// Run under the perf lock:
//   node scripts/run_node.mjs .claude/probes/K1643/cull_bench.ts <rootM> <rootC> [rounds=3] [frames=40]
import { resolve } from "node:path";

const [, , rootM, rootC, roundsArg, framesArg] = process.argv;
const ROUNDS = +(roundsArg ?? 3);
const FRAMES = +(framesArg ?? 40);
const jobs: Array<[string, string]> = [
  ["A", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant"],
  ["D", "?196lh5l"],
  ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
];
const fsUrl = (root: string, p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
async function load(root: string) {
  const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl(root, "src/physics/particle_system.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl(root, "src/core/scene_graph.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fsUrl(root, "src/ui/url_state.ts"));
  return { ParticleSystem, buildSceneGraph, parseParams };
}
const mods = { M: await load(rootM), C: await load(rootC) };
type Cull = { cand: number; kept: number; on: boolean; count: boolean };
const G = globalThis as { __k43cull?: Cull };

function fnv(a: Float32Array): string {
  const u = new Uint32Array(a.buffer, a.byteOffset, a.length);
  let h = 0x811c9dc5;
  for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

function run(k: "M" | "C", query: string, cull: Cull | undefined) {
  const m = mods[k];
  const p = m.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  G.__k43cull = cull;
  const times: number[] = [];
  for (let f = 0; f < FRAMES; f++) {
    const t0 = performance.now();
    ps.step(0.1, tuning);
    times.push(performance.now() - t0);
  }
  G.__k43cull = undefined;
  const s = [...times].sort((a, b) => a - b);
  return { med: s[s.length >> 1], mean: times.reduce((a, b) => a + b, 0) / times.length, hash: fnv(ps.positions), n: ps.particleCount, sim: ps.simTime };
}

const res: Record<string, { mean: number[]; med: number[]; hash: Set<string> }> = {};
for (const [name, query] of jobs) {
  const cull: Cull = { cand: 0, kept: 0, on: true, count: true };
  const c = run("C", query, cull);
  console.log(`pairs ${name}: particles ${c.n}, sim ${c.sim.toFixed(2)} s, candidates ${cull.cand}, kept ${cull.kept} (${((100 * cull.kept) / Math.max(1, cull.cand)).toFixed(1)} %), dropped ${(100 - (100 * cull.kept) / Math.max(1, cull.cand)).toFixed(1)} %`);
}
for (let r = 0; r < ROUNDS; r++) {
  for (const [name, query] of jobs) {
    for (const k of (r % 2 === 0 ? ["M", "C"] : ["C", "M"]) as Array<"M" | "C">) {
      const o = run(k, query, k === "C" ? { cand: 0, kept: 0, on: true, count: false } : undefined);
      const key = `${name} ${k}`;
      (res[key] ??= { mean: [], med: [], hash: new Set() });
      res[key].mean.push(o.mean); res[key].med.push(o.med); res[key].hash.add(o.hash);
      console.log(`round ${r} ${key} mean ${o.mean.toFixed(2)} ms med ${o.med.toFixed(2)} ms per 0.1-s step (${FRAMES} steps), hash ${o.hash}`);
    }
  }
}
const medOf = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const [name] of jobs) {
  const a = res[`${name} M`], b = res[`${name} C`];
  const same = a.hash.size === 1 && b.hash.size === 1 && [...a.hash][0] === [...b.hash][0];
  console.log(`SUMMARY ${name}: M mean ${medOf(a.mean).toFixed(2)} ms, C mean ${medOf(b.mean).toFixed(2)} ms, C/M ${(medOf(b.mean) / medOf(a.mean)).toFixed(3)}; positions ${same ? "bit-identical" : `DIFFER (${[...a.hash]} vs ${[...b.hash]})`}`);
}

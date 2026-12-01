// K1643 s8: master (M) vs candidate (C) physics step timing + exactness, in Node.
// Like ../K1643/cull_bench.ts, but the hash covers every frame's positions AND zPos, the emergent
// collector and the violation list (all of what applySegmentCollision writes), not only the end positions.
//   node scripts/run_node.mjs .claude/probes/K1643s8/bench.ts <rootM> <rootC> [rounds=3] [frames=40] [only=A,D,L] [arms=MC]
// arms=M or arms=C runs one arm only (for a CPU profile).
import { resolve } from "node:path";

const [, , rootM, rootC, roundsArg, framesArg, onlyArg, armsArg] = process.argv;
const ROUNDS = +(roundsArg ?? 3);
const FRAMES = +(framesArg ?? 40);
const ONLY = (onlyArg ?? "A,D,L").split(",");
const ARMS = (armsArg ?? "MC").split("") as Array<"M" | "C">;
const jobs: Array<[string, string]> = ([
  ["A", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant"],
  ["D", "?196lh5l"],
  ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
] as Array<[string, string]>).filter(([n]) => ONLY.includes(n));
const fsUrl = (root: string, p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
async function load(root: string) {
  const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl(root, "src/physics/particle_system.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl(root, "src/core/scene_graph.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fsUrl(root, "src/ui/url_state.ts"));
  return { ParticleSystem, buildSceneGraph, parseParams };
}
const mods: Record<string, Awaited<ReturnType<typeof load>>> = {};
if (ARMS.includes("M")) mods.M = await load(rootM);
if (ARMS.includes("C")) mods.C = await load(rootC);

let h = 0x811c9dc5;
function mix(a: Float32Array, n = a.length): void {
  const u = new Uint32Array(a.buffer, a.byteOffset, n);
  for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
}
function mixN(n: number): void { h ^= n; h = Math.imul(h, 0x01000193) >>> 0; }

function run(k: "M" | "C", query: string) {
  const m = mods[k];
  const p = m.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  const any = ps as unknown as {
    zPos: Float32Array; emergentCollector: { data: Float32Array; n: number }; violationList: { data: Float32Array; n: number };
  };
  h = 0x811c9dc5;
  const times: number[] = [];
  for (let f = 0; f < FRAMES; f++) {
    const t0 = performance.now();
    ps.step(0.1, tuning);
    times.push(performance.now() - t0);
    mix(ps.positions); mix(any.zPos);
    mixN(any.emergentCollector.n); mix(any.emergentCollector.data, any.emergentCollector.n * 4);
    mixN(any.violationList.n); mix(any.violationList.data, any.violationList.n * 3);
  }
  const s = [...times].sort((a, b) => a - b);
  return { med: s[s.length >> 1], mean: times.reduce((a, b) => a + b, 0) / times.length, hash: h.toString(16).padStart(8, "0"), n: ps.particleCount, sim: ps.simTime };
}

const res: Record<string, { mean: number[]; med: number[]; hash: Set<string> }> = {};
for (let r = 0; r < ROUNDS; r++) {
  for (const [name, query] of jobs) {
    const order = r % 2 === 0 ? ARMS : [...ARMS].reverse();
    for (const k of order) {
      const o = run(k, query);
      const key = `${name} ${k}`;
      (res[key] ??= { mean: [], med: [], hash: new Set() });
      res[key].mean.push(o.mean); res[key].med.push(o.med); res[key].hash.add(o.hash);
      console.log(`round ${r} ${key} mean ${o.mean.toFixed(2)} ms med ${o.med.toFixed(2)} ms per 0.1-s step (${FRAMES} steps, ${o.n} particles, sim ${o.sim.toFixed(2)}), hash ${o.hash}`);
    }
  }
}
const medOf = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
if (ARMS.length === 2) {
  for (const [name] of jobs) {
    const a = res[`${name} M`], b = res[`${name} C`];
    const same = a.hash.size === 1 && b.hash.size === 1 && [...a.hash][0] === [...b.hash][0];
    console.log(`SUMMARY ${name}: M mean ${medOf(a.mean).toFixed(2)} ms, C mean ${medOf(b.mean).toFixed(2)} ms, C/M ${(medOf(b.mean) / medOf(a.mean)).toFixed(3)}; state ${same ? "bit-identical" : `DIFFER (${[...a.hash]} vs ${[...b.hash]})`}`);
  }
}

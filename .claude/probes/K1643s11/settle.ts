// K1643 s11: drift, sleep and determinism of the probe schemes against master, in Node.
//   node scripts/run_node.mjs .claude/probes/K1643s11/settle.ts <rootM> <rootC> <only=A,D,L> <maxSim> <scheme>...
// Each scheme string ("list,k=1,m=0.25", "skin,m=0.2", "grid,k=2", ...) runs on rootC (globalThis.__k1643s11),
// "M" runs master on rootM. Per link: 40 frames of 0.1 s (bench.ts's load), then on to the sleep gate (main.ts's,
// physics/sleep_gate.ts) or maxSim. Reports the 40-frame and at-rest position differences against M (2D, per
// particle: max, p99, mean; zPos max), the sleep sim time, hashes of every frame (determinism: "x2" suffix on a
// scheme runs it twice and compares), and the list's build/pass counts.
import { resolve } from "node:path";

const [, , rootM, rootC, onlyArg, maxSimArg, ...schemes] = process.argv;
const ONLY = (onlyArg ?? "A,D,L").split(",");
const MAX_SIM = +(maxSimArg ?? 30);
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
  const { SleepGate, physicsQuiet } = await import(/* @vite-ignore */ fsUrl(root, "src/physics/sleep_gate.ts"));
  const forces = await import(/* @vite-ignore */ fsUrl(root, "src/physics/forces.ts"));
  return { ParticleSystem, buildSceneGraph, parseParams, SleepGate, physicsQuiet, forces };
}
const M = await load(rootM);
const C = await load(rootC);

let h = 0x811c9dc5;
function mix(a: Float32Array, n = a.length): void {
  const u = new Uint32Array(a.buffer, a.byteOffset, n);
  for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
}
function mixN(n: number): void { h ^= n; h = Math.imul(h, 0x01000193) >>> 0; }
let maxLen = 0; // the longest segment seen in a run (the grid walk's completeness needs it small)

interface Run {
  p40: Float32Array; z40: Float32Array; pRest: Float32Array; zRest: Float32Array; ms40: number; sleep: number;
  simEnd: number; why: string; h40: string; hAll: string; builds: number; passes: number; pairs: number; tw: number; n: number;
}
function run(mods: typeof M, query: string, scheme: string | null, jitter = 0): Run {
  const g = globalThis as unknown as { __k1643s11?: string };
  if (scheme) g.__k1643s11 = scheme; else delete g.__k1643s11;
  const st = mods.forces.s11Stats as { builds: number; passes: number; pairs: number } | undefined;
  if (st) { st.builds = 0; st.passes = 0; st.pairs = 0; }
  const p = mods.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = mods.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new mods.ParticleSystem(graph);
  const any = ps as unknown as {
    zPos: Float32Array; emergentCollector: { data: Float32Array; n: number }; violationList: { data: Float32Array; n: number };
  };
  const gate = new mods.SleepGate();
  // The chaos control ("jit=<eps>", master only): every coordinate nudged by a fixed pseudo-random +-eps/2 at load,
  // so a scheme's drift can be read against what any tiny perturbation of master does.
  if (jitter) for (let i = 0; i < ps.positions.length; i++) ps.positions[i] += jitter * (((Math.imul(i + 1, 2654435761) >>> 0) % 1000) / 1000 - 0.5);
  h = 0x811c9dc5;
  let ms = 0;
  let p40 = new Float32Array(0), z40 = new Float32Array(0), h40 = "";
  let sleep = Infinity;
  let frames = 0;
  maxLen = 0;
  while (ps.simTime < MAX_SIM) {
    const sim0 = ps.simTime;
    const t0 = performance.now();
    ps.step(0.1, tuning);
    const dt = performance.now() - t0;
    frames++;
    if (frames <= 40) ms += dt;
    mix(ps.positions); mix(any.zPos);
    mixN(any.emergentCollector.n); mix(any.emergentCollector.data, any.emergentCollector.n * 4);
    mixN(any.violationList.n); mix(any.violationList.data, any.violationList.n * 3);
    {
      const nx = (ps as unknown as { topology: { next: Int32Array } }).topology.next;
      for (let i = 0; i < ps.particleCount; i++) {
        maxLen = Math.max(maxLen, Math.hypot(ps.positions[nx[i] * 2] - ps.positions[i * 2], ps.positions[nx[i] * 2 + 1] - ps.positions[i * 2 + 1]));
      }
    }
    if (frames === 40) { p40 = ps.positions.slice(); z40 = any.zPos.slice(); h40 = h.toString(16).padStart(8, "0"); }
    const quiet = gate.frame(mods.physicsQuiet(ps), ps.simTime - sim0);
    if (quiet && frames >= 40) { sleep = ps.simTime; break; }
    if (quiet && sleep === Infinity) sleep = ps.simTime; // slept before frame 40 (keep stepping to 40)
  }
  return {
    p40, z40, pRest: ps.positions.slice(), zRest: any.zPos.slice(), ms40: ms / 40, sleep, simEnd: ps.simTime,
    why: sleep === Infinity ? ` [awake: maxMove ${(ps as unknown as { maxMove: number }).maxMove.toExponential(2)} riders ${(ps as unknown as { ridersPending: number }).ridersPending} settled ${(ps as unknown as { settleComplete: boolean }).settleComplete}]` : "",
    h40, hAll: h.toString(16).padStart(8, "0"), builds: st?.builds ?? 0, passes: st?.passes ?? 0, pairs: st?.pairs ?? 0,
    tw: tuning.threadWidth, n: ps.particleCount,
  };
}
function diff(a: Float32Array, b: Float32Array, za: Float32Array, zb: Float32Array) {
  const n = a.length >> 1;
  const d: number[] = [];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = Math.sqrt((a[2 * i] - b[2 * i]) ** 2 + (a[2 * i + 1] - b[2 * i + 1]) ** 2);
    d.push(v); sum += v;
  }
  d.sort((x, y) => x - y);
  let zmax = 0;
  for (let i = 0; i < za.length; i++) zmax = Math.max(zmax, Math.abs(za[i] - zb[i]));
  return { max: d[n - 1], p99: d[Math.floor(n * 0.99)], mean: sum / n, zmax };
}
const f = (x: number, k = 4): string => (Number.isFinite(x) ? x.toFixed(k) : String(x));

for (const [name, query] of jobs) {
  const base = run(M, query, null);
  console.log(`${name} M: ms40 ${f(base.ms40, 2)} sleep ${f(base.sleep, 2)} simEnd ${f(base.simEnd, 2)} h40 ${base.h40} hAll ${base.hAll} n ${base.n} tw ${base.tw} maxSegLen ${f(maxLen)}`);
  for (const s0 of schemes) {
    const twice = s0.endsWith("x2");
    const s = twice ? s0.slice(0, -2) : s0;
    const jit = s.startsWith("jit=") ? +s.slice(4) : 0;
    const r = jit ? run(M, query, null, jit) : run(C, query, s);
    let det = "";
    if (twice) {
      const r2 = jit ? run(M, query, null, jit) : run(C, query, s);
      det = r2.hAll === r.hAll && r2.h40 === r.h40 ? " det same" : ` det DIFFER (${r.hAll} vs ${r2.hAll})`;
    }
    const d40 = diff(base.p40, r.p40, base.z40, r.z40);
    const dR = diff(base.pRest, r.pRest, base.zRest, r.zRest);
    const ppb = r.builds ? r.pairs / r.builds : 0;
    console.log(
      `${name} ${s}: ms40 ${f(r.ms40, 2)} C/M ${f(r.ms40 / base.ms40, 3)} | 40f max ${f(d40.max)} p99 ${f(d40.p99)} mean ${f(d40.mean)} zmax ${f(d40.zmax)}` +
      ` | rest max ${f(dR.max)} p99 ${f(dR.p99)} mean ${f(dR.mean)} zmax ${f(dR.zmax)} | sleep ${f(r.sleep, 2)}${r.why} (M ${f(base.sleep, 2)})` +
      ` | builds ${r.builds} passes ${r.passes} pairs/build ${ppb.toFixed(0)} | h40 ${r.h40} hAll ${r.hAll}${det}`
    );
  }
}

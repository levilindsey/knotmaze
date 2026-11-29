// K1626 s6: step cost on one frozen state, master (out/rm/src) against this worktree, in one process.
// Settles master's build of the link for SETTLE step(0.1) frames, copies that state (positions, prev, zPos,
// every pass's ctrl) into BOTH builds, then per rep: restores the copy into both and times one step(0.1)
// each, alternating which goes first. Both builds therefore step the SAME state every rep. Prints the
// median ms per build and the median per-rep ratio B/A.
//   node scripts/run_node.mjs .claude/probes/K1626/perf6.ts <query> [--settle 80] [--reps 40]
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const query = args[0];
let settle = 80, reps = 40;
for (let i = 1; i < args.length; i++) {
  if (args[i] === "--settle") settle = Number(args[++i]);
  else if (args[i] === "--reps") reps = Number(args[++i]);
}
async function load(root: string) {
  const fs = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
  const PSM = await import(/* @vite-ignore */ fs("physics/particle_system.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fs("ui/url_state.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fs("core/scene_graph.ts"));
  const params = parseParams(query);
  const graph = buildSceneGraph({ ...params, title: "", glyphs2: "" }).graph;
  const ps = new PSM.ParticleSystem(graph);
  const tuning = { temperature: 0, slack: params.slack, drag: params.drag, repulsion: params.repulsion, bend: params.bend,
    smooth: params.smooth, stiffness: params.stiffness, gridAlign: params.gridAlign, threadWidth: params.threadWidth } as Record<string, number>;
  return { ps, tuning };
}
// env AROOT / BROOT override the two src roots (an A/A control: BROOT=<A's root>).
const A = await load(process.env.AROOT ? resolve(process.env.AROOT) : resolve(here, "out/rm/src"));
const B = await load(process.env.BROOT ? resolve(process.env.BROOT) : resolve(here, "../../../src"));
for (let f = 0; f < settle; f++) A.ps.step(0.1, A.tuning);
B.ps.step(0.1, B.tuning); // one step so B's width-derived scales are set, then take A's state
type S = { pos: Float32Array; prev: Float32Array; z: Float32Array; ctrl: number[] };
const take = (ps: any): S => ({ pos: Float32Array.from(ps.positions), prev: Float32Array.from(ps.prev), z: Float32Array.from(ps.zPos),
  ctrl: ps.crossings.flatMap((x: any) => [x.over.ctrl, x.under.ctrl]) });
const put = (ps: any, s: S): void => {
  ps.positions.set(s.pos); ps.prev.set(s.prev); ps.zPos.set(s.z);
  ps.crossings.forEach((x: any, i: number) => { x.over.ctrl = s.ctrl[2 * i]; x.under.ctrl = s.ctrl[2 * i + 1]; });
};
if (A.ps.particleCount !== B.ps.particleCount || A.ps.crossings.length !== B.ps.crossings.length) throw new Error("layouts differ");
const snap = take(A.ps);
const tA: number[] = [], tB: number[] = [];
const time = (s: { ps: any; tuning: unknown }): number => { put(s.ps, snap); const t0 = performance.now(); s.ps.step(0.1, s.tuning); return performance.now() - t0; };
for (let r = 0; r < reps + 3; r++) {
  let a: number, b: number;
  if (r % 2 === 0) { a = time(A); b = time(B); } else { b = time(B); a = time(A); }
  if (r >= 3) { tA.push(a); tB.push(b); }
}
const med = (v: number[]): number => [...v].sort((x, y) => x - y)[v.length >> 1];
const ratios = tA.map((a, i) => tB[i] / a);
console.log(`JSON ${JSON.stringify({ query, settle, reps, medA: +med(tA).toFixed(3), medB: +med(tB).toFixed(3), ratio: +med(ratios).toFixed(4) })}`);

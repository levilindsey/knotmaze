// K1626 s5 (perf2.ts of K1622, A = out/rm/src, the hook law's share): physics update cost, A/B IN ONE PROCESS. perf.ps1's separate runs
// varied 30% run to run on one build (machine noise), so this builds the
// link's scene from master's src copy (A) and from the worktree (B) in one
// process and steps them frame by frame, alternating which goes first, so
// both see the same load. Reports per build the median and total ms of the
// timed step(0.1) frames, the median per-frame ratio B/A, and then (B only,
// FRAMES more frames) the share of step time spent in updateArmBends.
//   node scripts/run_node.mjs \
//     .claude/probes/K1626/perf5.ts <query> [--frames 40] [--warm 3]
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const query = args[0];
let frames = 40;
let warm = 3;
for (let i = 1; i < args.length; i++) {
  if (args[i] === "--frames") frames = Number(args[++i]);
  else if (args[i] === "--warm") warm = Number(args[++i]);
}
async function load(root: string) {
  const fs = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
  const PSM = await import(/* @vite-ignore */ fs("physics/particle_system.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fs("ui/url_state.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fs("core/scene_graph.ts"));
  const params = parseParams(query);
  const graph = buildSceneGraph({ ...params, title: "", glyphs2: "" }).graph;
  const ps = new PSM.ParticleSystem(graph);
  const tuning = {
    temperature: 0,
    slack: params.slack,
    drag: params.drag,
    repulsion: params.repulsion,
    bend: params.bend,
    smooth: params.smooth,
    stiffness: params.stiffness,
    gridAlign: params.gridAlign,
    threadWidth: params.threadWidth,
  } as Record<string, number>;
  return { ps, tuning };
}
const A = await load(resolve(here, "out/rm/src"));
const B = await load(resolve(here, "../../../src"));
const tA: number[] = [];
const tB: number[] = [];
const time = (s: { ps: { step: (dt: number, t: unknown) => void }; tuning: unknown }): number => {
  const t0 = performance.now();
  s.ps.step(0.1, s.tuning);
  return performance.now() - t0;
};
for (let f = 0; f < warm + frames; f++) {
  let a: number;
  let b: number;
  if (f % 2 === 0) {
    a = time(A);
    b = time(B);
  } else {
    b = time(B);
    a = time(A);
  }
  if (f >= warm) {
    tA.push(a);
    tB.push(b);
  }
}
const med = (v: number[]): number => [...v].sort((x, y) => x - y)[v.length >> 1];
const sum = (v: number[]): number => v.reduce((x, y) => x + y, 0);
const ratios = tA.map((a, i) => tB[i] / a);
// The arm-bend update's own share (B only; the wrapper's two clock reads per
// substep are inside the measured span, so this slightly overstates it).
let armMs = 0;
let stepMs = 0;
const psB = B.ps as unknown as { applyJointEyeHookRadius?: (r: number, k: number, s: number) => void; step: (dt: number, t: unknown) => void };
if (typeof psB.applyJointEyeHookRadius === "function") {
  const orig = psB.applyJointEyeHookRadius.bind(psB);
  psB.applyJointEyeHookRadius = (r: number, k: number, s: number) => {
    const t0 = performance.now();
    orig(r, k, s);
    armMs += performance.now() - t0;
  };
  for (let f = 0; f < frames; f++) stepMs += time(B);
}
console.log(
  "JSON " +
    JSON.stringify({
      query,
      frames,
      medA: med(tA),
      medB: med(tB),
      sumA: sum(tA),
      sumB: sum(tB),
      totalPct: (100 * (sum(tB) - sum(tA))) / sum(tA),
      medRatioPct: 100 * (med(ratios) - 1),
      armSharePct: stepMs > 0 ? (100 * armMs) / stepMs : null,
      armMs,
      stepMs,
    }),
);

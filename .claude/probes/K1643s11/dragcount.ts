// K1643 s11: a drag on link A in Node, per probe scheme: list builds per substep and step ms (run timings under the
// perf lock). Settles A (0.1 s frames to sim 7.5), then grabs a particle and drags it round a circle for FRAMES
// frames of 1/60 s (exact chase, like the browser's drag), then releases.
//   node scripts/run_node.mjs .claude/probes/K1643s11/dragcount.ts <root> <reps> <scheme>...   ("none" = master)
import { resolve } from "node:path";

const [, , root, repsArg, ...schemes] = process.argv;
const REPS = +(repsArg ?? 1);
const FRAMES = 300;
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl("src/core/scene_graph.ts"));
const { parseParams } = await import(/* @vite-ignore */ fsUrl("src/ui/url_state.ts"));
const forces = await import(/* @vite-ignore */ fsUrl("src/physics/forces.ts"));
const st = forces.s11Stats as { builds: number; passes: number; pairs: number };
const p = parseParams("?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant");
const tuning = {
  temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
  smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
};
const sum: Record<string, number[]> = {};
for (let rep = 0; rep < REPS; rep++) {
  for (const s of schemes) {
    (globalThis as unknown as { __k1643s11?: string }).__k1643s11 = s;
    const graph = buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
    const ps = new ParticleSystem(graph);
    while (ps.simTime < 7.5) ps.step(0.1, tuning);
    const P = ps.positions as Float32Array;
    const n = P.length / 2;
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += P[i * 2]; cy += P[i * 2 + 1]; }
    cx /= n; cy /= n;
    const gx = cx + 3, gy = cy;
    if (ps.grab(gx, gy, 3) < 0) throw new Error("no grab");
    st.builds = 0; st.passes = 0; st.pairs = 0;
    let ms = 0;
    for (let f = 0; f < FRAMES; f++) {
      const a = (f / FRAMES) * Math.PI * 4;
      ps.dragTo(cx + 3 * Math.cos(a), cy + 3 * Math.sin(a));
      const t0 = performance.now();
      ps.step(1 / 60, tuning);
      ms += performance.now() - t0;
    }
    ps.release();
    const sub = st.passes / 4;
    (sum[s] ??= []).push(ms);
    console.log(`${s}: drag ${FRAMES} frames ${ms.toFixed(0)} ms | substeps ${sub} | builds ${st.builds} (${(st.builds / Math.max(1, sub)).toFixed(2)}/substep) | pairs/build ${st.builds ? (st.pairs / st.builds).toFixed(0) : "-"}`);
  }
}
const base = sum["none"];
if (base) {
  const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length;
  for (const s of schemes) console.log(`SUMMARY drag ${s}: mean ${mean(sum[s]).toFixed(0)} ms, C/M ${(mean(sum[s]) / mean(base)).toFixed(3)}`);
}

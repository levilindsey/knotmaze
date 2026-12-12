// K1773: A_4 in Node, two src trees: a scripted drag's cost per substep and its digest. Substeps 0-400 from load
// (awake, settling), grab near the centroid at 400, drag 400-1400 (the K1704 digest path), release, 1400-1600.
// Exactness: the positions + z hash at every 100th substep must be equal between the trees. Timing: ms per substep in
// the settle window (0-400) and the drag window (400-1400), rounds alternating M C / C M. Run under the perf lock:
//   node scripts/run_node.mjs .claude/probes/K1773/bench73.ts <rootM> <rootC> [rounds=3] [link=A]
import { resolve } from "node:path";

const [, , rootM, rootC, roundsArg, linkArg] = process.argv;
const ROUNDS = +(roundsArg ?? 3);
const SUBSTEP = 1 / 120;
const QUERIES: Record<string, string> = {
  A: "?4.FGH1HtvQeDjm6e4BII&am=instant",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
};
const QUERY = QUERIES[linkArg ?? "A"];
const fsUrl = (root: string, p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
async function load(root: string) {
  const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl(root, "src/physics/particle_system.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl(root, "src/core/scene_graph.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fsUrl(root, "src/ui/url_state.ts"));
  return { ParticleSystem, buildSceneGraph, parseParams };
}
const mods = { M: await load(rootM), C: await load(rootC) };

function mix(hash: { h: number }, a: Float32Array): void {
  const u = new Uint32Array(a.buffer, a.byteOffset, a.length);
  for (let i = 0; i < u.length; i++) { hash.h ^= u[i]; hash.h = Math.imul(hash.h, 0x01000193) >>> 0; }
}

function run(k: "M" | "C") {
  const m = mods[k];
  const p = m.parseParams(QUERY);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  const anyPs = ps as unknown as { zPos: Float32Array };
  let cx = 0, cy = 0;
  for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
  cx /= ps.particleCount; cy /= ps.particleCount;
  const hashes: string[] = [];
  const hash = { h: 0x811c9dc5 };
  let settleMs = 0, dragMs = 0, settleN = 0, dragN = 0;
  for (let s = 0; s < 1600; s++) {
    if (s === 400) {
      let best = -1, bestD = Infinity;
      for (let i = 0; i < ps.particleCount; i++) {
        const dx = ps.positions[i * 2] - cx, dy = ps.positions[i * 2 + 1] - cy;
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = i; }
      }
      ps.grabAt(best, ps.positions[best * 2], ps.positions[best * 2 + 1]);
    }
    if (s >= 400 && s < 1400) {
      const t = s - 400;
      ps.dragTo(cx + 3 * Math.sin(t * 0.01), cy + 2 * Math.cos(t * 0.013));
    }
    if (s === 1400) ps.release();
    const t0 = performance.now();
    const n = ps.beginFrame(SUBSTEP);
    for (let q = 0; q < n; q++) ps.runSubstep(tuning);
    const dt = performance.now() - t0;
    if (s < 400) { settleMs += dt; settleN += n; } else if (s < 1400) { dragMs += dt; dragN += n; }
    if ((s + 1) % 100 === 0) {
      hash.h = 0x811c9dc5;
      mix(hash, ps.positions);
      mix(hash, anyPs.zPos);
      hashes.push(hash.h.toString(16).padStart(8, "0"));
    }
  }
  return { hashes, settle: settleMs / settleN, drag: dragMs / dragN, n: ps.particleCount };
}

const res: Record<string, { settle: number[]; drag: number[] }> = { M: { settle: [], drag: [] }, C: { settle: [], drag: [] } };
const hs: Record<string, string> = {};
let diverge = false;
for (let r = 0; r < ROUNDS; r++) {
  for (const k of (r % 2 === 0 ? ["M", "C"] : ["C", "M"]) as Array<"M" | "C">) {
    const o = run(k);
    res[k].settle.push(o.settle); res[k].drag.push(o.drag);
    const h = o.hashes.join(" ");
    if (hs[k] !== undefined && hs[k] !== h) console.log(`${k}: NOT REPEATABLE`);
    hs[k] = h;
    console.log(`round ${r} ${k}: settle ${o.settle.toFixed(3)} ms/substep, drag ${o.drag.toFixed(3)} ms/substep, ${o.n} particles`);
  }
  if (hs.M !== hs.C) diverge = true;
}
const med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(`digest: ${diverge ? "DIVERGE" : "equal at all 16 checkpoints"}\n  M ${hs.M}${diverge ? `\n  C ${hs.C}` : ""}`);
console.log(`SUMMARY settle M ${med(res.M.settle).toFixed(3)} C ${med(res.C.settle).toFixed(3)} C/M ${(med(res.C.settle) / med(res.M.settle)).toFixed(3)} | drag M ${med(res.M.drag).toFixed(3)} C ${med(res.C.drag).toFixed(3)} C/M ${(med(res.C.drag) / med(res.M.drag)).toFixed(3)}`);
process.exit(diverge ? 1 : 0);

// K1704 digest check (brief step 3): 2,000 substeps of a scripted drag on links A and L;
// the position + z arrays' hash must equal master's at every 100th substep.
//   node scripts/run_node.mjs .claude/probes/K1704/digest.ts <rootM> <rootC>
import { resolve } from "node:path";

const [, , rootM, rootC] = process.argv;
const SUBSTEP = 1 / 120;
const QUERIES: Record<string, string> = {
  A: "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
};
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

function run(m: Awaited<ReturnType<typeof load>>, query: string): string[] {
  const p = m.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  const anyPs = ps as unknown as { zPos: Float32Array };
  // Drag target: the particle nearest the knot's centroid at grab time.
  let cx = 0, cy = 0;
  for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
  cx /= ps.particleCount; cy /= ps.particleCount;
  const out: string[] = [];
  const hash = { h: 0x811c9dc5 };
  for (let s = 0; s < 2000; s++) {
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
    const n = ps.beginFrame(SUBSTEP);
    for (let k = 0; k < n; k++) ps.runSubstep(tuning);
    if ((s + 1) % 100 === 0) {
      hash.h = 0x811c9dc5;
      mix(hash, ps.positions);
      mix(hash, anyPs.zPos);
      out.push(hash.h.toString(16).padStart(8, "0"));
    }
  }
  return out;
}

let fail = 0;
for (const [name, query] of Object.entries(QUERIES)) {
  const a = run(mods.M, query);
  const b = run(mods.C, query);
  const same = a.length === b.length && a.every((h, i) => h === b[i]);
  if (!same) fail++;
  console.log(`${name}: ${same ? "digest equal at all 20 checkpoints" : "DIVERGE"} M ${a.join(" ")}`);
  if (!same) console.log(`${name}: C ${b.join(" ")}`);
}
process.exit(fail);

// K1643 s8: applySegmentCollision alone, master (M) vs candidate (C), on captured real passes.
// The capture copy (cap/src, master + an argument recorder) steps each link from the load in 0.1-s frames and
// records every collision pass's inputs in the frames listed; then both functions run every captured pass on
// identical copies: exactness = positions, zPos, emergent rows, violation rows bit-identical after each pass;
// timing = only the calls, R rounds alternating M C / C M.
//   node scripts/run_node.mjs .claude/probes/K1643s8/micro.ts <capRoot> <rootM> <rootC> [rounds=5] [frames=5,20,39] [only=A,D,L]
import { resolve } from "node:path";

const [, , capRoot, rootM, rootC, roundsArg, framesArg, onlyArg] = process.argv;
const ROUNDS = +(roundsArg ?? 5);
const CAPF = new Set((framesArg ?? "5,20,39").split(",").map(Number));
const LAST = Math.max(...CAPF);
const ONLY = (onlyArg ?? "A,D,L").split(",");
const jobs: Array<[string, string]> = ([
  ["A", "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant"],
  ["D", "?196lh5l"],
  ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
] as Array<[string, string]>).filter(([n]) => ONLY.includes(n));
const fsUrl = (root: string, p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const cap = {
  ParticleSystem: (await import(/* @vite-ignore */ fsUrl(capRoot, "src/physics/particle_system.ts"))).ParticleSystem,
  buildSceneGraph: (await import(/* @vite-ignore */ fsUrl(capRoot, "src/core/scene_graph.ts"))).buildSceneGraph,
  parseParams: (await import(/* @vite-ignore */ fsUrl(capRoot, "src/ui/url_state.ts"))).parseParams,
};
type Fn = (...a: unknown[]) => void;
const fns: Record<"M" | "C", Fn> = {
  M: (await import(/* @vite-ignore */ fsUrl(rootM, "src/physics/forces.ts"))).applySegmentCollision,
  C: (await import(/* @vite-ignore */ fsUrl(rootC, "src/physics/forces.ts"))).applySegmentCollision,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = any;
const G = globalThis as { __cap?: { on: boolean; list: Rec[] } };

function capture(query: string): Rec[] {
  const p = cap.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const ps = new cap.ParticleSystem(cap.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph);
  G.__cap = { on: false, list: [] };
  for (let f = 0; f <= LAST; f++) {
    G.__cap.on = CAPF.has(f);
    ps.step(0.1, tuning);
  }
  const list = G.__cap.list;
  G.__cap = undefined;
  return list;
}
function clone(r: Rec): Rec {
  return {
    positions: r.positions.slice(), zPos: r.zPos.slice(),
    collector: r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
    violations: r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined,
  };
}
function call(fn: Fn, r: Rec, w: Rec): void {
  fn(w.positions, w.zPos, r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness, r.contacts,
    r.passCover, w.collector, w.violations, r.jnCover, r.anchored);
}
function same(a: Rec, b: Rec): boolean {
  const eq = (x: Float32Array, y: Float32Array): boolean => {
    const u = new Uint32Array(x.buffer, x.byteOffset, x.length), v = new Uint32Array(y.buffer, y.byteOffset, y.length);
    if (u.length !== v.length) return false;
    for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return false;
    return true;
  };
  if (!eq(a.positions, b.positions) || !eq(a.zPos, b.zPos)) return false;
  for (const k of ["collector", "violations"]) {
    if (!a[k] !== !b[k]) return false;
    if (a[k] && (a[k].n !== b[k].n || !eq(a[k].data, b[k].data))) return false;
  }
  return true;
}

for (const [name, query] of jobs) {
  const recs = capture(query);
  let bad = 0;
  for (const r of recs) {
    const a = clone(r), b = clone(r);
    call(fns.M, r, a); call(fns.C, r, b);
    if (!same(a, b)) bad++;
  }
  const tot: Record<string, number[]> = { M: [], C: [] };
  for (let round = 0; round < ROUNDS; round++) {
    for (const k of (round % 2 === 0 ? ["M", "C"] : ["C", "M"]) as Array<"M" | "C">) {
      const ws = recs.map(clone);
      let t = 0;
      for (let i = 0; i < recs.length; i++) {
        const t0 = performance.now();
        call(fns[k], recs[i], ws[i]);
        t += performance.now() - t0;
      }
      tot[k].push(t / recs.length);
    }
  }
  const med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
  console.log(`${name}: ${recs.length} passes, ${bad === 0 ? "all bit-identical" : `${bad} DIFFER`}; ms per pass M ${med(tot.M).toFixed(3)} C ${med(tot.C).toFixed(3)} C/M ${(med(tot.C) / med(tot.M)).toFixed(3)} (rounds M ${tot.M.map((x) => x.toFixed(2)).join(" ")} | C ${tot.C.map((x) => x.toFixed(2)).join(" ")})`);
}

// K1604 s11: the port's CPU bake (src/render/gpu_field/gf_inherit.ts) against stage 10's mirror bake (bake_<maze>.json),
// on the same captured inputs (out/ng/<maze>: scene_gf.json, gw_gf.json, sites_gf.json).
//   npx tsx bake11.mts <ngDir> <mirrorBake.json> [--dump out.json]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const L = await imp("src/render/gpu_field/gf_look.ts");
const I = await imp("src/render/gpu_field/gf_inherit.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [dir, mb] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(join(dir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const G = dec(JSON.parse(readFileSync(join(dir, "gw_gf.json"), "utf8")));
const A = JSON.parse(readFileSync(join(dir, "sites_gf.json"), "utf8")).toDevA;
const T = withHome(buildTables(scene, { aa: 0.5 / Math.abs(A[0]), kRetry: true }), true);
const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
const tab = new L.GfGapTable();
const V0: Float32Array = tab.values({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
  joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
const V1 = V0.slice();
const R = I.gfInheritGw(T, G, V1, tab.nPos, { fillHalf: fh, margin: gapM, fade: fadeL });
const B = R.bake;
const M = JSON.parse(readFileSync(mb, "utf8"));
const row = (k: string, a: number, b: number) => console.log(k.padEnd(14), String(a).padStart(6), String(b).padStart(6), a === b ? "" : "  DIFF");
console.log("".padEnd(14), "port".padStart(6), "mirror".padStart(6));
row("entries", B.entries, M.entries); row("vertices", B.vertices, M.vertices); row("crossings", B.crossings, M.crossingsInheriting);
row("arms", B.arms, M.arms); row("gt1", B.gt1, M.vertsMoreThanOneOver); row("gt2", B.gt2, M.vertsMoreThanTwoOvers); row("chains", B.byChain.size, M.chains);
console.log("dropped (wm > -2aa / all):", B.dropped, "/", B.droppedAll, "at", JSON.stringify(B.dropAt), "| bake ms", B.ms.toFixed(2), "| gi", R.gi, "texels", R.texels, "of", V0.length / 4);
// the region the bake leaves alone: every gap texel except the flagged w
let diff = 0, flags = 0;
const VR: Float32Array = R.V; for (let i = 0; i < V0.length; i++) { if (VR[i] === V0[i]) continue; if (i % 4 === 3 && VR[i] === V0[i] + 1024) flags++; else diff++; }
console.log("gap texels changed:", diff, "| flags set:", flags, "| in place:", VR === V1, "| out len", VR.length / 4);
if (process.argv.includes("--dump")) {
  const out = process.argv[process.argv.indexOf("--dump") + 1];
  const ent: any[] = []; for (const [E, Mk] of B.byChain) for (const [k, L0] of Mk) for (const e of L0) ent.push([E, k, e.o, e.right ? 1 : 0, +e.wm.toFixed(4), e.nk, e.scan, +e.sx.toFixed(4)]);
  // the flagged arcs in world space: per end chain, the vertices kLo-1 .. kHi+1 (a flag on vertex k reaches the
  // shader's segments k-1 and k), each run of consecutive keys as one polyline
  const arcs: number[][][] = []; const arcE: number[][] = [];
  for (const [E, Mk] of B.byChain) {
    const ks = [...Mk.keys()].sort((a: number, b: number) => a - b); const v0 = T.cV0[E], nv = T.cNV[E];
    let run: number[] = [];
    const flush = () => { if (!run.length) return; const pl: number[][] = []; for (let k = Math.max(0, run[0] - 1); k <= Math.min(nv - 1, run[run.length - 1] + 1); k++) pl.push([+T.vx[v0 + k].toFixed(4), +T.vy[v0 + k].toFixed(4)]); arcs.push(pl); arcE.push([E, Math.max(0, run[0] - 1)]); run = []; };
    for (const k of ks) { if (run.length && k !== run[run.length - 1] + 1) flush(); run.push(k); }
    flush();
  }
  writeFileSync(out, JSON.stringify({ entries: B.entries, vertices: B.vertices, crossings: B.crossings, arms: B.arms, ent, arcs, arcE, toDevA: A }));
}

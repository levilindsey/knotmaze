// K1604 s12: the split inherited bake (gf_inherit.ts gfInheritRows on the tables, gfInheritFinish on main) against
// stage 11's whole bake, on stage 11's captured inputs (<s11 wt>/.claude/probes/K1604/s11/out/ng/<maze>). For each maze:
// the gap table + inherited windows from s11's gfInheritGw and from this checkout's (rows baked here, and rows taken
// from the tables as the worker hands them), compared float for float over the table's texels, plus gi, texels and the
// counts; then each part's time, p50 of REPS.
//   node scripts/run_node.mjs .claude/probes/K1604/s12/bake12.mts <s11 worktree> <maze,...>   env REPS (40)
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const NEW = resolve(HERE, "../../../..");
const [s11, mazes] = process.argv.slice(2);
const REPS = +(process.env.REPS ?? 40);
const imp = (root: string, p: string) => import(pathToFileURL(join(root, p)).href);
const { buildTables, withHome } = await imp(NEW, "src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp(NEW, "src/render/gpu_field/gf_build.ts");
const L = await imp(NEW, "src/render/gpu_field/gf_look.ts");
const I = await imp(NEW, "src/render/gpu_field/gf_inherit.ts");
const O = await imp(s11, "src/render/gpu_field/gf_inherit.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const p50 = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const counts = (B: any) => [B.entries, B.vertices, B.crossings, B.arms, B.gt1, B.gt2, B.droppedAll, B.dropped, B.byChain.size].join(",");
let bad = 0;
console.log("maze  texels  gi      diff(here) diff(tables) counts-same  old ms  rows ms  finish ms  new-main ms");
for (const mz of mazes.split(",")) {
  const dir = join(s11, ".claude/probes/K1604/s11/out/ng", mz);
  const scene = dec(JSON.parse(readFileSync(join(dir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const G = dec(JSON.parse(readFileSync(join(dir, "gw_gf.json"), "utf8")));
  const A = JSON.parse(readFileSync(join(dir, "sites_gf.json"), "utf8")).toDevA;
  const T = withHome(buildTables(scene, { aa: 0.5 / Math.abs(A[0]), kRetry: true }), true);
  const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
  const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
  const tab = new L.GfGapTable();
  const V0: Float32Array = tab.values({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
    joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
  const o = { fillHalf: fh, margin: gapM, fade: fadeL };
  const Ro = O.gfInheritGw(T, G, V0.slice(), tab.nPos, o);
  const Th = { ...T }; delete Th.inhR; delete Th.inhG;
  const Rh = I.gfInheritGw(Th, G, V0.slice(), tab.nPos, o);
  const Tt = { ...T, inhR: I.gfInheritRows(T, gapM, fadeL), inhG: Float64Array.of(gapM, fadeL) };
  const Rt = I.gfInheritGw(Tt, G, V0.slice(), tab.nPos, o);
  const diff = (R: any) => { let d = 0; if (R.texels !== Ro.texels || R.gi !== Ro.gi) return -1; const n = 4 * Ro.texels; for (let i = 0; i < n; i++) if (!Object.is(R.V[i], Ro.V[i])) d++; return d; };
  const dh = diff(Rh), dt = diff(Rt);
  const cs = counts(Rh.bake) === counts(Ro.bake) && counts(Rt.bake) === counts(Ro.bake);
  if (dh !== 0 || dt !== 0 || !cs || Rh.bake.rowsHere !== true || Rt.bake.rowsHere !== false) bad++;
  // times: s11's whole bake; the rows alone (the worker's share); the finish with the rows from the tables (main's share)
  const tO: number[] = [], tR: number[] = [], tF: number[] = [], tH: number[] = [];
  for (let r = 0; r < REPS; r++) {
    let t = performance.now(); O.gfInheritBake(T, { V: V0.subarray(0, 4 * Math.max(1, Math.ceil(tab.nPos / 1024)) * 1024), ...O.gfGapHeads(G), arcPer: (c: number) => G.kcv[c]?.arcPer, ...o }); tO.push(performance.now() - t);
    t = performance.now(); I.gfInheritRows(T, gapM, fadeL); tR.push(performance.now() - t);
    tF.push(I.gfInheritGw(Tt, G, V0.slice(), tab.nPos, o).bake.ms);
    tH.push(I.gfInheritGw(Th, G, V0.slice(), tab.nPos, o).bake.ms);
  }
  console.log(mz.padEnd(5), String(Ro.texels).padStart(7), String(Ro.gi).padStart(6), String(dh).padStart(11), String(dt).padStart(12), String(cs).padStart(12),
    p50(tO).toFixed(2).padStart(7), p50(tR).toFixed(2).padStart(8), p50(tF).toFixed(2).padStart(10), p50(tH).toFixed(2).padStart(12));
}
console.log(bad ? `FAIL ${bad} maze(s)` : "PASS: same texels, gi, values and counts on every maze, both row paths");
process.exit(bad ? 1 : 0);

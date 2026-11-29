// K1633 28B: Node profile of one gf build's inherited-bake shares on cap16-captured scenes
// (scene_gf.json + gw_gf.json from .claude/probes/K1604/s16/out/<tag>/<maze>).
// Times, p50 of REPS after warmup: buildTables parts, GfGapTable.values, gfInheritRows (worker),
// gfInheritFinish + gfInheritPack (main, rows from tables), gfInheritGw whole, and pack's V.set share.
// Also verifies rows-from-tables == rows-on-main float for float.
//   node scripts/run_node.mjs .claude/probes/K1633/prof28b.mts <tag> <maze,...>   env REPS (60)
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const [tag, mazes] = process.argv.slice(2);
const REPS = +(process.env.REPS ?? 60);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const L = await imp("src/render/gpu_field/gf_look.ts");
const I = await imp("src/render/gpu_field/gf_inherit.ts");
const dec = (v) => {
  if (v && typeof v === "object" && v.__t) { const C = globalThis[v.__t]; return C.from(v.v.map((x) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const p50 = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const med = (a) => p50(a).toFixed(2);
for (const mz of mazes.split(",")) {
  const dir = join(ROOT, ".claude/probes/K1604/s16/out", tag, mz);
  const scene = dec(JSON.parse(readFileSync(join(dir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const G = dec(JSON.parse(readFileSync(join(dir, "gw_gf.json"), "utf8")));
  const A = JSON.parse(readFileSync(join(dir, "sites_gf.json"), "utf8")).toDevA;
  const T = withHome(buildTables(scene, { aa: 0.5 / Math.abs(A[0]), kRetry: true }), true);
  const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
  const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
  const o = { fillHalf: fh, margin: gapM, fade: fadeL };
  const src = () => ({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
    joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
  const tab = new L.GfGapTable();
  const V0 = tab.values(src());
  const S = () => ({ V: V0.subarray(0, 4 * Math.max(1, Math.ceil(tab.nPos / 1024)) * 1024), ...I.gfGapHeads(G), arcPer: (c) => G.kcv[c]?.arcPer, ...o });
  const rows = I.gfInheritRows(T, gapM, fadeL);
  const bakeT = I.gfInheritFinish(T, S(), rows);
  const packT = I.gfInheritPack(T, S(), bakeT);
  console.log(mz, "nC", T.nC, "nV", T.vx.length, "texels", packT.texels, "gi", packT.gi, "V0len", V0.length,
    "bake entries/verts/arms", bakeT.entries, bakeT.vertices, bakeT.arms, "rowsFloats", rows.length, "T.ms", JSON.stringify(T.ms));
  // float identity of the two row paths through the whole Gw
  const Th = { ...T }; delete Th.inhR; delete Th.inhG;
  const Tt = { ...T, inhR: rows, inhG: Float64Array.of(gapM, fadeL) };
  const Rh = I.gfInheritGw(Th, G, V0.slice(), tab.nPos, o), Rt = I.gfInheritGw(Tt, G, V0.slice(), tab.nPos, o);
  let d = 0; for (let i = 0; i < 4 * Rh.texels; i++) if (!Object.is(Rh.V[i], Rt.V[i])) d++;
  console.log("  gw rows-here vs rows-tables float diffs:", d, "gi", Rh.gi, Rt.gi);
  const tTab = [], tRows = [], tFin = [], tPack = [], tGw = [], tSet = [];
  for (let r = 0; r < REPS + 5; r++) {
    let t = performance.now(); const Vx = tab.values(src(), V0); tTab.push(performance.now() - t); void Vx;
    t = performance.now(); const Rx = I.gfInheritRows(T, gapM, fadeL); tRows.push(performance.now() - t);
    const Sx = S();
    t = performance.now(); const Bx = I.gfInheritFinish(T, Sx, Rx); tFin.push(performance.now() - t);
    t = performance.now(); const Px = I.gfInheritPack(T, Sx, Bx); tPack.push(performance.now() - t); void Px;
    t = performance.now(); I.gfInheritGw(Tt, G, V0.slice(), tab.nPos, o); tGw.push(performance.now() - t);
    const dst = new Float32Array(V0.length);
    t = performance.now(); dst.set(Sx.V); tSet.push(performance.now() - t);
  }
  const cut = (a) => a.slice(5);
  console.log("  p50 ms: gapTable", med(cut(tTab)), "rows", med(cut(tRows)), "finish", med(cut(tFin)), "pack", med(cut(tPack)),
    "gw(rows from tables)", med(cut(tGw)), "packCopyOnly", med(cut(tSet)));
}

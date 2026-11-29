// K1633 28B: one bake part at a time on A_4's frozen tables, for --cpu-prof attribution.
//   MODE=rows|finish|pack|gap node --cpu-prof scripts/run_node.mjs .claude/probes/K1633/prof2_28b.mts mst28 A_4
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const [tag, mz] = process.argv.slice(2);
const MODE = process.env.MODE ?? "rows";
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
const dir = join(ROOT, ".claude/probes/K1604/s16/out", tag, mz);
const scene = dec(JSON.parse(readFileSync(join(dir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const G = dec(JSON.parse(readFileSync(join(dir, "gw_gf.json"), "utf8")));
const A = JSON.parse(readFileSync(join(dir, "sites_gf.json"), "utf8")).toDevA;
const T = withHome(buildTables(scene, { aa: 0.5 / Math.abs(A[0]), kRetry: true }), true);
const jl = new Map(), jp = new Map(), jw = new Map(); const ja = L.gfJointArcs(T, jl, jp, jw);
const fh = G.style.threadWidth / 2, gapM = L.lookGap(G), fadeL = L.lookFade(G);
const src = () => ({ kd: G.kd, kcv: G.kcv, chainSamples: G.chainSamples, crossings: G.crossings, fillHalf: fh, margin: gapM, fade: fadeL,
  joints: G.junctionArcCtrls, jointClear: L.gfJointClear(fh, G.FILLET_REACH_PER_HALF, G.cuspRadius, gapM), jointArcs: ja, jointLats: jl, jointPartners: jp, jointWedges: jw });
const tab = new L.GfGapTable();
const V0 = tab.values(src());
const S = () => ({ V: V0.subarray(0, 4 * Math.max(1, Math.ceil(tab.nPos / 1024)) * 1024), ...I.gfGapHeads(G), arcPer: (c) => G.kcv[c]?.arcPer, fillHalf: fh, margin: gapM, fade: fadeL });
const R = +(process.env.REPS ?? 120);
const t0 = performance.now();
let acc = 0;
if (MODE === "rows") { for (let r = 0; r < R; r++) acc += I.gfInheritRows(T, gapM, fadeL).length; }
else if (MODE === "finish") { const rows = I.gfInheritRows(T, gapM, fadeL); for (let r = 0; r < R; r++) acc += I.gfInheritFinish(T, S(), rows).entries; }
else if (MODE === "pack") { const rows = I.gfInheritRows(T, gapM, fadeL); const B = I.gfInheritFinish(T, S(), rows); for (let r = 0; r < R; r++) acc += I.gfInheritPack(T, S(), B).texels; }
else if (MODE === "gap") { for (let r = 0; r < R; r++) acc += tab.values(src(), V0).length; }
const u = new Uint32Array(V0.buffer, V0.byteOffset, V0.length); let h1 = 0x811c9dc5;
for (let i = 0; i < u.length; i++) { h1 ^= u[i]; h1 = Math.imul(h1, 0x01000193); }
console.log(MODE, "avg ms", ((performance.now() - t0) / R).toFixed(2), "acc", acc, "V0hash", (h1 >>> 0).toString(16));

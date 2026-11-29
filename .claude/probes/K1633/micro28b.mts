// K1633 28B: where a full-hit gfInheritRows call spends its time (A_4 frozen tables).
//   node scripts/run_node.mjs .claude/probes/K1633/micro28b.mts mst28 A_4
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const imp = (p) => import(pathToFileURL(join(ROOT, p)).href);
const [tag, mz] = process.argv.slice(2);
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
const gapM = L.lookGap(G), fadeL = L.lookFade(G);
const med = (f, reps = 25) => { const ts = []; for (let r = 0; r < reps; r++) { const t = performance.now(); f(); ts.push(performance.now() - t); } ts.sort((a, b) => a - b); return ts[ts.length >> 1].toFixed(2); };
const rc = I.gfInheritRowCache();
I.gfInheritRows(T, gapM, fadeL, rc);
if (process.env.MODE === "hit") { let t = 0; const R = 300; const t0 = performance.now(); for (let r = 0; r < R; r++) t += I.gfInheritRows(T, gapM, fadeL, rc).length; console.log("hit-only avg:", ((performance.now() - t0) / R).toFixed(2), "ms, checksum", t, "hits", rc.hits, "misses", rc.misses, "arms", rc.arms.length); process.exit(0); }
console.log("rows full hit:", med(() => I.gfInheritRows(T, gapM, fadeL, rc)), "ms; hits", rc.hits, "misses", rc.misses);
console.log("rows uncached:", med(() => I.gfInheritRows(T, gapM, fadeL)), "ms");
// the dirty compares alone: one Uint32 pass over vx+vy+vs sized like the tables
const cx = T.vx.slice(), cy = T.vy.slice(), cs = T.vs.slice();
const pass = (a, b) => { const u = new Uint32Array(a.buffer, a.byteOffset, a.length * 2), v = new Uint32Array(b.buffer, b.byteOffset, b.length * 2); let d = 0; for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) d++; return d; };
console.log("3 whole-array compares:", med(() => { pass(cx, T.vx); pass(cy, T.vy); pass(cs, T.vs); }), "ms");
// slice copies of every chain (the old cache update)
console.log("copy all chain slices:", med(() => { for (let c = 0; c < T.nC; c++) { const v0 = T.cV0[c], p0 = T.cPin0[c]; T.vx.subarray(v0, v0 + T.cNV[c]).slice(); T.vy.subarray(v0, v0 + T.cNV[c]).slice(); T.vs.subarray(v0, v0 + T.cNV[c]).slice(); T.pinS.subarray(p0, p0 + T.cPinN[c]).slice(); T.pinZ.subarray(p0, p0 + T.cPinN[c]).slice(); T.pinWL.subarray(p0, p0 + T.cPinN[c]).slice(); T.pinWR.subarray(p0, p0 + T.cPinN[c]).slice(); } }), "ms");
// pushing every stored arm output into a fresh result array
console.log("push stored outs:", med(() => { const R = []; for (const a of rc.arms) if (a) for (const v of a.out) R.push(v); return R.length; }), "ms");

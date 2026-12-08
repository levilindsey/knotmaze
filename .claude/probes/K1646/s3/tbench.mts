// K1646 s2: table build time (buildTables + withHome, kRetry on, as mirimg.mts builds them) on one capture's scene,
// interleaving two source trees (A, B) round by round. Run under scripts/perf_lock.ps1.
//   npx tsx tbench.mts <srcA abs> <srcB abs> <capDir> [rounds=8] [reps=5]   prints per-tree median and mean ms per build
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [srcA, srcB, cap, rs, ps] = process.argv.slice(2); const R = +(rs ?? 8), P = +(ps ?? 5);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
const raw = JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"));
const load = async (src: string) => ({
  t: await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href),
  b: await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href),
});
const mods = [await load(srcA), await load(srcB)];
const times: number[][] = [[], []];
const once = (m: any): number => {
  const scene = dec(raw); scene.look.ctrlArc ??= m.b.CTRL_ARC;
  const t0 = performance.now(); m.t.withHome(m.t.buildTables(scene, { aa: 0.5 / sc, kRetry: true }), true); return performance.now() - t0;
};
for (let i = 0; i < 2; i++) { once(mods[0]); once(mods[1]); } // warm
for (let r = 0; r < R; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) for (let p = 0; p < P; p++) times[i].push(once(mods[i]));
const med = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
console.log(`A ${srcA}: median ${med(times[0]).toFixed(2)} ms, mean ${mean(times[0]).toFixed(2)} ms (n ${times[0].length})`);
console.log(`B ${srcB}: median ${med(times[1]).toFixed(2)} ms, mean ${mean(times[1]).toFixed(2)} ms (n ${times[1].length})`);

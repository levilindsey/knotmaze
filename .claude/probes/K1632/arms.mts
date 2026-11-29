// K1632 s1: print the arm table entries of one junction (by scene index) and the pins on their chains near the root.
//   GF_SRC=<tree> npx tsx arms.mts <capDir> <junctionIndex>
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildGfPrefix, solveGfCorners } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [capDir, js] = process.argv.slice(2); const J = +js;
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T: any = buildGfPrefix(scene, { aa, kRetry: true, home: true });
console.log("junction", JSON.stringify(scene.junctions[J]));
const arms = T.arms.filter((a: any) => a.j === J);
console.log("arm keys", Object.keys(T.arms[0]).join(","));
for (const a of arms) {
  const o: any = {}; for (const [k, v] of Object.entries(a)) if (typeof v === "number" || typeof v === "boolean") o[k] = typeof v === "number" ? +v.toFixed(4) : v;
  console.log(JSON.stringify(o));
}
console.log("h", T.h, "cr", T.cr);
for (const k of solveGfCorners(T, J, J + 1)) console.log("corner", JSON.stringify(k));

// What-if: each arm of J uncut (L = L0), then its extArm length (Lcut + 1.5 h), then both.
const save = arms.map((a: any) => a.L);
for (const [name, f] of [["L0", (a: any) => a.L0], ["ext", (a: any) => Math.min(a.L0, Math.max(a.L, a.Lcut + 1.5 * T.h))], ["2h", (a: any) => Math.min(a.L0, Math.max(a.L, 2 * T.h))]] as const) {
  arms.forEach((a: any) => { a.L = f(a); });
  const K = solveGfCorners(T, J, J + 1);
  console.log(`what-if ${name}: L ${arms.map((a: any) => a.L.toFixed(3)).join(",")} -> ${K.length} corners ${K.map((k: any) => `[${k.a}/${k.b} r ${(k.r / T.h).toFixed(3)}h th ${(k.theta * 180 / Math.PI).toFixed(1)} ext ${k.ext ?? 0}]`).join(" ")}`);
  arms.forEach((a: any, i: number) => { a.L = save[i]; });
}

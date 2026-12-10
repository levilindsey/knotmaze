// K1762 s1: the corner records of one group (kG = group, or kJ = group), with arms, radius and tangent points in device px.
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs corners.mts <capDir>/<name> <group>
// UP=k scales the device px grid. HOME_ON / GF_KRETRY as the page (gfh=1).
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [base, gA] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const UP = +(process.env.UP ?? 1); const A = cap.toDevA.map((v: number) => v * UP); const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const g = +gA; const h = T.h;
const dv = (x: number, y: number) => `(${(A[0] * x + A[4]).toFixed(0)},${(A[3] * y + A[5]).toFixed(0)})`;
const keys = Object.keys(T).filter((k) => k.startsWith("k") && ArrayBuffer.isView(T[k]));
console.log(`corner fields: ${keys.join(" ")}`);
const n = T.kR.length;
for (let k = 0; k < n; k++) {
  if (T.kG[k] !== g && T.kJ?.[k] !== g) continue;
  console.log(`k ${k} G ${T.kG[k]} J ${T.kJ?.[k]} cA ${T.kCa[k]} cB ${T.kCb[k]} R ${(T.kR[k] / h).toFixed(3)}h C ${dv(T.kCx[k], T.kCy[k])} thru ${T.kThru?.[k]} tight ${T.kTight?.[k]} ext ${T.kExt?.[k]}`);
}

// K1646 s1: the mirror's ink over a box of capture px, as raw float32 (row-major) for mirpng.py.
//   npx tsx mirimg.mts <src abs> <capDir> x0 y0 w h <out.bin>     env DROPK=k1,k2 disables corners
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap, x0s, y0s, ws, hs, out] = process.argv.slice(2); const X0 = +x0s, Y0 = +y0s, W = +ws, H = +hs;
const t = await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href);
const b = await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href);
const e = await import(pathToFileURL(join(src, "src/render/gpu_field/eval.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= b.CTRL_ARC;
const T: any = t.withHome(t.buildTables(scene, { aa: 0.5 / sc, kRetry: true }), true);
// K1646 s2: corners' fields in device px.  npx tsx kinfo.mts <src> <capDir>   env K=196,192 (corner ids) or J=161 (all corners of a junction)
const dv = (wx: number, wy: number) => `(${(wx * A[0] + A[4]).toFixed(1)},${(wy * A[3] + A[5]).toFixed(1)})`;
const nk = T.kR.length; const want = new Set((process.env.K ?? "").split(",").filter(Boolean).map(Number));
const Js = new Set((process.env.J ?? "").split(",").filter(Boolean).map(Number));
for (let k = 0; k < nk; k++) {
  if (!want.has(k) && !Js.has(T.kJ[k])) continue;
  console.log(`k${k} j${T.kJ[k]} ca c${T.kCa[k]} cb c${T.kCb[k]} G ${T.kG[k]} ext ${T.kExt?.[k]} far ${T.kFar?.[k]} thru ${T.kThru[k]} R/h ${(T.kR[k] / T.h).toFixed(3)} Rmax/h ${(T.kRmax[k] / T.h).toFixed(3)} RV/h ${(T.kRV[k] / T.h).toFixed(3)} C ${dv(T.kCx[k], T.kCy[k])} Ta ${dv(T.kTax[k], T.kTay[k])} Tb ${dv(T.kTbx[k], T.kTby[k])} R px ${(T.kR[k] * Math.abs(A[0])).toFixed(2)}`);
}
console.log(`h px ${(T.h * Math.abs(A[0])).toFixed(2)} W px ${(T.W * Math.abs(A[0])).toFixed(2)} aa px ${(T.aa * Math.abs(A[0])).toFixed(2)}`);

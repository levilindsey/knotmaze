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
// K1646 s1: junction J's arms and solveGfCorners' corners (dev px), env J=73
const J = +(process.env.J ?? 73);
const P: any = t.buildGfPrefix(scene, { aa: 0.5 / sc, kRetry: true });
const hh = P.h; const f = (v: number) => (v / hh).toFixed(3);
for (const a of P.arms) if (a.j === J) console.log(`arm c${a.c} ei ${a.ei} dir ${a.dir} sR ${a.sR.toFixed(3)} L/h ${f(a.L)} L0/h ${f(a.L0)} Lcut/h ${f(a.Lcut)} home/h ${f(a.home)}`);
console.log(`arm keys ${Object.keys(P.arms[0]).join(",")}`);
const ks = t.solveGfCorners(P, J, J + 1);
for (const k of ks) console.log(`corner r/h ${f(k.r)} ext ${k.ext} far ${k.far} th ${(k.theta * 180 / Math.PI).toFixed(1)} keys ${Object.keys(k).join(",")}`);
for (const k of ks) console.log(JSON.stringify(Object.fromEntries(Object.entries(k).filter(([, v]) => typeof v === "number").map(([n, v]) => [n, +(v as number).toFixed(3)]))));

// K1585 s1: dump the tables' corner fillets (ball centre, radius, feet) per junction, for census.py's body mask.
//   GF_SRC=<tree> npx tsx corners.mts <capDir>   -> <capDir>/corners_gf.json
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const SRC = process.env.GF_SRC!;
const { buildTables, withHome } = await import(pathToFileURL(join(SRC, "src/render/gpu_field/tables.ts")).href);
const { CTRL_ARC } = await import(pathToFileURL(join(SRC, "src/render/gpu_field/gf_build.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const capDir = process.argv[2];
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const SJ = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")); const A = SJ.toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa, kRetry: true }), true);
const keys = Object.keys(T);
if (!T.nK) { console.log("no corners; keys:", keys.join(" ")); process.exit(1); }
const out: any[] = [];
for (let i = 0; i < T.nK; i++) out.push({ j: scene.junctions[T.kJ[i]]?.id ?? T.kJ[i], a: T.kA[i], b: T.kB[i], thru: T.kThru[i], cx: T.kCx[i], cy: T.kCy[i], r: T.kR[i],
  ea: [T.kEax[i], T.kEay[i]], eb: [T.kEbx[i], T.kEby[i]], ta: [T.kTax[i], T.kTay[i]], tb: [T.kTbx[i], T.kTby[i]], theta: T.kTheta[i], ext: T.kExt?.[i] ?? 0, tight: T.kTight?.[i] ?? 0 });
writeFileSync(join(capDir, "corners_gf.json"), JSON.stringify(out));
console.log(`${capDir}: ${out.length} corners, h ${T.h}`);

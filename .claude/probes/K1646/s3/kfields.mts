// K1646 s2 follow-up: a round end's corner fields from the mirror's tables (kTheta, kR, kJ, ...).
//   npx tsx kfields.mts <src abs> <capRoot (out/m)> <out/tight_rim2.json>
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
const [src, capRoot, listP] = process.argv.slice(2);
const t = await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href);
const b = await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href);
const dec = (v: any): any => { if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)])); if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; } return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v; };
const L = JSON.parse(readFileSync(listP, "utf8")); const byM: any = {}; for (const r of L) (byM[r.m] ??= []).push(r);
for (const m of Object.keys(byM)) {
  const cap = join(capRoot, m); const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
  const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= b.CTRL_ARC;
  const T: any = t.withHome(t.buildTables(scene, { aa: 0.5 / sc, kRetry: true }), true);
  for (const r of byM[m]) { const k = r.k; const f = (a: any) => (a ? (typeof a[k] === "number" ? +(+a[k]).toFixed(3) : a[k]) : "-");
    console.log(m, "#" + r.i, r.share >= 0.5 ? "END " : "near", "K", k, "J", f(T.kJ), "A", f(T.kA), "B", f(T.kB), "Ca", f(T.kCa), "Cb", f(T.kCb), "thru", f(T.kThru), "theta", f(T.kTheta), "ext", f(T.kExt), "far", f(T.kFar), "r", f(T.kR), "rmax", f(T.kRmax), r.cls.startsWith("named") ? r.cls : ""); } }

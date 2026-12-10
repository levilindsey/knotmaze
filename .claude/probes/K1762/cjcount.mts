// K1762 s1: the cut joint's work per pixel, fix ("") against stage 41 ("0"): over a device-px box of a captured scene,
// counts cutJoin calls and the pieceF / pieceD / outlineBur calls made inside them (the mirror runs the shader's
// loops line for line, so the counts stand in for the shader's work there). STEP samples every STEP-th px.
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs cjcount.mts <capDir>/<name> x0 y0 x1 y1 [STEP=2]
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const { GfEval } = await imp("src/render/gpu_field/eval.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [base, ...rest] = process.argv.slice(2);
const [x0, y0, x1, y1] = rest.slice(0, 4).map(Number); const STEP = +(rest[4] ?? 2);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const A = cap.toDevA; const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength);
const P = GfEval.prototype as any; let inCJ = 0; const n = { cj: 0, pieceF: 0, pieceD: 0, outlineBur: 0 };
for (const f of ["pieceF", "pieceD", "outlineBur"] as const) { const o = P[f]; P[f] = function (...a: any[]) { if (inCJ) (n as any)[f]++; return o.apply(this, a); }; }
const oc = P.cutJoin; P.cutJoin = function (...a: any[]) { n.cj++; inCJ++; try { return oc.apply(this, a); } finally { inCJ--; } };
for (const mode of ["0", ""]) {
  GfEval.K1762 = mode; for (const k of Object.keys(n)) (n as any)[k] = 0; let px = 0; const t0 = Date.now();
  for (let y = y0; y < y1; y += STEP) for (let x = x0; x < x1; x += STEP) { ev.eval((x + 0.5 - A[4]) / A[0], (y + 0.5 - A[5]) / A[3]); px++; }
  console.log(JSON.stringify({ mode: mode || "fix", px, ...n, perPx: { pieceF: +(n.pieceF / px).toFixed(4), pieceD: +(n.pieceD / px).toFixed(4) }, ms: Date.now() - t0 }));
}

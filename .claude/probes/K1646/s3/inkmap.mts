import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap, xs, ys, hs] = process.argv.slice(2);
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
for (const ks of (process.env.DROPK ?? "").split(",").filter(Boolean)) { const k = +ks; T.kR[k] = 1e9; T.kRmax[k] = 0; T.kTax[k] = T.kTay[k] = T.kTbx[k] = T.kTby[k] = 1e9; T.kCx[k] = T.kCy[k] = 1e9; }
const E = new e.GfEval(T);
// K1646 s2: mirror ink as digits (0 = full ink, 9 = none) over a box, beside a term letter map.  npx tsx inkmap.mts <src> <capDir> x0 y0 w h
const X0 = +xs, Y0 = +ys, WW = +hs, HH = +(process.argv[7] ?? hs);
const leg = new Map<string, string>(); const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
for (let py = Y0; py < Y0 + HH; py++) {
  let a = "", l = "";
  for (let px = X0; px < X0 + WW; px++) {
    const wx = (px + 0.5 - A[4]) / A[0], wy = (py + 0.5 - A[5]) / A[3]; const p = E.eval(wx, wy);
    a += String(Math.min(9, Math.max(0, Math.floor((1 - p.ink) * 10))));
    if (!(p.ink > 0.05)) { l += "."; continue; }
    const kname = p.winKind === 2 || p.winKind === 4 || p.winKind === 7 ? `k${p.winA}` : `c${p.winA}`; const key = `kind${p.winKind} ${kname} b${p.winB}`;
    if (!leg.has(key)) leg.set(key, letters[leg.size] ?? "?"); l += leg.get(key);
  }
  console.log(`${String(py).padStart(5)} ${a}  ${l}`);
}
console.log(`x from ${X0}`); for (const [k, v] of leg) console.log(`${v}: ${k}`);

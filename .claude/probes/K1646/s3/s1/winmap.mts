// K1687 s2: an ASCII map of the mirror's ink around a device point of a capture: per px, '.' (ink < .5) or a letter
// naming the winning outline term (winKind, winA, winB), with a legend.   npx tsx winmap.mts <src> <capDir> x y [half=14]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap, xs, ys, hs] = process.argv.slice(2); const X = +xs, Y = +ys, H = +(hs ?? 14);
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
const leg = new Map<string, string>(); const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
for (let py = Y - H; py <= Y + H; py++) {
  let line = "";
  for (let px = X - H; px <= X + H; px++) {
    const wx = (px + 0.5 - A[4]) / A[0], wy = (py + 0.5 - A[5]) / A[3];
    const p = E.eval(wx, wy);
    if (!(p.ink > 0.5)) { line += p.cov > 0.5 ? "," : "."; continue; }
    const kname = p.winKind === 2 || p.winKind === 4 ? `k${p.winA}(j${T.kJ[p.winA]}${T.kExt ? " ext" + T.kExt[p.winA] : ""}${T.kFar ? " far" + T.kFar[p.winA] : ""})` : `c${p.winA}`;
    const key = `kind${p.winKind} ${kname} b${p.winB}`;
    if (!leg.has(key)) leg.set(key, letters[leg.size] ?? "?");
    line += leg.get(key);
  }
  console.log(`${String(py).padStart(5)} ${line}`);
}
console.log(`x from ${X - H}; '.' paper, ',' covered no ink`);
for (const [k, v] of leg) console.log(`${v}: ${k}`);

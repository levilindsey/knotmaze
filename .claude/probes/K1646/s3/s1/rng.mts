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
for (const ks of (process.env.DROPK ?? "").split(",").filter(Boolean)) { const k = +ks; T.kR[k] = 1e9; T.kRmax[k] = 0; T.kTax[k] = T.kTay[k] = T.kTbx[k] = T.kTby[k] = 1e9; T.kCx[k] = T.kCy[k] = 1e9; }
const E = new e.GfEval(T);
// K1646 s1: piece segment ranges (phi - plo) over band pixels, every 4th px: the cap's loop cost
const hist = new Map<number, number>(); let n = 0; let capd = 0;
for (let py = 0; py < H; py += 4) for (let px = 0; px < W; px += 4) {
  const wx = (X0 + px + 0.5 - A[4]) / A[0], wy = (Y0 + py + 0.5 - A[5]) / A[3];
  const p = E.eval(wx, wy); if (!(p.ink > 0)) continue; n++;
  const Ea: any = E; let mx = 0; for (let j = 0; j < Ea.np; j++) mx = Math.max(mx, Ea.phi[j] - Ea.plo[j]);
  const b = Math.min(40, mx); hist.set(b, (hist.get(b) ?? 0) + 1);
}
console.log(`ink px ${n}`); console.log([...hist.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${v}`).join(" "));

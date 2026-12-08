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
// K1646 s1: the end-tangent gate (segments plo and phi turned back past 120 deg) over band pixels: pass rate, spike
const segT = (c: number, kk: number): [number, number] => {
  const v0 = T.cV0[c]; const nseg = T.cNV[c] - 1; let k = kk; if (T.cClosed[c] === 1) k = ((k % nseg) + nseg) % nseg; else k = Math.min(nseg - 1, Math.max(0, k));
  return [T.vx[v0 + k + 1] - T.vx[v0 + k], T.vy[v0 + k + 1] - T.vy[v0 + k]];
};
const gate = (Ea: any, j: number): boolean => {
  const c = Ea.pc[j]; const a = segT(c, Ea.plo[j]); const b = segT(c, Ea.phi[j]);
  return a[0] * b[0] + a[1] * b[1] < -0.5 * Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]);
};
let n = 0; let pass = 0;
const step = +(process.env.STEP ?? "4");
for (let py = 0; py < H; py += step) for (let px = 0; px < W; px += step) {
  const wx = (X0 + px + 0.5 - A[4]) / A[0], wy = (Y0 + py + 0.5 - A[5]) / A[3];
  const p = E.eval(wx, wy); if (!(p.ink > 0)) continue; n++;
  const Ea: any = E; let g = false;
  for (let j = 0; j < Ea.np; j++) { if (!(Ea.phi[j] - Ea.plo[j] > 1) || !(Ea.pd[j] < T.h)) continue; let io = false; for (let m = 0; m < Ea.np; m++) if (m !== j && Ea.psurf[m] === Ea.psurf[j] && Ea.pd[m] < T.h) io = true; if (!io && gate(Ea, j)) g = true; }
  if (g) pass++;
  if (process.env.SHOW && g) console.log(`  (${X0 + px},${Y0 + py}) pass`);
}
console.log(`ink px ${n}, gate pass ${pass} (${(100 * pass / Math.max(1, n)).toFixed(1)}%)`);

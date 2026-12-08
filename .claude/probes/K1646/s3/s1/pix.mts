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
const E2: any = E; const h = T.h;
for (const pr of (process.env.PIX ?? "").split(";").filter(Boolean)) {
  const [dx, dy] = pr.split(",").map(Number); const wx = (dx + 0.5 - A[4]) / A[0], wy = (dy + 0.5 - A[5]) / A[3];
  const p = E.eval(wx, wy); let s = `(${dx},${dy}) ink ${p.ink.toFixed(2)} wk ${p.winKind} np ${E2.np} nk ${E2.nk}:`;
  for (let j = 0; j < E2.np; j++) {
    const X = E2.pd[j]; const qx = E2.pfx[j] + (h * (wx - E2.pfx[j])) / X; const qy = E2.pfy[j] + (h * (wy - E2.pfy[j])) / X;
    const f0 = Math.max(0, h - Math.sqrt(E2.pieceD(j, qx, qy)));
    let ms = ""; for (let m = 0; m < E2.np; m++) if (m !== j) ms += ` dm${m} ${(Math.sqrt(E2.pieceD(m, qx, qy)) / h).toFixed(3)}`;
    s += `\n   p${j} c${E2.pc[j]} s ${E2.ps[j].toFixed(2)} surf ${E2.psurf[j]} g ${E2.pg[j]} ramp ${E2.pramp[j]} d/h ${(X / h).toFixed(3)} f0/aa ${(f0 / T.aa).toFixed(2)} lo ${E2.plo[j]} hi ${E2.phi[j]}${ms}`;
  }
  console.log(s);
}

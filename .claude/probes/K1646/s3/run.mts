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
// K1646 s2: per retry corner (ext 1): the paper run beyond its arc, along the bisector from the arc's mid through the
// ball's centre, until any tube (spine distance < h).  npx tsx run.mts <src> <capDir>   (run/h, capped at 4)
const dv = (wx: number, wy: number) => `(${(wx * A[0] + A[4]).toFixed(0)},${(wy * A[3] + A[5]).toFixed(0)})`;
const h = T.h; const nc = T.cV0.length;
const inTube = (x: number, y: number): number => {
  for (let c = 0; c < nc; c++) { const v0 = T.cV0[c];
    for (let i = 0; i < T.cNV[c] - 1; i++) { const v = v0 + i; const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay; const l2 = dx * dx + dy * dy;
      const u = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0; if ((x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2 < h * h) return c; } }
  return -1;
};
const rows: [number, string][] = [];
for (let k = 0; k < T.kR.length; k++) {
  if (!(T.kExt?.[k] === 1) || !(T.kR[k] > 0)) continue;
  const cx = T.kCx[k], cy = T.kCy[k], r = T.kR[k];
  let ux = 0.5 * (T.kTax[k] + T.kTbx[k]) - cx, uy = 0.5 * (T.kTay[k] + T.kTby[k]) - cy; const ul = Math.hypot(ux, uy); ux /= ul; uy /= ul;
  const mx = cx + r * ux, my = cy + r * uy; let run = 0; let hit = -1;
  for (run = 0.01 * h; run < 4 * h; run += 0.01 * h) { hit = inTube(mx - ux * run, my - uy * run); if (hit >= 0) break; }
  rows.push([run / h, `k${k} j${T.kJ[k]} ${dv(cx, cy)} r/h ${(r / h).toFixed(3)} run/h ${(run / h).toFixed(2)} run/r ${(run / r).toFixed(2)} hit c${hit} (ca c${T.kCa[k]} cb c${T.kCb[k]})`]);
}
rows.sort((a, b) => a[0] - b[0]); for (const [, s] of rows) console.log(s);

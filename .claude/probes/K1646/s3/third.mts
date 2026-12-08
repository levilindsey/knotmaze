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
// K1646 s2: per retry corner (ext 1): the nearest tube of a chain other than its arms' (edge distance from the ball's
// centre, in r), and the paper beyond the arc.  npx tsx third.mts <src> <capDir>   env ALL=1 lists every corner
const dv = (wx: number, wy: number) => `(${(wx * A[0] + A[4]).toFixed(0)},${(wy * A[3] + A[5]).toFixed(0)})`;
const h = T.h; const nc = T.cV0.length;
const spineD = (c: number, x: number, y: number): number => {
  let best = Infinity; const v0 = T.cV0[c];
  for (let i = 0; i < T.cNV[c] - 1; i++) {
    const v = v0 + i; const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay; const l2 = dx * dx + dy * dy;
    const u = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0; const ex = x - ax - u * dx, ey = y - ay - u * dy; const d = Math.sqrt(ex * ex + ey * ey);
    if (d < best) best = d;
  }
  return best;
};
for (let k = 0; k < T.kR.length; k++) {
  if (!(T.kExt?.[k] === 1) && !process.env.ALL) continue; if (!(T.kR[k] > 0)) continue;
  const cx = T.kCx[k], cy = T.kCy[k], r = T.kR[k]; let bc = -1, bd = Infinity;
  for (let c = 0; c < nc; c++) { if (c === T.kCa[k] || c === T.kCb[k]) continue; const d = spineD(c, cx, cy) - h; if (d < bd) { bd = d; bc = c; } }
  // own arms' edges from the centre (r if tangent)
  const da = spineD(T.kCa[k], cx, cy) - h, db = spineD(T.kCb[k], cx, cy) - h;
  console.log(`k${k} j${T.kJ[k]} ext${T.kExt?.[k]} ${dv(cx, cy)} r/h ${(r / h).toFixed(3)} third c${bc} edge/r ${(bd / r).toFixed(2)} own a ${(da / r).toFixed(2)} b ${(db / r).toFixed(2)}`);
}

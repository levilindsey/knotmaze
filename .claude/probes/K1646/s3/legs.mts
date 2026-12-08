// K1646 s3: a fold's legs near a device point. Prints chain C's vertices within R px (device, s, index), h/W/aa/sigma,
// then a map of the piece distance d to chain C (min over segments within sigma of the nearest s):
// per px a char: '#' d < h-W (deep), digit = band depth (0 = inner edge h-W .. 9 = outline h), '.' d > h.
// Lower-case letter after the map row gives the nearest segment's s bucket.
//   npx tsx legs.mts <src> <capDir> x y C [R=16]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap, xs, ys, cs, rs] = process.argv.slice(2); const X = +xs, Y = +ys, C = +cs, R = +(rs ?? 16);
const t = await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href);
const b = await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const K = (globalThis as any)[v.__t]; return K.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= b.CTRL_ARC;
const T: any = t.withHome(t.buildTables(scene, { aa: 0.5 / sc, kRetry: true }), true);
const dvx = (wx: number) => wx * A[0] + A[4], dvy = (wy: number) => wy * A[3] + A[5];
const h = T.h, W = T.W;
console.log(`h px ${(h * sc).toFixed(2)} W px ${(W * sc).toFixed(2)} aa px ${(T.aa * sc).toFixed(2)} sigma ${T.sigma.toFixed(3)} (h ${h.toFixed(4)}) len ${T.cLen[C].toFixed(3)} closed ${T.cClosed[C]}`);
const v0 = T.cV0[C], nv = T.cNV[C];
for (let i = 0; i < nv; i++) {
  const v = v0 + i; const x = dvx(T.vx[v]), y = dvy(T.vy[v]);
  if (Math.hypot(x - X, y - Y) <= R) console.log(`v${i} (${x.toFixed(1)},${y.toFixed(1)}) s ${T.vs[v].toFixed(3)}`);
}
const H = 13;
for (let py = Y - H; py <= Y + H; py++) {
  let line = ""; let sl = "";
  for (let px = X - H; px <= X + H; px++) {
    const wx = (px + 0.5 - A[4]) / A[0], wy = (py + 0.5 - A[5]) / A[3];
    let bd = 1e9, bs = 0;
    for (let i = 0; i < nv - 1; i++) {
      const v = v0 + i; const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay;
      const l2 = dx * dx + dy * dy; const u = l2 > 0 ? Math.min(1, Math.max(0, ((wx - ax) * dx + (wy - ay) * dy) / l2)) : 0;
      const d = Math.hypot(wx - ax - dx * u, wy - ay - dy * u); if (d < bd) { bd = d; bs = T.vs[v] + u * (T.vs[v + 1] - T.vs[v]); }
    }
    line += bd < h - W ? "#" : bd > h ? "." : String(Math.min(9, Math.floor(((bd - (h - W)) / W) * 10)));
    sl += bd > 2 * h ? " " : "abcdefghijklmnopqrstuvwxyz"[Math.floor(((bs % 1) + 1) % 1 * 26)];
  }
  console.log(`${String(py).padStart(5)} ${line}  ${sl}`);
}
console.log(`x from ${X - H}; s letter = frac(s) * 26`);

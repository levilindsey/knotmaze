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
// K1646 s1: per segment of each piece at pixel PIX: dist to p, dist to q, cos vs p's nearest (turned back < -0.5)
const sc2 = A[0];
for (const s of (process.env.PIX ?? "").split(";").filter(Boolean)) {
  const [dx0, dy0] = s.split(",").map(Number); const x = (dx0 + 0.5 - A[4]) / A[0], y = (dy0 + 0.5 - A[5]) / A[3];
  E.eval(x, y); const Ea: any = E;
  for (let j = 0; j < Ea.np; j++) {
    if (!(Ea.pd[j] < T.h)) continue;
    const c = Ea.pc[j]; const v0 = T.cV0[c]; const nseg = T.cNV[c] - 1; const closed = T.cClosed[c] === 1;
    const segs: any[] = [];
    for (let kk = Ea.plo[j]; kk <= Ea.phi[j]; kk++) {
      let k = kk; if (closed) k = ((k % nseg) + nseg) % nseg; else if (k < 0 || k >= nseg) continue;
      const v = v0 + k; const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay; const l2 = dx * dx + dy * dy;
      const u = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2)); const fx = ax + dx * u, fy = ay + dy * u;
      segs.push({ k, ax, ay, dx, dy, l2, dp: Math.hypot(x - fx, y - fy), fx, fy });
    }
    const n = segs.reduce((a, b) => (b.dp < a.dp ? b : a)); const X = n.dp; const qx = n.fx + T.h * (x - n.fx) / X, qy = n.fy + T.h * (y - n.fy) / X;
    console.log(`(${s}) piece ${j} c${c} lo ${Ea.plo[j]} hi ${Ea.phi[j]} d/h ${(X / T.h).toFixed(3)} near k ${n.k}`);
    for (const g of segs) {
      const u = Math.min(1, Math.max(0, ((qx - g.ax) * g.dx + (qy - g.ay) * g.dy) / g.l2)); const dq = Math.hypot(qx - g.ax - g.dx * u, qy - g.ay - g.dy * u);
      const cs = (g.dx * n.dx + g.dy * n.dy) / Math.sqrt(g.l2 * n.l2);
      if (dq < 1.3 * T.h) console.log(`   k ${g.k} dq/h ${(dq / T.h).toFixed(3)} cos ${cs.toFixed(2)}`);
    }
  }
}

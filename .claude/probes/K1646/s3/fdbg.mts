// K1646 s3: foldD's split-fold terms per piece at device pixels (env PIX="x,y;x,y").
//   npx tsx fdbg.mts <src> <capDir>
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap] = process.argv.slice(2);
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
const E: any = new e.GfEval(T); const h = T.h;
let LOG = false;
for (const pr of (process.env.PIX ?? "").split(";").filter(Boolean)) {
  const [dx, dy] = pr.split(",").map(Number); const wx = (dx + 0.5 - A[4]) / A[0], wy = (dy + 0.5 - A[5]) / A[3];
  LOG = false; const p = E.eval(wx, wy); LOG = true; let s = `(${dx},${dy}) ink ${p.ink.toFixed(2)} np ${E.np}`;
  for (let j = 0; j < E.np; j++) {
    const X = E.pd[j]; if (!(X < h)) { s += `\n   p${j} c${E.pc[j]} S ${E.psurf[j]} lo ${E.plo[j]} hi ${E.phi[j]} d/h ${(X / h).toFixed(3)} (out)`; continue; }
    const qx = E.pfx[j] + (h * (wx - E.pfx[j])) / X; const qy = E.pfy[j] + (h * (wy - E.pfy[j])) / X;
    const fd = E.foldD(j, E.psurf[j], wx, wy, qx, qy);
    s += `\n   p${j} c${E.pc[j]} S ${E.psurf[j]} lo ${E.plo[j]} hi ${E.phi[j]} d/h ${(X / h).toFixed(3)} fold/h ${(Math.sqrt(fd) / h).toFixed(3)}`;
    for (let m = 0; m < E.np; m++) if (m !== j && E.pc[m] === E.pc[j]) s += ` foldPair(${m}) ${E.foldPair(j, m, wx, wy)}`;
    { const c = E.pc[j]; const v0 = T.cV0[c]; let bd = Infinity, bk = -1; for (let k = E.plo[j]; k <= E.phi[j]; k++) { const v = v0 + k; const ax = T.vx[v], ay = T.vy[v], dx = T.vx[v + 1] - ax, dy = T.vy[v + 1] - ay; const l2 = dx * dx + dy * dy; const u = Math.min(1, Math.max(0, ((wx - ax) * dx + (wy - ay) * dy) / l2)); const d = Math.hypot(wx - ax - dx * u, wy - ay - dy * u); if (d < bd) { bd = d; bk = k; } } s += ` nearSeg ${bk}`; }
  }
  console.log(s);
}

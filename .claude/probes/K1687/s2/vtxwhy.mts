// K1687 s2: why the vertex cap (eval.ts vtx) does or does not ink a pixel: eval.ts vtx's loop, replayed on the
// mirror's own pieces after eval(x, y), printing each piece pair's vertex and what buries it.
//   npx tsx vtxwhy.mts <src> <capDir> devX devY
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap, xs, ys] = process.argv.slice(2);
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
const E: any = new e.GfEval(T);
const x = (+xs + 0.5 - A[4]) / A[0], y = (+ys + 0.5 - A[5]) / A[3];
const p = E.eval(x, y); const h = T.h, aa = T.aa, W = T.W;
const ss = (a: number, b2: number, v: number) => { const q = Math.max(0, Math.min(1, (v - a) / (b2 - a))); return q * q * (3 - 2 * q); };
const dv = (X: number, Y: number) => [(X * A[0] + A[4]).toFixed(1), (Y * A[3] + A[5]).toFixed(1)].join(",");
console.log(`px ${xs},${ys}: ink ${p.ink.toFixed(2)} cov ${p.cov.toFixed(2)} win ${p.winKind}/${p.winA}/${p.winB}; np ${E.np} nk ${E.nk}`);
for (let j = 0; j < E.np; j++) console.log(`  piece ${j}: chain ${E.pc[j]} surf ${E.psurf[j]} d/h ${(E.pd[j] / h).toFixed(3)}`);
for (let j = 0; j < E.np; j++) {
  const S = E.psurf[j]; const Xj = E.pd[j]; if (!(Xj < h + W + aa && Xj > 1e-12)) continue;
  const njx = (x - E.pfx[j]) / Xj, njy = (y - E.pfy[j]) / Xj, cj = h - Xj;
  for (let m = j + 1; m < E.np; m++) {
    const Xm = E.pd[m]; if (E.psurf[m] !== S || !(Xm < h + W + aa && Xm > 1e-12)) continue;
    const nmx = (x - E.pfx[m]) / Xm, nmy = (y - E.pfy[m]) / Xm, cm = h - Xm;
    const det = njx * nmy - njy * nmx; if (!(Math.abs(det) > 1e-6)) { console.log(`  pair ${j},${m}: parallel`); continue; }
    const r0x = (cj * nmy - cm * njy) / det, r0y = (njx * cm - nmx * cj) / det;
    if (!(r0x * r0x + r0y * r0y < 4 * (W + aa) * (W + aa))) { console.log(`  pair ${j},${m}: V0 far (${(Math.hypot(r0x, r0y) / W).toFixed(2)} W)`); continue; }
    const V0x = x + r0x, V0y = y + r0y;
    const ej = E.pieceF(j, V0x, V0y); const gjx = E.fX, gjy = E.fY; const em = E.pieceF(m, V0x, V0y); const gmx = E.fX, gmy = E.fY;
    const rj = Math.sqrt(ej), rm = Math.sqrt(em);
    const ujx = (V0x - gjx) / rj, ujy = (V0y - gjy) / rj, kj = h + ujx * (gjx - x) + ujy * (gjy - y);
    const umx = (V0x - gmx) / rm, umy = (V0y - gmy) / rm, km = h + umx * (gmx - x) + umy * (gmy - y);
    const det2 = ujx * umy - ujy * umx;
    const Vx = x + (kj * umy - km * ujy) / det2, Vy = y + (ujx * km - umx * kj) / det2;
    const dV = Math.hypot(x - Vx, y - Vy);
    const onJ = Math.abs(Math.sqrt(E.pieceD(j, Vx, Vy)) - h) / aa, onM = Math.abs(Math.sqrt(E.pieceD(m, Vx, Vy)) - h) / aa;
    let why = "";
    for (let n = 0; n < E.np; n++) { if (n === j || n === m || E.psurf[n] !== S) continue;
      const b2 = 1 - ss(h - 2 * aa, h, Math.sqrt(E.pieceD(n, Vx, Vy))); if (b2 > 0) why += ` piece${n}(c${E.pc[n]}) ${b2.toFixed(2)}`; }
    for (let i = 0; i < E.nk; i++) { const k = E.kk[i]; if (T.kG[k] !== S) continue;
      const rV = Math.hypot(Vx - T.kCx[k], Vy - T.kCy[k]);
      const inS = E.inSector(k, Vx, Vy), oA = E.outsideArms(k, -1, Vx, Vy);
      why += ` k${k}(j${T.kJ[k]}${T.kFar ? " far" + T.kFar[k] : ""}: rV/r ${(rV / T.kR[k]).toFixed(2)} rmax/r ${(T.kRmax[k] / T.kR[k]).toFixed(2)} sec ${inS ? 1 : 0} out ${oA ? 1 : 0})`; }
    console.log(`  pair ${j},${m} (c${E.pc[j]},c${E.pc[m]}) surf ${S}: V ${dv(Vx, Vy)} dV/W ${(dV / W).toFixed(2)} on ${onJ.toFixed(1)},${onM.toFixed(1)} aa; buried by:${why || " none"}`);
  }
}

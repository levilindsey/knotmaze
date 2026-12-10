// K1762 s1: why a corner's join term (cutJoin, K1572 s41) does or does not draw at a pixel. Prints corner k's record
// and cutJoin's steps for each candidate piece m at device pixel (px, py).
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs cj.mts <capDir>/<name> k px py
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const { GfEval, ss } = await imp("src/render/gpu_field/eval.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [base, kA, pxA, pyA] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const A = cap.toDevA; const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength);
const k = +kA; const x = (+pxA + 0.5 - A[4]) / A[0], y = (+pyA + 0.5 - A[5]) / A[3];
const dev = (wx: number, wy: number) => `(${(A[0] * wx + A[4]).toFixed(1)},${(A[3] * wy + A[5]).toFixed(1)})`;
const o = ev.eval(x, y);
const h = T.h, W = T.W;
console.log(`p ${dev(x, y)} ink ${o.ink.toFixed(3)} win ${o.winKind}:${o.winA}:${o.winB}; W ${(W / h).toFixed(3)}h aa ${(aa / h).toFixed(4)}h`);
console.log(`corner ${k}: C ${dev(T.kCx[k], T.kCy[k])} R ${(T.kR[k] / h).toFixed(3)}h Rmax ${(T.kRmax[k] / h).toFixed(3)}h cA ${T.kCa[k]}@${T.kSa?.[k]?.toFixed?.(2)} cB ${T.kCb[k]}@${T.kSb?.[k]?.toFixed?.(2)} G ${T.kG[k]} J ${T.kJ[k]} thru ${T.kThru[k]} tight ${T.kTight?.[k]} ext ${T.kExt?.[k]} Ta ${dev(T.kTax[k], T.kTay[k])} Tb ${dev(T.kTbx[k], T.kTby[k])}`);
console.log(`flags S37 '${GfEval.S37}' S41 '${GfEval.S41}' nk ${ev.nk} k ${Array.from(ev.kk.slice(0, ev.nk))} kIn ${Array.from(ev.kIn.slice(0, ev.nk))} kSec ${Array.from(ev.kSec.slice(0, ev.nk))}`);
for (let j = 0; j < ev.np; j++) console.log(`  piece ${j} c${ev.pc[j]}@${ev.ps[j].toFixed(2)} d ${(ev.pd[j] / h).toFixed(3)}h surf ${ev.psurf[j]} g ${ev.pg[j]}`);
// cutJoin's steps
const R = T.kR[k], cx = T.kCx[k], cy = T.kCy[k], cA = T.kCa[k], cB = T.kCb[k];
let S = -999; for (let j = 0; j < ev.np; j++) if (ev.pc[j] === cA || ev.pc[j] === cB) S = ev.psurf[j];
for (let m = 0; m < ev.np; m++) {
  if (ev.psurf[m] !== S) continue;
  const X = ev.pd[m];
  let nx = (x - ev.pfx[m]) / X, ny = (y - ev.pfy[m]) / X, fx = ev.pfx[m], fy = ev.pfy[m];
  let Px = x, Py = y, s = 0, ok = true, why = "";
  for (let it = 0; it < 2; it++) {
    const c = h + nx * (fx - cx) + ny * (fy - cy); const s2 = R * R - c * c;
    if (!(s2 > 0.0625 * R * R)) { ok = false; why = `shallow sin ${(Math.sqrt(Math.max(0, s2)) / R).toFixed(3)} it ${it}`; break; }
    s = Math.sqrt(s2);
    const ax = cx + c * nx - s * ny, ay = cy + c * ny + s * nx, bx = cx + c * nx + s * ny, by = cy + c * ny - s * nx;
    if ((ax - Px) ** 2 + (ay - Py) ** 2 <= (bx - Px) ** 2 + (by - Py) ** 2) { Px = ax; Py = ay; } else { Px = bx; Py = by; }
    if (it === 1) break;
    const e2 = ev.pieceF(m, Px, Py); const r = Math.sqrt(e2); fx = ev.fX; fy = ev.fY; nx = (Px - fx) / r; ny = (Py - fy) / r;
  }
  if (!ok) { console.log(`  m ${m} c${ev.pc[m]}: ${why}`); continue; }
  const dP = Math.hypot(x - Px, y - Py);
  const dT = Math.sqrt(Math.min((Px - T.kTax[k]) ** 2 + (Py - T.kTay[k]) ** 2, (Px - T.kTbx[k]) ** 2 + (Py - T.kTby[k]) ** 2));
  const e2 = ev.pieceF(m, Px, Py);
  console.log(`  m ${m} c${ev.pc[m]} surf ${ev.psurf[m]} (S ${S}): P ${dev(Px, Py)} sin ${(s / R).toFixed(3)} dP ${(dP / W).toFixed(3)}W dT ${(dT / W).toFixed(3)}W onOutline ${(Math.abs(Math.sqrt(e2) - h) / aa).toFixed(2)}aa inSector ${ev.inSector(k, Px, Py)}`);
}
console.log(`cutJoin(k) = ${ev.cutJoin(k, S, x, y).toFixed(3)}; vtx = ${ev.vtx(S, x, y).toFixed(3)}`);

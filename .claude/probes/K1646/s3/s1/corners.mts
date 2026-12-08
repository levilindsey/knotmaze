// K1632 s1: list the field's corners (fillets) near a device point of a capture, in device px: centre, radius, tangent
// points, the chains and s of the two sides, retry flag (kExt), tight flag, the junction and angle.
//   GF_SRC=<tree> npx tsx corners.mts <capDir> cx cy radiusPx
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [capDir, cxs, cys, rs] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa, kRetry: true }), true);
const dx = (x: number) => x * A[0] + A[4], dy = (y: number) => y * A[3] + A[5];
const f = (v: number) => v.toFixed(1);
const cx = +cxs, cy = +cys, R = +rs;
for (let k = 0; k < T.nK; k++) {
  const x = dx(T.kCx[k]), y = dy(T.kCy[k]);
  const ta = [dx(T.kTax[k]), dy(T.kTay[k])], tb = [dx(T.kTbx[k]), dy(T.kTby[k])];
  const near = [[x, y], ta, tb].some(([u, v]) => Math.hypot(u - cx, v - cy) < R);
  if (!near) continue;
  console.log(`k${k} j${T.kJ[k]} arms ${T.kA[k]}/${T.kB[k]} th ${(T.kTheta[k] * 180 / Math.PI).toFixed(1)} ctr (${f(x)},${f(y)}) r ${f(T.kR[k] * A[0])} rmax ${f(T.kRmax[k] * A[0])} thru ${T.kThru[k]} ext ${T.kExt?.[k] ?? "-"} tight ${T.kTight?.[k] ?? "-"} | a ${T.kCa[k]}@${T.kSa[k].toFixed(3)} z ${T.kZa[k].toFixed(3)} T (${f(ta[0])},${f(ta[1])}) | b ${T.kCb[k]}@${T.kSb[k].toFixed(3)} z ${T.kZb[k].toFixed(3)} T (${f(tb[0])},${f(tb[1])})`);
}
console.log(`h ${T.h} (${f(T.h * A[0])} px) W ${T.W} (${f(T.W * A[0])} px) nK ${T.nK}`);

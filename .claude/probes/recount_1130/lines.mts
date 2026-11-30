// K1632 s1: the chains' centerlines (device px) within R of a device point, every few px, with arc s; and the pins (crossings) there.
//   GF_SRC=<tree> npx tsx lines.mts <capDir> cx cy R
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildGfPrefix } = await imp("src/render/gpu_field/tables.ts");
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
const P: any = buildGfPrefix(scene, { aa, kRetry: true, home: true });
const dx = (x: number) => x * A[0] + A[4], dy = (y: number) => y * A[3] + A[5];
const cx = +cxs, cy = +cys, R = +rs;
for (let c = 0; c < P.nC; c++) {
  const out: string[] = []; let lastS = -1e9;
  for (let k = P.cV0[c]; k < P.cV0[c] + P.cNV[c]; k++) {
    const x = dx(P.vx[k]), y = dy(P.vy[k]);
    if (Math.hypot(x - cx, y - cy) > R) continue;
    if (P.vs[k] - lastS < 0.12) continue; lastS = P.vs[k];
    out.push(`${P.vs[k].toFixed(2)}:(${x.toFixed(0)},${y.toFixed(0)})`);
  }
  if (!out.length) continue;
  const pins: string[] = [];
  for (let q = P.cPin0[c]; q < P.cPin0[c] + P.cPinN[c]; q++) pins.push(`q${q}@${P.pinS[q].toFixed(2)} z${P.pinZ[q] > 0 ? "+" : "-"} x${P.pinPC[q]}@${P.pinPS[q].toFixed(2)}`);
  console.log(`chain ${c} (id ${P.chainIds[c]}) len ${P.cLen[c].toFixed(2)} closed ${P.cClosed[c]}: ${out.join(" ")}`);
  console.log(`   pins: ${pins.filter((s) => true).join(" | ")}`);
}

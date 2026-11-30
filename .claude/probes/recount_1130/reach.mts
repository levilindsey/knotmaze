// K1632 s1: the key-depth windows of the pins on given chains near given s (pinS, pinZ, partner, pinWL / pinWR as
// baked, and with GF_NOCLIP=1 the raw reach), plus the arm intervals on each chain (root, dir, L, home).
//   GF_SRC=<tree> npx tsx reach.mts <capDir> <chain>@<s> [...]
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome, buildGfPrefix } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [capDir, ...qs] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa, kRetry: true }), true);
const P: any = buildGfPrefix(scene, { aa, kRetry: true, home: true });
console.log(`win ${T.win.toFixed(4)} amp ${T.amp.toFixed(4)} zt ${T.zt.toFixed(4)} h ${T.h}`);
for (const q of qs) {
  const [cs, ss] = q.split("@"); const c = +cs, s = +ss;
  for (let p = T.cPin0[c]; p < T.cPin0[c] + T.cPinN[c]; p++) {
    if (Math.abs(T.pinS[p] - s) > 3) continue;
    console.log(`c${c} pin q${p} s ${T.pinS[p].toFixed(3)} z ${T.pinZ[p].toFixed(3)} partner ${P.pinPC?.[p]}@${P.pinPS?.[p]?.toFixed(3)} WL ${T.pinWL[p].toFixed(3)} WR ${T.pinWR[p].toFixed(3)}`);
  }
  for (let i = T.cArm0[c]; i < T.cArm0[c] + T.cArmN[c]; i++) console.log(`  c${c} arm a${i} g${T.aG[i]} sR ${T.aSR[i].toFixed(3)} dir ${T.aDir[i]} L ${T.aL[i].toFixed(3)} Lcut ${T.aLcut[i].toFixed(3)} home ${T.aHome[i].toFixed(3)}`);
}

// K1762 s1: one chain's polyline in device px over an arc range: vertex, arc, position, turn angle (deg) at the vertex.
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs chain.mts <capDir>/<name> <chain> <s0> <s1>
// UP=k scales the device px grid. GF_SRC=<tree> picks the source tree (default this worktree).
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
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
const [base, cA, s0A, s1A] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const UP = +(process.env.UP ?? 1); const A = cap.toDevA.map((v: number) => v * UP); const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const c = +cA; const v0 = T.cV0[c]; const n = T.cNV[c]; const s0 = +s0A; const s1 = +s1A;
console.log(`chain ${c} verts ${n} len ${T.cLen[c].toFixed(3)} closed ${T.cClosed[c]} h ${T.h.toFixed(4)} (${(T.h * A[0]).toFixed(1)} px)`);
for (let i = 1; i < n - 1; i++) {
  const s = T.vs[v0 + i]; if (s < s0 || s > s1) continue;
  const ax = T.vx[v0 + i] - T.vx[v0 + i - 1], ay = T.vy[v0 + i] - T.vy[v0 + i - 1];
  const bx = T.vx[v0 + i + 1] - T.vx[v0 + i], by = T.vy[v0 + i + 1] - T.vy[v0 + i];
  const turn = (Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI;
  console.log(`  v${i} s ${s.toFixed(3)} (${(A[0] * T.vx[v0 + i] + A[4]).toFixed(1)},${(A[3] * T.vy[v0 + i] + A[5]).toFixed(1)}) turn ${turn.toFixed(1)} seg ${Math.hypot(bx, by).toFixed(4)}`);
}

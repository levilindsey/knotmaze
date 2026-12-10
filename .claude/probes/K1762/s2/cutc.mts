// K1762 s2: tables.ts cutChains against stage 1's rule, in the mirror. Per captured scene: the corners cutJoin visits,
// how many other chains each one's arc test finds (0 / 1 / 2+), and over every px of each such corner's box the
// chains stage 1's cutJoin (GF_K1762 "all") actually joins there: each must be an own arm or kCut.
//   GF_KRETRY=1 node --experimental-transform-types --no-warnings --import ../ts_hook.mjs cutc.mts <capDir>/<name>... [STEP=1]
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome, cutChains } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const { GfEval } = await imp("src/render/gpu_field/eval.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const args = process.argv.slice(2); const STEP = +(process.env.STEP ?? 1);
for (const base of args) {
  const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
  const A = cap.toDevA; const aa = 0.5 / Math.abs(A[0]);
  const t0 = performance.now(); const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON !== "0"); const tb = performance.now() - t0;
  const all: number[][] = []; const t1 = performance.now();
  cutChains(T.h, T.aa, T.kCx, T.kCy, T.kR, T.kThru, T.kTight, T.kEax, T.kEay, T.kEbx, T.kEby, T.kCa, T.kCb, T, T, T.vx, T.vy, all); const tc = performance.now() - t1;
  const nAll = T.kR.length; let vis = 0; const hist = [0, 0, 0]; const multi: string[] = [];
  for (let k = 0; k < nAll; k++) {
    if (T.kThru[k] || !(T.kR[k] > 0) || T.kTight?.[k] === 1) continue; vis++;
    const l = all[k]?.length ?? 0; hist[Math.min(2, l)]++; if (l > 1) multi.push(`k${k}:[${all[k].join(",")}]`);
  }
  // ground truth: stage 1's rule over each corner's box (nK of this mode), every chain joined
  const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength); GfEval.K1762 = "all";
  const P = GfEval.prototype as any; const oc = P.cutJoin; const seen = new Map<number, Set<number>>(); let bad = 0; const badL: string[] = [];
  P.cutJoin = function (k: number, S: number, x: number, y: number) { const r = oc.call(this, k, S, x, y); if (r > 0 && this.cjC >= 0) { let s = seen.get(k); if (!s) seen.set(k, (s = new Set())); s.add(this.cjC); } return r; };
  let px = 0; const t2 = performance.now();
  for (let k = 0; k < T.nK; k++) {
    if (T.kThru[k] || !(T.kR[k] > 0) || T.kTight?.[k] === 1) continue;
    const Rb = T.kR[k] + T.W + 3 * T.aa;
    const xa = Math.floor((T.kCx[k] - Rb) * A[0] + A[4]); const xb = Math.ceil((T.kCx[k] + Rb) * A[0] + A[4]);
    const ya0 = (T.kCy[k] - Rb) * A[3] + A[5]; const yb0 = (T.kCy[k] + Rb) * A[3] + A[5];
    const ya = Math.floor(Math.min(ya0, yb0)); const yb = Math.ceil(Math.max(ya0, yb0));
    for (let y = ya; y < yb; y += STEP) for (let x = xa; x < xb; x += STEP) { ev.eval((x + 0.5 - A[4]) / A[0], (y + 0.5 - A[5]) / A[3]); px++; }
  }
  P.cutJoin = oc;
  let other = 0;
  for (const [k, s] of seen) for (const c of s) {
    if (c === T.kCa[k] || c === T.kCb[k]) continue; other++;
    if (!(all[k] ?? []).includes(c)) { bad++; badL.push(`k${k}:c${c} (not found)`); } else if (all[k][0] !== c) { bad++; badL.push(`k${k}:c${c} (found, not first: [${all[k].join(",")}])`); }
  }
  console.log(JSON.stringify({ base: base.split(/[\\/]/).slice(-2).join("/"), nK: T.nK, nAll, visited: vis, cand: { none: hist[0], one: hist[1], more: hist[2] }, multi: multi.slice(0, 12), tablesMs: +tb.toFixed(1), cutMs: +tc.toFixed(2), px, joinsOther: other, bad, badL: badL.slice(0, 12) }));
}

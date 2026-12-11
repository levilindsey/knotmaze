// K1762 s3 step 2: the corners the sag cap rounds (tightCorners=round), each with what `mixed` reads (turn angle, the
// wanted sag, the neighbour clearance) and whether gfMixRound keeps it round. One line per corner in <out>.json, a
// summary on stdout. Device px from each capture's json (toDevA).
//   node --experimental-transform-types --no-warnings --import ../ts_hook.mjs mix.mts <out> <capDir>/<name>...
// Env GF_MIX_TH / GF_MIX_SAG / GF_MIX_CLR retune the heuristic (tables.ts reads them at import).
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const T = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [out, ...bases] = process.argv.slice(2);
const res: any = {};
console.log(`GF_MIX_TH ${T.GF_MIX_TH} GF_MIX_SAG ${T.GF_MIX_SAG} GF_MIX_CLR ${T.GF_MIX_CLR} GF_KSAG ${T.GF_KSAG}`);
for (const base of bases) {
  const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
  const A = cap.toDevA; const aa = 0.5 / Math.abs(A[0]);
  const P = T.buildGfPrefix(scene, { aa, kRetry: true, tightCorners: 1 });
  const h = P.h;
  const K = T.solveGfCorners(P, 0, P.junctions.length);
  const rows: any[] = [];
  for (const c of K) {
    if (c.cap !== 1 || c.r0 === undefined) continue;
    let bx = c.eax + c.ebx, by = c.eay + c.eby; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
    const vx = c.cx + bx * c.rv, vy = c.cy + by * c.rv; const mx = c.cx + bx * c.r, my = c.cy + by * c.r;
    const clr = T.gfCornerClear(P, mx, my, vx, vy, c.a?.c ?? c.ca, c.b?.c ?? c.cb);
    const k = 1 / Math.max(1e-6, Math.sin(c.theta / 2)) - 1;
    const sagWant = (c.r0 * k) / h;
    const th = (c.theta * 180) / Math.PI;
    rows.push({ x: Math.round(A[0] * c.cx + A[4]), y: Math.round(A[3] * c.cy + A[5]), vx: Math.round(A[0] * vx + A[4]), vy: Math.round(A[3] * vy + A[5]),
      th: +th.toFixed(1), r0: +(c.r0 / h).toFixed(3), rc: +(c.r / h).toFixed(3), sagWant: +sagWant.toFixed(3), clr: +clr.toFixed(2), mix: T.gfMixRound(c.theta, sagWant, clr) });
  }
  // every corner of the round build, tightest first (the sheets fill to 12 corners from these when few are capped)
  const all = K.map((c: any) => {
    let bx = c.eax + c.ebx, by = c.eay + c.eby; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
    const rv = c.rv ?? c.r; const vx = c.cx + bx * rv, vy = c.cy + by * rv;
    return { x: Math.round(A[0] * c.cx + A[4]), y: Math.round(A[3] * c.cy + A[5]), vx: Math.round(A[0] * vx + A[4]), vy: Math.round(A[3] * vy + A[5]),
      th: +((c.theta * 180) / Math.PI).toFixed(1), cap: c.cap === 1 };
  }).filter((r: any) => Number.isFinite(r.th) && Number.isFinite(r.vx)).sort((p: any, q: any) => p.th - q.th);
  const name = base.split(/[\\/]/).slice(-1)[0];
  res[name] = { h, hp: h * Math.abs(A[0]), rows, all };
  const nMix = rows.filter((r) => r.mix).length;
  const P2 = T.buildGfPrefix(scene, { aa, kRetry: true, tightCorners: 2 });
  const nMixBuild = T.solveGfCorners(P2, 0, P2.junctions.length).filter((c: any) => c.cap === 1).length; // the real mixed build, as a check on this mirror
  const nSharp = T.solveGfCorners(T.buildGfPrefix(scene, { aa, kRetry: true }), 0, P.junctions.length).filter((c: any) => c.cap === 1).length;
  console.log(`${name}: mixed build keeps ${nMixBuild} (mirror ${nMix}); sharp build caps ${nSharp}`);
  const why = { th: rows.filter((r) => r.th < T.GF_MIX_TH).length, sag: rows.filter((r) => r.sagWant > T.GF_MIX_SAG * T.GF_KSAG).length, clr: rows.filter((r) => r.clr < T.GF_MIX_CLR).length };
  console.log(`${name}: capped ${rows.length}, mixed keeps ${nMix} round; sharp by th ${why.th}, sag ${why.sag}, clr ${why.clr}`);
}
writeFileSync(`${out}.json`, JSON.stringify(res, null, 0));

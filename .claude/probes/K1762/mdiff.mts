// K1762 s1: where the third-chain cut joint changes the mirror's ink. Evaluates a device-px box with GfEval.K1762 ""
// (the fix); at every pixel whose winning term is a cut joint (winKind 7) by a chain that is not one of the corner's own
// arms, evaluates again with "0" (stage 41) and keeps |d ink| > 0.02. Clusters those pixels (8-neighbour, gap G px)
// and prints one line per cluster: centre, bbox, pixel count, max d ink, corner, chain. UP=k scales the device px grid
// (box in scaled px; aa follows it).
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs mdiff.mts <capDir>/<name> x0 y0 x1 y1 [G=3] [<out.json>]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const { GfEval } = await imp("src/render/gpu_field/eval.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [base, ...rest] = process.argv.slice(2);
const [x0, y0, x1, y1] = rest.slice(0, 4).map(Number); const G = +(rest[4] ?? 3); const outp = rest[5];
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const UP = +(process.env.UP ?? 1); const A = cap.toDevA.map((v: number) => v * UP); const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength);
const at = (px: number, py: number) => ev.eval((px + 0.5 - A[4]) / A[0], (py + 0.5 - A[5]) / A[3]);
const t0 = Date.now(); const hits: { x: number; y: number; d: number; k: number; c: number }[] = [];
for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  GfEval.K1762 = ""; const o = at(x, y);
  if (o.winKind !== 7 || o.winB === T.kCa[o.winA] || o.winB === T.kCb[o.winA]) continue;
  const ink1 = o.ink; const k = o.winA; const c = o.winB;
  GfEval.K1762 = "0"; const ink0 = at(x, y).ink;
  if (Math.abs(ink1 - ink0) > 0.02) hits.push({ x, y, d: ink1 - ink0, k, c });
}
GfEval.K1762 = "";
// clusters: union-find over hits within G px (Chebyshev)
const par = hits.map((_, i) => i); const fd = (i: number): number => (par[i] === i ? i : (par[i] = fd(par[i])));
const byRow = new Map<number, number[]>(); hits.forEach((h, i) => { const a = byRow.get(h.y) ?? []; a.push(i); byRow.set(h.y, a); });
hits.forEach((h, i) => { for (let yy = h.y - G; yy <= h.y; yy++) for (const j of byRow.get(yy) ?? []) { if (j >= i) continue; if (Math.abs(hits[j].x - h.x) <= G) par[fd(i)] = fd(j); } });
const cl = new Map<number, any>();
hits.forEach((h, i) => { const r = fd(i); const c = cl.get(r) ?? { n: 0, sx: 0, sy: 0, bx0: 1e9, by0: 1e9, bx1: -1, by1: -1, dmax: 0, dmin: 0, ks: new Set(), cs: new Set() };
  c.n++; c.sx += h.x; c.sy += h.y; c.bx0 = Math.min(c.bx0, h.x); c.by0 = Math.min(c.by0, h.y); c.bx1 = Math.max(c.bx1, h.x); c.by1 = Math.max(c.by1, h.y);
  c.dmax = Math.max(c.dmax, h.d); c.dmin = Math.min(c.dmin, h.d); c.ks.add(h.k); c.cs.add(h.c); cl.set(r, c); });
const list = [...cl.values()].map((c) => ({ cx: Math.round(c.sx / c.n), cy: Math.round(c.sy / c.n), n: c.n, box: [c.bx0, c.by0, c.bx1, c.by1], dmax: +c.dmax.toFixed(3), dmin: +c.dmin.toFixed(3), k: [...c.ks], c: [...c.cs] }))
  .sort((a, b) => b.n - a.n);
console.log(`${base} box ${x0},${y0}-${x1},${y1}: ${hits.length} px changed in ${list.length} places (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
for (const c of list) console.log(`  (${c.cx},${c.cy}) n ${c.n} box ${c.box.join(",")} dInk ${c.dmin}..${c.dmax} k ${c.k.join("/")} c ${c.c.join("/")}`);
if (outp) writeFileSync(outp, JSON.stringify(list));

// K1604 s17: the inherited rows of a capture's scene, base (a ref's gf_inherit.ts) against this tree's, arm by arm.
//   GF_SRC=<tree> [BASE_REF=d2f8e1513] npx tsx inh17.mts <capDir> [<capDir> ...] [--json out.json]
// capDir holds scene_gf.json, gw_gf.json, sites_gf.json (cap16.ps1 output). Prints each arm whose entries or taper flag
// differ: crossing xi (O over U, self when O == U), junction arc sJ on U, end chain E, side, entries and mc before/after,
// and the device px of the dropped entries' vertices (the scene's camera).
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const REF = process.env.BASE_REF ?? "d2f8e1513";
const u = (f: string) => pathToFileURL(join(SRC, "src/render/gpu_field", f)).href;
const { buildTables, withHome } = await import(u("tables.ts"));
const { CTRL_ARC } = await import(u("gf_build.ts"));
const L = await import(u("gf_look.ts"));
const NEW = await import(u("gf_inherit.ts"));
let base = execFileSync("git", ["-C", SRC, "show", `${REF}:src/render/gpu_field/gf_inherit.ts`], { encoding: "utf8", maxBuffer: 1 << 26 });
base = base.split('from "./tables"').join(`from "${u("tables.ts")}"`).split('from "./gf_pack"').join(`from "${u("gf_pack.ts")}"`);
writeFileSync(join(HERE, "inh_base.gen.ts"), base);
const OLD = await import(pathToFileURL(join(HERE, "inh_base.gen.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
type Arm = { E: number; O: number; U: number; sJ: number; right: number; xi: number; mc: number; ent: [number, number, number][] };
const arms = (R: Float64Array): Map<string, Arm> => {
  const M = new Map<string, Arm>();
  for (let i = 0; i < R.length;) {
    const n = R[i + 10]; const a: Arm = { E: R[i], O: R[i + 1], U: R[i + 2], sJ: R[i + 3], right: R[i + 7], xi: R[i + 9], mc: R[i + 11], ent: [] };
    for (let j = 0; j < n; j++) a.ent.push([R[i + 12 + 3 * j], R[i + 13 + 3 * j], R[i + 14 + 3 * j]]);
    M.set(`${a.xi}|${a.E}|${a.sJ}|${a.right}`, a); i += 12 + 3 * n;
  }
  return M;
};
const args = process.argv.slice(2); const ji = args.indexOf("--json"); const jout = ji >= 0 ? args[ji + 1] : null;
const caps = args.filter((_, i) => ji < 0 || (i !== ji && i !== ji + 1));
const all: any[] = [];
for (const cap of caps) {
  const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const G = dec(JSON.parse(readFileSync(join(cap, "gw_gf.json"), "utf8")));
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA;
  const aa = 0.5 / Math.abs(A[0]);
  const T = withHome(buildTables(scene, { aa, kRetry: true }), true);
  const m = L.lookGap(G), f = L.lookFade(G);
  const RO: Float64Array = OLD.gfInheritRows(T, m, f), RN: Float64Array = NEW.gfInheritRows(T, m, f);
  // the cached path must give the same rows (a fresh cache, then a second call that hits it)
  const C = NEW.gfInheritRowCache(); const R1: Float64Array = NEW.gfInheritRows(T, m, f, C); const R2: Float64Array = NEW.gfInheritRows(T, m, f, C);
  const same = (a: Float64Array, b: Float64Array) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const MO = arms(RO), MN = arms(RN);
  const px = (c: number, k: number): [number, number] => { const v = T.cV0[c] + k; return [A[0] * T.vx[v] + A[2] * T.vy[v] + A[4], A[1] * T.vx[v] + A[3] * T.vy[v] + A[5]]; };
  const X = T.inhX as Float64Array;
  console.log(`== ${cap}: arms ${MO.size} -> ${MN.size}, entries ${[...MO.values()].reduce((s, a) => s + a.ent.length, 0)} -> ${[...MN.values()].reduce((s, a) => s + a.ent.length, 0)}, cache ${same(RN, R1) && same(RN, R2) ? "same" : "DIFFERS"} (hits ${C.hits})`);
  for (const key of new Set([...MO.keys(), ...MN.keys()])) {
    const a = MO.get(key), b = MN.get(key); const r = (a ?? b)!;
    const ea = a ? a.ent : [], eb = b ? b.ent : [];
    const diff = !a || !b || a.mc !== b.mc || ea.length !== eb.length || ea.some((e, i) => e.some((v, j) => !Object.is(v, eb[i][j])));
    if (!diff) continue;
    const kept = new Set(eb.map((e) => e[0])); const gone = ea.filter((e) => !kept.has(e[0]));
    const P = gone.map((e) => px(r.E, e[0])); const cx = P.length ? P.reduce((s, p) => s + p[0], 0) / P.length : NaN, cy = P.length ? P.reduce((s, p) => s + p[1], 0) / P.length : NaN;
    const o = { cap, xi: r.xi, O: r.O, U: r.U, self: r.O === r.U, oS: X[4 * r.xi + 1], uS: X[4 * r.xi + 3], sJ: r.sJ, E: r.E, right: r.right, nA: ea.length, nB: eb.length, mcA: a ? a.mc : null, mcB: b ? b.mc : null,
      px: [Math.round(cx), Math.round(cy)], goneK: gone.map((e) => e[0]) };
    all.push(o);
    console.log(`  x${o.xi} c${o.O}${o.self ? " SELF" : ""} over c${o.U} (oS ${o.oS.toFixed(2)} uS ${o.uS.toFixed(2)}) at J sJ ${o.sJ.toFixed(2)}: E c${o.E} ${o.right ? "R" : "L"} entries ${o.nA} -> ${o.nB}, mc ${o.mcA} -> ${o.mcB}, dropped px (${o.px[0]},${o.px[1]})`);
  }
}
if (jout) writeFileSync(jout, JSON.stringify(all, null, 1));

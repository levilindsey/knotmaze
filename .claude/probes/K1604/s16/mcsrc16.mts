// K1604 s16: src's taper flag (gf_inherit.ts gfInheritRows, header slot 11) against the mirror's (gapmir16 --bake,
// out/bake16_<maze>.json items' mc), arm for arm, on the frozen captures' tables.
//   npx tsx mcsrc16.mts            (A_3, A_4, A_6; captures from ../s14/out/mnow)
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const L = await imp("src/render/gpu_field/gf_look.ts");
const { gfInheritRows } = await imp("src/render/gpu_field/gf_inherit.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
let bad = 0;
for (const m of ["A_3", "A_4", "A_6"]) {
  const cap = join(HERE, "..", "s14", "out", "mnow", m);
  const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
  const G = dec(JSON.parse(readFileSync(join(cap, "gw_gf.json"), "utf8")));
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA;
  const T = withHome(buildTables(scene, { aa: 0.5 / Math.abs(A[0]), kRetry: true }), true);
  const R: Float64Array = gfInheritRows(T, L.lookGap(G), L.lookFade(G));
  const src: string[] = [];
  for (let i = 0; i < R.length; i += 12 + 3 * R[i + 10]) src.push(`E${R[i]} O${R[i + 1]} x${R[i + 9]} ${R[i + 7] > 0 ? "R" : "L"} mc${R[i + 11]}`);
  const B = JSON.parse(readFileSync(join(HERE, "out", `bake16_${m}.json`), "utf8")).items as any[];
  // env MCE: the variant b margin (src INH_MC_E): the mirror's flag is then mcBest > MCE
  const MCE = process.env.MCE ? Number(process.env.MCE) : null;
  const mir = B.map((q) => `E${q.E} O${q.O} x${q.x} ${q.side} mc${MCE === null ? q.mc : q.mc && q.mcBest > MCE ? 1 : 0}`);
  const diff = src.filter((s, i) => s !== mir[i]);
  bad += diff.length + Math.abs(src.length - mir.length);
  console.log(m, "src arms", src.length, "mirror arms", mir.length, "mc=1", src.filter((s) => s.endsWith("mc1")).length, "differ", diff.length, diff.slice(0, 6).join(" | "));
}
process.exit(bad ? 1 : 0);

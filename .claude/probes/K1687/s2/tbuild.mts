// K1687 s2: buildTables (kRetry + home, as the page builds them) wall time, two source trees, alternating, per capture.
//   npx tsx tbuild.mts <srcA> <srcB> <reps> <capDir>...   (env GF_KRETRY=1). Prints median ms per tree.
import { readFileSync } from "node:fs";
import { join, basename } from "node:path";
import { pathToFileURL } from "node:url";
const [sa, sb, repsS, ...caps] = process.argv.slice(2);
const reps = +repsS;
const load = async (s: string) => ({
  t: await import(pathToFileURL(join(s, "src/render/gpu_field/tables.ts")).href),
  b: await import(pathToFileURL(join(s, "src/render/gpu_field/gf_build.ts")).href),
});
const LA = await load(sa), LB = await load(sb);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
for (const cap of caps) {
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const aa = 0.5 / Math.abs(A[0]);
  const raw = JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"));
  const run = (L: any) => { const scene = dec(raw); scene.look.ctrlArc ??= L.b.CTRL_ARC; const t0 = performance.now(); L.t.withHome(L.t.buildTables(scene, { aa, kRetry: true }), true); return performance.now() - t0; };
  for (let i = 0; i < 3; i++) { run(LA); run(LB); }
  const ta: number[] = [], tb: number[] = [];
  for (let i = 0; i < reps; i++) { if (i & 1) { tb.push(run(LB)); ta.push(run(LA)); } else { ta.push(run(LA)); tb.push(run(LB)); } }
  console.log(`${basename(cap)}: A ${med(ta).toFixed(2)} ms  B ${med(tb).toFixed(2)} ms  (median of ${reps})`);
}

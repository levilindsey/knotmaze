// K1687 s1: gfJointArcs (the gap code's joint rooms, sides, partners and wedges) on two source trees' tables for each
// capture's scene (kRetry + home, as the page builds them). Equal maps mean the gap table sees the same joint corners.
//   npx tsx jacmp.mts <srcBefore> <srcAfter> <capDir>...
import { readFileSync } from "node:fs";
import { join, basename } from "node:path";
import { pathToFileURL } from "node:url";
const [sa, sb, ...caps] = process.argv.slice(2);
const load = async (s: string) => ({
  t: await import(pathToFileURL(join(s, "src/render/gpu_field/tables.ts")).href),
  b: await import(pathToFileURL(join(s, "src/render/gpu_field/gf_build.ts")).href),
  l: await import(pathToFileURL(join(s, "src/render/gpu_field/gf_look.ts")).href),
});
const LA = await load(sa), LB = await load(sb);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const ser = (m: Map<number, number[]>) => JSON.stringify([...m.entries()].sort((a, b) => a[0] - b[0]));
let bad = 0;
for (const cap of caps) {
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA;
  const aa = 0.5 / Math.abs(A[0]);
  const run = (L: any) => {
    const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= L.b.CTRL_ARC;
    const T: any = L.t.withHome(L.t.buildTables(scene, { aa, kRetry: true }), true);
    const la = new Map(), pa = new Map(), wa = new Map();
    const ja = L.l.gfJointArcs(T, la, pa, wa);
    return [ser(ja), ser(la), ser(pa), ser(wa)].join("|");
  };
  const ra = run(LA), rb = run(LB); const same = ra === rb; if (!same) bad++;
  console.log(`${basename(cap)}: joint arcs ${same ? "SAME" : "DIFFER"} (${ra.length} vs ${rb.length} chars)`);
}
console.log(`differ ${bad}`);

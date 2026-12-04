// K1687 s1: the corners two source trees solve differently on a capture's scene (the page's tables: kRetry + home).
//   npx tsx kcount.mts <srcBefore> <srcAfter> <capDir>...   (env GF_K87G picks out/vsrc's gate: all|under|self|over|selfunder)
// Prints per capture: corners only in before (-), only in after (+), changed (~), each with its device centre and r.
import { readFileSync, writeFileSync } from "node:fs";
import { join, basename } from "node:path";
import { pathToFileURL } from "node:url";
const [sa, sb, ...caps] = process.argv.slice(2);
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
let tot = 0; const J: Record<string, string[]> = {};
for (const cap of caps) {
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA;
  const aa = 0.5 / Math.abs(A[0]);
  const ks = (L: any) => {
    const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= L.b.CTRL_ARC;
    const T: any = L.t.withHome(L.t.buildTables(scene, { aa, kRetry: true }), true);
    const m = new Map<string, string>();
    for (let k = 0; k < T.nK; k++) {
      const key = `j${T.kJ[k]}:${T.kA[k]}/${T.kB[k]}:${T.kExt ? T.kExt[k] : 0}`;
      const cx = T.kCx[k] * A[0] + A[4], cy = T.kCy[k] * A[3] + A[5], rr = T.kR[k] * Math.abs(A[0]); const mx = ((T.kTax[k] + T.kTbx[k]) / 2) * A[0] + A[4] - cx, my = ((T.kTay[k] + T.kTby[k]) / 2) * A[3] + A[5] - cy, ml = Math.hypot(mx, my) || 1; m.set(key + "#" + (m.has(key) ? k : ""), `(${cx.toFixed(0)},${cy.toFixed(0)}) r ${rr.toFixed(1)} mid (${(cx + (mx / ml) * rr).toFixed(0)},${(cy + (my / ml) * rr).toFixed(0)})`);
    }
    return m;
  };
  const ma = ks(LA), mb = ks(LB); const out: string[] = [];
  for (const [k, v] of mb) { if (!ma.has(k)) out.push(`+ ${k} ${v}`); else if (ma.get(k) !== v) out.push(`~ ${k} ${ma.get(k)} -> ${v}`); }
  for (const [k, v] of ma) if (!mb.has(k)) out.push(`- ${k} ${v}`);
  tot += out.length; J[basename(cap)] = out;
  console.log(`${basename(cap)}: ${out.length} differ (before ${ma.size}, after ${mb.size})`);
  for (const l of out) console.log("  " + l);
}
console.log(`total ${tot}`);
if (process.env.KC_JSON) writeFileSync(process.env.KC_JSON, JSON.stringify(J));

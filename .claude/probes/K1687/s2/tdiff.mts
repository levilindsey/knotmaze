// K1687 s2: the gf tables two source trees build for each capture's scene (kRetry + home, as the page builds them),
// compared field by field (typed arrays elementwise, bitwise; numbers exactly). Prints per capture the differing
// fields (count of differing elements) or "identical".   npx tsx tdiff.mts <srcA> <srcB> <capDir>...   (env GF_KRETRY=1)
import { readFileSync } from "node:fs";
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
const same = (x: number, y: number) => x === y || (Number.isNaN(x) && Number.isNaN(y));
for (const cap of caps) {
  const mz = basename(cap);
  const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const aa = 0.5 / Math.abs(A[0]);
  const tab = (L: any) => {
    const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= L.b.CTRL_ARC;
    return L.t.withHome(L.t.buildTables(scene, { aa, kRetry: true }), true);
  };
  const TA: any = tab(LA), TB: any = tab(LB);
  const keys = [...new Set([...Object.keys(TA), ...Object.keys(TB)])].filter((k) => k !== "ms");
  const diffs: string[] = [];
  for (const k of keys) {
    const x = TA[k], y = TB[k];
    if (x === undefined || y === undefined) { diffs.push(`${k}:${x === undefined ? "onlyB" : "onlyA"}`); continue; }
    if (ArrayBuffer.isView(x) || Array.isArray(x)) {
      const xa = x as any, ya = y as any;
      if (xa.length !== ya.length) { diffs.push(`${k}:len ${xa.length}/${ya.length}`); continue; }
      let n = 0; for (let i = 0; i < xa.length; i++) if (typeof xa[i] === "number" ? !same(xa[i], ya[i]) : JSON.stringify(xa[i]) !== JSON.stringify(ya[i])) n++;
      if (n) diffs.push(`${k}:${n}`);
    } else if (typeof x === "number") { if (!same(x, y)) diffs.push(`${k}:${x}/${y}`); }
    else if (x instanceof Map) { if (JSON.stringify([...x]) !== JSON.stringify([...y])) diffs.push(`${k}:map`); }
    else if (JSON.stringify(x) !== JSON.stringify(y)) diffs.push(`${k}:obj`);
  }
  console.log(`${mz}: ${diffs.length ? diffs.join(" ") : "identical"}`);
}

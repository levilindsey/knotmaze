// K1635 s1: the inherited windows' baked rows (gf_inherit.ts gfInheritRows, this tree's src) near device points of a
// capture: per arm whose kept rows come within R px, E, O, U, side, sinX, mc, and per row E's vertex k, its device
// point, wm, then the next two vertices of E past the last row (no entry there: the shader reads -64).
//   npx tsx rows.mts <capDir> x:y [x:y ...] [--r 40]
import { readFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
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
const av = process.argv.slice(2); const cap = av[0];
const RR = av.includes("--r") ? Number(av[av.indexOf("--r") + 1]) : 40;
const pts = av.slice(1).filter((s) => s.includes(":")).map((s) => s.split(":").map(Number));
const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const G = dec(JSON.parse(readFileSync(join(cap, "gw_gf.json"), "utf8")));
const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA;
const vp = join(cap, "gf_b2view.txt");
const v = existsSync(vp) ? readFileSync(vp, "utf8").split("\n")[1].split(",").map(Number) : scene.camera.worldToCss;
const dpr = scene.camera.dpr; const dev = (x: number, y: number) => [dpr * (v[0] * x + v[4]), dpr * (v[3] * y + v[5])];
const T = withHome(buildTables(scene, { aa: 0.5 / Math.abs(A[0]), kRetry: true }), true);
const R: Float64Array = gfInheritRows(T, L.lookGap(G), L.lookFade(G));
console.log("h", T.h, "aa", T.aa, "W", T.W, "zt", T.zt, "gap", L.lookGap(G), "fade", L.lookFade(G));
for (let i = 0; i < R.length; i += 12 + 3 * R[i + 10]) {
  const E = R[i], n = R[i + 10]; const v0 = T.cV0[E];
  const rows: [number, number, number, number][] = [];
  for (let j = 0; j < n; j++) { const k = R[i + 12 + 3 * j], wm = R[i + 13 + 3 * j]; const [x, y] = dev(T.vx[v0 + k], T.vy[v0 + k]); rows.push([k, wm, x, y]); }
  const hit = pts.find(([px, py]) => rows.some(([, , x, y]) => Math.hypot(x - px, y - py) < RR));
  if (!hit) continue;
  console.log(`arm E${E} O${R[i + 1]} U${R[i + 2]} x${R[i + 9]} ${R[i + 7] > 0 ? "R" : "L"} sinX ${R[i + 8].toFixed(3)} mc${R[i + 11]} near ${hit}`);
  console.log("   rows " + rows.map(([k, wm, x, y]) => `k${k} wm${wm.toFixed(3)} (${x.toFixed(0)},${y.toFixed(0)})`).join(" | "));
  const kMax = Math.max(...rows.map((r) => r[0])), kMin = Math.min(...rows.map((r) => r[0]));
  const nb: string[] = [];
  for (const k of [kMin - 1, kMax + 1, kMax + 2]) { if (k < 0 || k >= T.cNV[E]) continue; const [x, y] = dev(T.vx[v0 + k], T.vy[v0 + k]); nb.push(`k${k} (${x.toFixed(0)},${y.toFixed(0)})`); }
  console.log("   no entry: " + nb.join(" | "));
}

// K1632 s1: one device pixel through the CPU mirror: its pieces (chain, s, d/h, z, key, group, ramp, surface) and the
// outcome (ink, label, winning term).   GF_SRC=<tree> npx tsx pix.mts <capDir> px py [px py ...]
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = process.env.GF_SRC ?? resolve(HERE, "../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, withHome } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const { GfEval } = await imp("src/render/gpu_field/eval.ts");
const L = await imp("src/render/gpu_field/gf_look.ts");
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const [capDir, ...pts] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
let G: any = null; try { G = dec(JSON.parse(readFileSync(join(capDir, "gw_gf.json"), "utf8"))); } catch {}
const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa, kRetry: true }), true);
const ev: any = new GfEval(T); if (G) ev.fadeLength = L.lookFade(G);
for (let i = 0; i + 1 < pts.length; i += 2) {
  const px = +pts[i], py = +pts[i + 1];
  const o = ev.eval((px + 0.5 - A[4]) / A[0], (py + 0.5 - A[5]) / A[3]);
  console.log(`(${px},${py}) ink ${o.ink.toFixed(3)} cov ${o.cov.toFixed(2)} label ${o.chain}@${o.s.toFixed(2)} win ${o.winKind}:${o.winA}:${o.winB} nK ${ev.nk}${ev.nk ? " k " + Array.from(ev.kk.slice(0, ev.nk)).join(",") : ""}`);
  for (let j = 0; j < ev.np; j++) if (ev.pd[j] < 2 * T.h) console.log(`   piece c${ev.pc[j]}@${ev.ps[j].toFixed(2)} d ${(ev.pd[j] / T.h).toFixed(3)}h z ${ev.pz[j].toFixed(3)} key ${ev.pkey[j].toFixed(3)} g ${ev.pg[j]} ramp ${ev.pramp[j].toFixed(2)} surf ${ev.psurf[j]} end ${ev.pend[j]}`);
}
console.log(`zt ${T.zt} h ${T.h}`);

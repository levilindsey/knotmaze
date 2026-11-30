// K1632 s1: dump the CPU mirror (GfEval, gfh=1: kRetry + home) over a window of a capture's device pixels: per pixel the
// ink, the label chain and the winning outline term (winKind: 1 side (winA chain, winB side), 2 fillet arc (winA corner),
// 3 cap/end, 4 fillet tangent point, 5 through-pass arc). Prints an ASCII map of the ink and a legend of the terms.
//   GF_SRC=<tree> npx tsx win1.mts <capDir> cx cy half [out.json]
import { readFileSync, writeFileSync } from "node:fs";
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
const [capDir, cxs, cys, hs, outJ] = process.argv.slice(2);
const cx = Math.round(+cxs), cy = Math.round(+cys), half = +hs;
const scene = dec(JSON.parse(readFileSync(join(capDir, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const A = JSON.parse(readFileSync(join(capDir, "sites_gf.json"), "utf8")).toDevA;
let G: any = null; try { G = dec(JSON.parse(readFileSync(join(capDir, "gw_gf.json"), "utf8"))); } catch {}
const aa = 0.5 / Math.abs(A[0]);
const T = withHome(buildTables(scene, { aa, kRetry: true }), true);
const ev: any = new GfEval(T); if (G) ev.fadeLength = L.lookFade(G);
const wx = (px: number) => (px + 0.5 - A[4]) / A[0], wy = (py: number) => (py + 0.5 - A[5]) / A[3];
const terms = new Map<string, string>(); const rows: string[] = []; const cells: any[] = [];
const SYM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
for (let py = cy - half; py <= cy + half; py++) {
  let r = "";
  for (let px = cx - half; px <= cx + half; px++) {
    const o = ev.eval(wx(px), wy(py));
    const key = `${o.winKind}:${o.winA}:${o.winB}`;
    if (o.ink > 0.25) { if (!terms.has(key)) terms.set(key, SYM[terms.size % SYM.length]); r += terms.get(key); } else r += o.cov > 0.5 ? "." : " ";
    cells.push({ px, py, ink: +o.ink.toFixed(3), cov: +o.cov.toFixed(3), chain: o.chain, s: +o.s.toFixed(3), wk: o.winKind, wa: o.winA, wb: o.winB });
  }
  rows.push(r);
}
console.log(`h ${T.h} W ${T.W} aa ${T.aa} scale ${A[0]}  window (${cx - half}..${cx + half}, ${cy - half}..${cy + half})`);
if (half <= 30) for (const r of rows) console.log(r);
for (const [k, s] of terms) console.log(s, "kind:chainOrCorner:side", k, cells.filter((c) => `${c.wk}:${c.wa}:${c.wb}` === k && c.ink > 0.25).length, "px");
if (outJ) writeFileSync(outJ, JSON.stringify({ cx, cy, half, cells }));

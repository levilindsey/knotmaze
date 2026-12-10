// K1762 s1: an ASCII map of the mirror's winning outline term over a device-px box (ink > 0.5 only; '.' = no ink).
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs winmap.mts <capDir>/<name> x0 y0 x1 y1 [step=3]
// Each distinct winKind:winA:winB gets a letter; the legend follows. HOME_ON / GF_KRETRY as the page. UP=k scales px.
import { readFileSync } from "node:fs";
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
const [base, ...r] = process.argv.slice(2);
const [x0, y0, x1, y1] = r.slice(0, 4).map(Number); const st = +(r[4] ?? 3);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const UP = +(process.env.UP ?? 1); const A = cap.toDevA.map((v: number) => v * UP); const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength);
const keys = new Map<string, string>(); const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const lines: string[] = [];
for (let y = y0; y < y1; y += st) {
  let s = "";
  for (let x = x0; x < x1; x += st) {
    const o = ev.eval((x + 0.5 - A[4]) / A[0], (y + 0.5 - A[5]) / A[3]);
    if (!(o.ink > 0.5)) { s += "."; continue; }
    const k = `${o.winKind}:${o.winA}:${o.winB}`;
    if (!keys.has(k)) keys.set(k, L[keys.size % L.length]);
    s += keys.get(k);
  }
  lines.push(`${String(y).padStart(5)} ${s}`);
}
console.log(`x ${x0}..${x1} step ${st}`);
for (const l of lines) console.log(l);
console.log([...keys].map(([k, c]) => `${c}=${k}`).join(" "));

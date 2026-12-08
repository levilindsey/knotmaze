// K1646 s1: the mirror's ink over a box of capture px, as raw float32 (row-major) for mirpng.py.
//   npx tsx mirimg.mts <src abs> <capDir> x0 y0 w h <out.bin>     env DROPK=k1,k2 disables corners
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const [src, cap, x0s, y0s, ws, hs, out] = process.argv.slice(2); const X0 = +x0s, Y0 = +y0s, W = +ws, H = +hs;
const t = await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href);
const b = await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href);
const e = await import(pathToFileURL(join(src, "src/render/gpu_field/eval.ts")).href);
const dec = (v: any): any => {
  if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)]));
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; }
  return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v;
};
const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= b.CTRL_ARC;
const T: any = t.withHome(t.buildTables(scene, { aa: 0.5 / sc, kRetry: true }), true);
for (const ks of (process.env.DROPK ?? "").split(",").filter(Boolean)) { const k = +ks; T.kR[k] = 1e9; T.kRmax[k] = 0; T.kTax[k] = T.kTay[k] = T.kTbx[k] = T.kTby[k] = 1e9; T.kCx[k] = T.kCy[k] = 1e9; }
const E = new e.GfEval(T);
const buf = new Float32Array(W * H);
for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
  const wx = (X0 + px + 0.5 - A[4]) / A[0], wy = (Y0 + py + 0.5 - A[5]) / A[3];
  const p = E.eval(wx, wy); buf[py * W + px] = Math.max(0, Math.min(1, p.ink));
}
writeFileSync(out, Buffer.from(buf.buffer));
if (e.CAP_DBG) {
  const D = (e.CAP_DBG as number[][]).filter((r) => r[3] > T.W); const sbs = D.map((r) => r[2]).sort((a, b) => a - b);
  const q = (f: number) => sbs.length ? sbs[Math.min(sbs.length - 1, Math.floor(f * sbs.length))].toFixed(3) : "-";
  console.log(`cap px ${e.CAP_DBG.length}, past W ${D.length}, sin b min ${q(0)} p10 ${q(0.1)} p50 ${q(0.5)} p90 ${q(0.9)} max ${q(1)}`);
  writeFileSync(out + ".cap.txt", (e.CAP_DBG as number[][]).map((r) => [r[0] * A[0] + A[4], r[1] * A[3] + A[5], r[2], r[3] / T.W, r[4] * sc, r[5] * sc].map((v) => v.toFixed(3)).join(" ")).join("\n"));
  for (const r of D.slice(0, 400).filter((_, i) => i % 40 === 0)) console.log(`  dev (${(r[0] * A[0] + A[4]).toFixed(1)},${(r[1] * A[3] + A[5]).toFixed(1)}) sb ${r[2].toFixed(3)} r/W ${(r[3] / T.W).toFixed(2)}`);
}
console.log(`h ${T.h * sc} px, aa ${0.5}, wrote ${out}`);

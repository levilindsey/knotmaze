// K1729 s1: the CPU mirror over a device-px box, binary out, for spur hunting (scan.py reads it).
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs scan.mts <capDir>/<name> x0 y0 x1 y1 <out.bin>
// Per px (row-major, x1/y1 exclusive): f32 ink, f32 depth (max over the winning piece's surface of h - d, world units;
// -1 when no term won), u8 winKind. Header: 5 int32 (x0, y0, w, h, 0) then f32 h, W, aa, scale.
// GF_SRC=<tree> picks the source tree (default this worktree); UP=k scales the device px grid.
import { readFileSync, writeFileSync } from "node:fs";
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
const [base, ...rest] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const UP = Number(process.env.UP ?? 1); // UP=k: scan at k x the capture's device px (a dsf2 capture scanned at dsf8)
const A = cap.toDevA.map((v: number) => v * UP);
const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength);
const [x0, y0, x1, y1] = rest.slice(0, 4).map(Number); const out = rest[4];
const w = x1 - x0, hh = y1 - y0; const n = w * hh;
const ink = new Float32Array(n), dep = new Float32Array(n), wk = new Uint8Array(n);
for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  const o = ev.eval((x + 0.5 - A[4]) / A[0], (y + 0.5 - A[5]) / A[3]); const i = (y - y0) * w + (x - x0);
  ink[i] = o.ink; wk[i] = o.winKind;
  let d = -1;
  if ((o.winKind === 1 || o.winKind === 3) && o.winA >= 0) { // winA is a chain only for sides and caps
    // the winning chain's nearest piece names the surface; depth = deepest of that surface's pieces here
    let bj = -1; for (let j = 0; j < ev.np; j++) if (ev.pc[j] === o.winA && (bj < 0 || ev.pd[j] < ev.pd[bj])) bj = j;
    if (bj >= 0) { const S = ev.psurf[bj]; for (let j = 0; j < ev.np; j++) if (ev.psurf[j] === S) d = Math.max(d, T.h - ev.pd[j]); }
  }
  dep[i] = d;
}
const hdr = new Int32Array([x0, y0, w, hh, 0]); const hf = new Float32Array([T.h, T.W, aa, A[0]]);
writeFileSync(out, Buffer.concat([Buffer.from(hdr.buffer), Buffer.from(hf.buffer), Buffer.from(ink.buffer), Buffer.from(dep.buffer), Buffer.from(wk.buffer)]));
console.log(`scan ${w}x${hh} -> ${out} h ${T.h} W ${T.W} aa ${aa}`);

import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)); const SRC = resolve(HERE, "../../../..");
const imp = (p: string) => import(pathToFileURL(join(SRC, p)).href);
const { buildTables, cutChains } = await imp("src/render/gpu_field/tables.ts");
const { CTRL_ARC } = await imp("src/render/gpu_field/gf_build.ts");
const dec = (v: any): any => { if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); } if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)])); if (Array.isArray(v)) return v.map(dec); if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; } return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v; };
const base = process.argv[2]; const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8")); const aa = 0.5 / Math.abs(cap.toDevA[0]);
const ts: number[] = []; let T: any;
for (let r = 0; r < 6; r++) { const t0 = performance.now(); T = buildTables(scene, { aa }); ts.push(+(performance.now() - t0).toFixed(1)); }
const cs: number[] = [];
for (let r = 0; r < 10; r++) { const t0 = performance.now(); cutChains(T.h, T.aa, T.kCx, T.kCy, T.kR, T.kThru, T.kTight, T.kEax, T.kEay, T.kEbx, T.kEby, T.kCa, T.kCb, T, T, T.vx, T.vy); cs.push(+(performance.now() - t0).toFixed(2)); }
console.log(JSON.stringify({ nCh: T.nCh, nV: T.nV, nK: T.kR.length, tables: ts, cut: cs, ms: T.ms }));

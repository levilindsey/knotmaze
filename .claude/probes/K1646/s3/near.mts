import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
const [src, cap, X, Y] = process.argv.slice(2);
const t = await import(pathToFileURL(join(src, "src/render/gpu_field/tables.ts")).href);
const b = await import(pathToFileURL(join(src, "src/render/gpu_field/gf_build.ts")).href);
const dec = (v: any): any => { if (v && typeof v === "object" && v.__t) { const C = (globalThis as any)[v.__t]; return C.from(v.v.map((x: any) => (x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x === "NaN" ? NaN : x))); }
  if (v && typeof v === "object" && v.__m) return new Map(v.__m.map(([k, x]: any) => [k, dec(x)])); if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = dec(x); return o; } return v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : v; };
const A = JSON.parse(readFileSync(join(cap, "sites_gf.json"), "utf8")).toDevA; const sc = Math.abs(A[0]);
const scene = dec(JSON.parse(readFileSync(join(cap, "scene_gf.json"), "utf8"))); scene.look.ctrlArc ??= b.CTRL_ARC;
const T: any = t.buildTables(scene, { aa: 0.5 / sc, kRetry: true });
const dx = (x: number) => x * A[0] + A[4], dy = (y: number) => y * A[3] + A[5];
const TT: any = t.withHome(T, true); for (let k = 0; k < TT.nK; k++) { const px = dx(TT.kCx[k]), py = dy(TT.kCy[k]); if (Math.hypot(px - +X, py - +Y) < 40) console.log("K", k, "c", px.toFixed(1), py.toFixed(1), "r px", (TT.kR[k] * sc).toFixed(2), "J", TT.kJ[k], "A", TT.kA[k], "B", TT.kB[k], "theta", TT.kTheta?.[k]?.toFixed?.(3), "thru", TT.kThru[k], "far", TT.kFar?.[k], "tight", TT.kTight?.[k], "Ta", dx(TT.kTax[k]).toFixed(1), dy(TT.kTay[k]).toFixed(1), "Tb", dx(TT.kTbx[k]).toFixed(1), dy(TT.kTby[k]).toFixed(1)); }
if (process.env.CH) for (let c = 0; c < T.nC; c++) { const v0 = T.cV0[c], n = T.cNV[c];
  for (let i = 0; i < n; i++) { const px = dx(T.vx[v0 + i]), py = dy(T.vy[v0 + i]); if (Math.hypot(px - +X, py - +Y) < 25) {
    const ang = (j: number) => Math.atan2(T.vy[v0 + j + 1] - T.vy[v0 + j], T.vx[v0 + j + 1] - T.vx[v0 + j]) * 180 / Math.PI;
    console.log("c", c, "i", i, "/", n, "px", px.toFixed(1), py.toFixed(1), "seg ang", i + 1 < n ? ang(i).toFixed(1) : "-", "seglen px", i + 1 < n ? (Math.hypot(T.vx[v0 + i + 1] - T.vx[v0 + i], T.vy[v0 + i + 1] - T.vy[v0 + i]) * sc).toFixed(2) : "-"); } } }

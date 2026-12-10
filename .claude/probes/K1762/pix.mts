// K1729 s1: device pixels through the CPU mirror (eval.ts GfEval, gf_glsl.ts's field): ink, coverage and the winning
// outline term (winKind 1 side winA chain winB +-1, 2 fillet arc winA corner, 3 cap/end, 4 fillet tangent point, 5 pass arc).
// From K1632's pix.mts, home OFF (the default, no gfh=1). Needs cap.mjs SCENE=1 outputs (<name>_scene.json, <name>.json toDevA).
//   node --experimental-transform-types --no-warnings --import ./ts_hook.mjs pix.mts <capDir>/<name> pt px py [px py ...]
//   ... pix.mts <capDir>/<name> map x0 y0 x1 y1 <out.json>      (device px, x1/y1 exclusive)
// GF_SRC=<tree> picks the source tree (default this worktree).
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
const [base, mode, ...rest] = process.argv.slice(2);
const scene = dec(JSON.parse(readFileSync(`${base}_scene.json`, "utf8"))); scene.look.ctrlArc ??= CTRL_ARC;
const cap = JSON.parse(readFileSync(`${base}.json`, "utf8"));
const A = cap.toDevA;
const aa = 0.5 / Math.abs(A[0]);
const T: any = withHome(buildTables(scene, { aa }), process.env.HOME_ON === "1");
const ev: any = new GfEval(T); ev.fadeLength = Math.max(0, cap.fadeLength);
const at = (px: number, py: number) => ev.eval((px + 0.5 - A[4]) / A[0], (py + 0.5 - A[5]) / A[3]);
if (mode === "pt") {
  for (let i = 0; i + 1 < rest.length; i += 2) {
    const px = +rest[i], py = +rest[i + 1]; const o = at(px, py);
    console.log(`(${px},${py}) ink ${o.ink.toFixed(3)} cov ${o.cov.toFixed(2)} label ${o.chain}@${o.s.toFixed(2)} win ${o.winKind}:${o.winA}:${o.winB} nK ${ev.nk}${ev.nk ? " k " + Array.from(ev.kk.slice(0, ev.nk)).join(",") : ""}`);
    for (let j = 0; j < ev.np; j++) if (ev.pd[j] < 2 * T.h) console.log(`   piece c${ev.pc[j]}@${ev.ps[j].toFixed(2)} d ${(ev.pd[j] / T.h).toFixed(3)}h z ${ev.pz[j].toFixed(3)} key ${ev.pkey[j].toFixed(3)} g ${ev.pg[j]} ramp ${ev.pramp[j].toFixed(3)}`);
  }
  console.log(`zt ${T.zt} h ${T.h} aa ${aa}`);
} else if (mode === "map") {
  const [x0, y0, x1, y1] = rest.slice(0, 4).map(Number); const out = rest[4];
  const w = x1 - x0, hh = y1 - y0; const ink: number[] = [], cov: number[] = [], wk: number[] = [], wa: number[] = [], wb: number[] = [], ch: number[] = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = at(x, y); ink.push(+o.ink.toFixed(3)); cov.push(+o.cov.toFixed(3)); wk.push(o.winKind); wa.push(o.winA); wb.push(o.winB); ch.push(o.chain); }
  writeFileSync(out, JSON.stringify({ x0, y0, w, h: hh, ink, cov, wk, wa, wb, ch }));
  const tally = new Map<string, number>(); ink.forEach((v, i) => { if (v > 0.5) { const k = `${wk[i]}:${wa[i]}:${wb[i]}`; tally.set(k, (tally.get(k) ?? 0) + 1); } });
  console.log(`map ${w}x${hh} -> ${out}; ink>0.5 terms: ${[...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k}=${n}`).join(" ")}`);
} else if (mode === "png") {
  // K1762: ... pix.mts <capDir>/<name> png cx cy half S <out.png>: the mirror's ink (dark) over coverage (light grey) x S,
  // beside the same crop coloured by winKind (1 side blue/cyan by winB, 2 fillet arc red, 3 cap green, 4 tangent pt
  // orange, 5 pass arc magenta), ink shading the colour.
  const { encodePNG } = await import(pathToFileURL(join(HERE, "png.mjs")).href);
  const [cx, cy, R, S] = rest.slice(0, 4).map(Number); const out = rest[4];
  const cw = 2 * R * S, W2 = 2 * cw + 6; const buf = Buffer.alloc(W2 * cw * 3, 128);
  const col: Record<number, number[]> = { 0: [255, 255, 255], 2: [230, 40, 40], 3: [40, 180, 40], 4: [255, 150, 0], 5: [200, 0, 200] };
  const tally = new Map<string, number>();
  for (let y = 0; y < 2 * R; y++) for (let x = 0; x < 2 * R; x++) {
    const o = at(cx - R + x, cy - R + y);
    const g = Math.round(255 * (1 - o.ink) * (1 - 0.15 * o.cov));
    const c = o.winKind === 1 ? (o.winB > 0 ? [30, 90, 255] : [0, 200, 220]) : (col[o.winKind] ?? [0, 0, 0]);
    if (o.ink > 0.5) { const k = `${o.winKind}:${o.winA}:${o.winB}`; tally.set(k, (tally.get(k) ?? 0) + 1); }
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
      const a = ((y * S + yy) * W2 + x * S + xx) * 3; buf[a] = g; buf[a + 1] = g; buf[a + 2] = g;
      const b = a + (cw + 6) * 3; const t = o.ink; for (let k = 0; k < 3; k++) buf[b + k] = Math.round(255 * (1 - t) + c[k] * t);
    }
  }
  writeFileSync(out, encodePNG({ W: W2, H: cw, data: buf }));
  console.log(`png ${out}; ink>0.5 terms: ${[...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k}=${n}`).join(" ")}`);
}

// K1805 s5b probe: one pixel's packed lanes on two captures beside GfEval's (float64) state there: the scan's pieces
// (chain, s, distance, key, member group, ramp), the ramping pieces, every configuration's weight and label, and the
// result. Answers "which backend's label decision is the reference's" for half.w and o0 differences.
//   node pix.mjs <runDir> <bundle.mjs> <scene_pose> <tagA> <tagB> <tablesTag> <x,y> [<x,y> ...]
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [, , runDir, bundle, sp, tA, tB, tTag, ...pts] = process.argv;
const { GfEval } = await import(pathToFileURL(bundle).href);
const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
const meta = JSON.parse(readFileSync(join(runDir, `${sp}_${tTag}_tables.json`), "utf8"));
const raw = gunzipSync(readFileSync(join(runDir, `${sp}_${tTag}_tables.bin.gz`)));
const T = {};
for (const [k, v] of Object.entries(meta.keys)) {
  if (v.t) { const C = globalThis[v.t]; const nb = v.n * C.BYTES_PER_ELEMENT; const ab = new ArrayBuffer(nb); new Uint8Array(ab).set(raw.subarray(v.off, v.off + nb)); T[k] = new C(ab); }
  else if ("num" in v) T[k] = Number(v.num); else if ("v" in v) T[k] = v.v;
}
const load = (tag, role) => {
  const j = JSON.parse(readFileSync(join(runDir, `${sp}_${tag}.json`), "utf8"));
  const m = j.files[role];
  const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_${role}.u32.gz`)));
  const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const at = m.rows === "bottom-up" ? (x, y) => ((m.h - 1 - y) * m.w + x) * 4 : (x, y) => (y * m.w + x) * 4;
  return (x, y) => [...d.subarray(at(x, y), at(x, y) + 4)];
};
const H = { a: load(tA, "half"), b: load(tB, "half") }, O = { a: load(tA, "out"), b: load(tB, "out") }, C = { a: load(tA, "cj"), b: load(tB, "cj") };
const hw = (w) => (w === 0xffffffff ? "clear" : `kind ${w & 3} lkJb ${((w >>> 2) & 7) - 1} ha ${(w >>> 5) & 1} idx ${w >>> 6}`);
const bytes = (u) => [0, 8, 16, 24].map((k) => (u >>> k) & 255).join(",");
const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength);
const A = meta.A;
for (const p of pts) {
  const [x, y] = p.split(",").map(Number);
  console.log(`=== ${sp} (${x},${y})`);
  for (const k of ["a", "b"]) {
    const h = H[k](x, y), o = O[k](x, y), c = C[k](x, y);
    console.log(`  ${k === "a" ? tA : tB}: half ink ${asF(h[0]).toPrecision(7)} cov ${asF(h[1]).toPrecision(7)} z ${asF(h[2]).toPrecision(7)} w [${hw(h[3])}]; out o0 ${bytes(o[0])} o1 ${bytes(o[1])} o2 ${bytes(o[2])} oSh ${bytes(o[3])}; cj M ${asF(c[0]).toPrecision(6)} ${asF(c[1]).toPrecision(6)} ${asF(c[2]).toPrecision(6)} w ${(c[3] >>> 0).toString(16)}`);
  }
  const wx = (x + 0.5 - A[4]) / A[0], wy = (y + 0.5 - A[5]) / A[3];
  const o = ev.eval(wx, wy);
  console.log(`  f64: ink ${o.ink.toPrecision(7)} cov ${o.cov.toPrecision(7)} chain(lab) ${o.chain} s ${o.s?.toPrecision?.(6)} win ${o.winKind}/${o.winA}/${o.winB}; np ${ev.np} nk ${ev.nk}`);
  for (let j = 0; j < ev.np; j++) console.log(`    piece ${j}: chain ${ev.pc[j]} s ${ev.ps[j]?.toPrecision?.(6)} d ${ev.pd[j].toPrecision(7)} (h - d ${((T.h - ev.pd[j]) / T.aa).toFixed(4)} aa) key ${ev.pkey[j].toPrecision(9)} z ${ev.pz[j].toPrecision(7)} group ${ev.pg[j]} ramp ${ev.pramp[j].toPrecision(9)} (ramp - 0.5 = ${(ev.pramp[j] - 0.5).toExponential(3)})`);
  for (let k = 0; k < ev.nk; k++) console.log(`    corner ${k}: k ${ev.kk[k]} rho ${ev.krho[k].toPrecision(7)} in ${ev.kIn[k]} sec ${ev.kSec[k]}`);
}

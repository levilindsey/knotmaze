// K1805 s5b probe: the border's ink profile across a thread, lane vs GfEval, at pixels with ONE piece in reach.
// Bins D = h - d (d: the pixel centre's distance to the piece's centreline, eval's own pd) in steps of aa / 2 and prints
// the mean lane ink and mean f64 ink per bin, plus each bin's 1 - ss(W - aa, W + aa, D) * ss(-aa, aa, D) prediction.
//   node profile.mjs <runDir> <bundle.mjs> <scene_pose> <tag> <tablesTag> [N=20000] [dx dy]
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [, , runDir, bundle, sp, tag, tTag, NN = "20000", DX = "0.5", DY = "0.5"] = process.argv;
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
const j = JSON.parse(readFileSync(join(runDir, `${sp}_${tag}.json`), "utf8"));
const m = j.files.half;
const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_half.u32.gz`)));
const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
const at = m.rows === "bottom-up" ? (x, y) => ((m.h - 1 - y) * m.w + x) * 4 : (x, y) => (y * m.w + x) * 4;
if (process.env.WAA) T.W = T.W - Number(process.env.WAA) * T.aa;
const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength);
const A = meta.A, aa = T.aa, W = T.W, h = T.h;
const sc = j.scissor ?? m.scissor ?? null;
let rnd = 12345; const R = () => ((rnd = (rnd * 1103515245 + 12345) >>> 0) / 4294967296);
const bins = new Map(); const pairs = [];
let n = 0, tries = 0;
while (n < +NN && tries < 50 * +NN) {
  tries++;
  const x = Math.floor(R() * m.w), y = Math.floor(R() * m.h), q = at(x, y);
  if (d[q + 3] === 0xffffffff) continue;
  const o = ev.eval((x + +DX - A[4]) / A[0], (y + +DY - A[5]) / A[3]);
  if (ev.np !== 1 || ev.nk !== 0 || o.winKind !== 1) continue;
  const D = h - ev.pd[0], k = Math.round(D / (aa / 2));
  if (process.env.PAIRS && D > 8 * aa && D < 12.5 * aa) pairs.push([D / aa, asF(d[q]), o.ink]);
  const e = bins.get(k) ?? { n: 0, lane: 0, f: 0 }; e.n++; e.lane += asF(d[q]); e.f += o.ink; bins.set(k, e); n++;
}
const ss = (a, b2, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b2 - a))); return t * t * (3 - 2 * t); };
console.log(`${sp} ${tag}: ${n} single-piece pixels (offset ${DX},${DY}); h ${h} W ${W} aa ${aa}; D = h - d in aa`);
console.log("D/aa\tn\tlane\tf64\tpred");
for (const k of [...bins.keys()].sort((a, c) => a - c)) {
  const e = bins.get(k), D = k * aa / 2;
  if (D < -3 * aa || D > W + 3 * aa) continue;
  console.log([(k / 2).toFixed(1), e.n, (e.lane / e.n).toFixed(4), (e.f / e.n).toFixed(4), ((1 - ss(W - aa, W + aa, D)) * ss(-aa, aa, D)).toFixed(4)].join("\t"));
}

if (process.env.PAIRS) { pairs.sort((a, c) => a[0] - c[0]); const st = Math.max(1, Math.floor(pairs.length / 60)); for (let i = 0; i < pairs.length; i += st) console.log('P', pairs[i][0].toFixed(3), pairs[i][1].toFixed(4), pairs[i][2].toFixed(4)); }

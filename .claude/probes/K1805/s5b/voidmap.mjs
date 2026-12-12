// K1805 s5b probe: where GfEval (float64) misses a capture's half.x (ink). Evaluates every pixel of a window and
// writes a picture: left the lane's ink, middle f64's ink, right the difference (red = lane < f64, blue = lane > f64).
//   node voidmap.mjs <runDir> <bundle.mjs> <scene_pose> <tag> <tablesTag> <x0> <y0> <w> <h> <out.png> [dx dy]
// dx, dy: a sub-pixel offset added to the pixel centre (default 0.5 0.5) to test the sampling.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { encodePNG } from "../../diag1206/pulses/png.mjs";

const [, , runDir, bundle, sp, tag, tTag, X0, Y0, WW, HH, outPng, DX = "0.5", DY = "0.5"] = process.argv;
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
const ev = new GfEval(T); ev.fadeLength = Math.max(0, meta.fadeLength);
const A = meta.A, x0 = +X0, y0 = +Y0, w = +WW, h = +HH, Z = Math.max(1, Math.floor(256 / Math.max(w, h)));
const img = Buffer.alloc((w * Z * 3 + 8) * h * Z * 3, 255), IW = w * Z * 3 + 8;
let n = 0, lo = 0, hi = 0;
const rows = [];
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const px = x0 + x, py = y0 + y, q = at(px, py);
  const wv = d[q + 3];
  const li = wv === 0xffffffff ? 0 : asF(d[q]);
  const o = ev.eval((px + +DX - A[4]) / A[0], (py + +DY - A[5]) / A[3]);
  const e = li - o.ink;
  if (wv !== 0xffffffff && (li > 0.01 || o.ink > 0.01)) { n++; if (e < -0.01) lo++; if (e > 0.01) hi++; }
  if ((process.env.ALL || Math.abs(e) > 0.01) && rows.length < 4000) rows.push([px, py, li.toFixed(4), o.ink.toFixed(4), (wv >>> 0).toString(16), `kind${wv & 3}`, `win${o.winKind}/${o.winA}/${o.winB}`, `chain${o.chain}`].join("\t"));
  const put = (col, r, g, bb) => { for (let yy = 0; yy < Z; yy++) for (let xx = 0; xx < Z; xx++) { const p = ((y * Z + yy) * IW + col * (w * Z + 4) + x * Z + xx) * 3; img[p] = r; img[p + 1] = g; img[p + 2] = bb; } };
  const g1 = 255 - Math.round(255 * Math.min(1, li)), g2 = 255 - Math.round(255 * Math.min(1, o.ink));
  put(0, g1, g1, g1); put(1, g2, g2, g2);
  const s = Math.min(255, Math.round(Math.abs(e) * 255 * 2));
  if (Math.abs(e) <= 0.01) put(2, 40, 40, 40); else if (e < 0) put(2, 60 + Math.min(195, s), 0, 0); else put(2, 0, 0, 60 + Math.min(195, s));
}
writeFileSync(outPng, encodePNG({ W: IW, H: h * Z, data: img }));
writeFileSync(outPng.replace(/\.png$/, ".tsv"), "x\ty\tlane\tf64\thalf.w\tkind\twin\tchain\n" + rows.join("\n") + "\n");
console.log(`${sp} ${tag} [${x0},${y0} ${w}x${h}] offset ${DX},${DY}: inked ${n}, lane < f64 - 0.01: ${lo}, lane > f64 + 0.01: ${hi}`);

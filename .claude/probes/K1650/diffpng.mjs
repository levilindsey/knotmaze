// K1650 s1: where two exact.mjs captures differ. node diffpng.mjs <a.rgba> <b.rgba> <outPrefix> [w=1600] [h=900]
// writes <outPrefix>_a.png, _b.png (top-down), _mask.png (white = differs), prints the bbox and a delta histogram.
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
const [, , fa, fb, pre, W0, H0] = process.argv;
const W = +(W0 ?? 1600), H = +(H0 ?? 900);
const a = readFileSync(fa), b = readFileSync(fb);
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(rgba, w, h, file) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
const flip = (src) => { const o = Buffer.alloc(src.length); for (let y = 0; y < H; y++) src.copy(o, (H - 1 - y) * W * 4, y * W * 4, (y + 1) * W * 4); for (let i = 3; i < o.length; i += 4) o[i] = 255; return o; };
const A = flip(a), B = flip(b), M = Buffer.alloc(A.length);
let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0; const hist = new Map();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4; let d = 0;
  for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(A[i + c] - B[i + c]));
  M[i + 3] = 255;
  if (d) { n++; M[i] = M[i + 1] = M[i + 2] = 255; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; const k = d <= 1 ? "1" : d <= 4 ? "2-4" : d <= 16 ? "5-16" : d <= 64 ? "17-64" : "65+"; hist.set(k, (hist.get(k) ?? 0) + 1); }
}
console.log(`differ ${n} px, bbox x ${x0}-${x1} y ${y0}-${y1} (top-down), hist ${JSON.stringify(Object.fromEntries(hist))}`);
png(A, W, H, `${pre}_a.png`); png(B, W, H, `${pre}_b.png`); png(M, W, H, `${pre}_mask.png`);

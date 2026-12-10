// K1745 a0: where two shots differ. node bbox.mjs <a.png> <b.png> [crop.png]
// prints the bounding box of the differing pixels, their count, and the mean colour of each shot inside the box;
// with a third path, writes the box from both shots side by side (a then b) as a PNG.
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [, , fa, fb, out] = process.argv;
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
  const i = y * a.W + x; let d = 0;
  for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
  if (d > 0) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
}
console.log(`size ${a.W}x${a.H} diff px ${n} box x ${x0}..${x1} y ${y0}..${y1}`);
if (n === 0) process.exit(0);
const mean = (p) => { const s = [0, 0, 0]; let k = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * p.W + x; for (let c = 0; c < 3; c++) s[c] += p.data[i * p.ch + c]; k++; } return s.map((v) => (v / k).toFixed(1)).join(","); };
console.log(`mean a ${mean(a)} b ${mean(b)}`);
if (out) {
  const w = x1 - x0 + 1, h = y1 - y0 + 1, W = 2 * w + 4;
  const raw = Buffer.alloc((W * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const src = x < w ? a : x >= w + 4 ? b : null, sx = x < w ? x : x - w - 4;
      for (let c = 0; c < 3; c++) raw[y * (W * 3 + 1) + 1 + x * 3 + c] = src ? src.data[((y0 + y) * src.W + x0 + sx) * src.ch + c] : 255;
    }
  }
  const crc = (buf) => { let c = ~0; for (const v of buf) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
  console.log(`wrote ${out} ${W}x${h}`);
}

// K1456 S16: where two PNGs differ: 64 px cells ranked by px over 24; with OUT, a side-by-side crop (a | b | diff x4) of the top cell, 3x3 cells.
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG } from "../../diag1206/pulses/png.mjs";
const [, , fa, fb, out] = process.argv;
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
const C = 64, cells = new Map();
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
  const i = (y * a.W + x) * a.ch; let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i + c] - b.data[i + c]));
  if (m > 24) { const k = `${(x / C) | 0},${(y / C) | 0}`; cells.set(k, (cells.get(k) ?? 0) + 1); }
}
const top = [...cells.entries()].sort((p, q) => q[1] - p[1]);
console.log(`cells ${top.length}: ` + top.slice(0, 12).map(([k, n]) => `(${k.split(",").map((v) => v * C).join(",")}) ${n}`).join("  "));
if (out && top.length) {
  const [cx, cy] = top[0][0].split(",").map(Number); const x0 = Math.max(0, (cx - 1) * C), y0 = Math.max(0, (cy - 1) * C), w = 3 * C, h = 3 * C;
  const W = w * 3, data = Buffer.alloc(W * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const si = ((y0 + y) * a.W + x0 + x) * a.ch;
    for (let c = 0; c < 3; c++) { data[(y * W + x) * 3 + c] = a.data[si + c]; data[(y * W + w + x) * 3 + c] = b.data[si + c]; }
    for (let c = 0; c < 3; c++) data[(y * W + 2 * w + x) * 3 + c] = Math.min(255, 4 * Math.abs(a.data[si + c] - b.data[si + c]));
  }
  writeFileSync(out, encodePNG({ W, H: h, data }));
  console.log(`crop at ${x0},${y0}`);
}



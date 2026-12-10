// K1456 S16: a zoomed crop (a | b | diff x4) of two PNGs at x0,y0 (size N, scale Z): node zoom16.mjs a b out x0 y0 N Z
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG } from "../../diag1206/pulses/png.mjs";
const [, , fa, fb, out, sx, sy, sn, sz] = process.argv;
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
const x0 = +sx, y0 = +sy, N = +sn, Z = +sz, w = N * Z, W = w * 3, data = Buffer.alloc(W * w * 3);
for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
  const si = ((y0 + ((y / Z) | 0)) * a.W + x0 + ((x / Z) | 0)) * a.ch;
  for (let c = 0; c < 3; c++) {
    data[(y * W + x) * 3 + c] = a.data[si + c]; data[(y * W + w + x) * 3 + c] = b.data[si + c];
    data[(y * W + 2 * w + x) * 3 + c] = Math.min(255, 4 * Math.abs(a.data[si + c] - b.data[si + c]));
  }
}
writeFileSync(out, encodePNG({ W, H: w, data }));

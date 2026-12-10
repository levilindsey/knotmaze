// K1456 S10: crops of one box from several stills, side by side (4 px grey gutter), to view a differing region.
//   node crop10.mjs <out.png> <x0> <y0> <x1> <y1> <still.png>...
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG, toRGB } from "../../diag1206/pulses/png.mjs";

const [out, a, b, c, d, ...files] = process.argv.slice(2);
const [x0, y0, x1, y1] = [a, b, c, d].map(Number);
const w = x1 - x0 + 1, h = y1 - y0 + 1, G = 4;
const W = files.length * w + (files.length - 1) * G;
const px = new Uint8Array(W * h * 3).fill(128);
files.forEach((f, k) => {
  const im = toRGB(decodePNG(readFileSync(f)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((y0 + y) * im.W + (x0 + x)) * 3, t = (y * W + k * (w + G) + x) * 3;
    px[t] = im.data[s]; px[t + 1] = im.data[s + 1]; px[t + 2] = im.data[s + 2];
  }
});
writeFileSync(out, encodePNG({ W, H: h, data: Buffer.from(px) }));
console.log(`${out}: ${files.length} crops of ${w}x${h}`);

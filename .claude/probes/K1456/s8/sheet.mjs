// K1456 S8: a contact sheet of capture frames, to view many at once.
//   node sheet.mjs <out.png> <cols> <frame.png>...   (frames in reading order, left to right; a 4 px grey gutter)
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG, toRGB } from "../../diag1206/pulses/png.mjs";

const [out, colsArg, ...files] = process.argv.slice(2);
const cols = +colsArg;
const imgs = files.map((f) => toRGB(decodePNG(readFileSync(f))));
const w = Math.max(...imgs.map((i) => i.W)), h = Math.max(...imgs.map((i) => i.H)), g = 4;
const rows = Math.ceil(imgs.length / cols);
const W = cols * w + (cols + 1) * g, H = rows * h + (rows + 1) * g;
const px = Buffer.alloc(W * H * 3, 128);
imgs.forEach((im, k) => {
  const ox = g + (k % cols) * (w + g), oy = g + Math.floor(k / cols) * (h + g);
  for (let y = 0; y < im.H; y++) im.data.copy(px, ((oy + y) * W + ox) * 3, y * im.W * 3, (y + 1) * im.W * 3);
});
writeFileSync(out, encodePNG({ W, H, data: px }));
console.log(`${out} ${W}x${H} ${imgs.length} frames`);

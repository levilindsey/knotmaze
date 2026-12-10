// Crop + nearest-neighbor upscale a PNG region (probe helper).
// Usage: node scripts/crop_png.mjs <in.png> <out.png> <x,y,w,h> [scale]
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG, toRGB } from "./png.mjs";
const [, , inp, outp, rect, scaleArg] = process.argv;
const [x0, y0, w, h] = rect.split(",").map(Number);
const S = Number(scaleArg || 4);
const img = toRGB(decodePNG(readFileSync(inp)));
const W = w * S, H = h * S, out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const sx = Math.min(img.W - 1, x0 + Math.floor(x / S)), sy = Math.min(img.H - 1, y0 + Math.floor(y / S));
  for (let c = 0; c < 3; c++) out[(y * W + x) * 3 + c] = img.data[(sy * img.W + sx) * 3 + c];
}
writeFileSync(outp, encodePNG({ W, H, data: out }));
console.log("wrote", outp, W, H);

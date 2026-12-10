// K1762 s1: crop sheets. Each row is one spot; each column one picture (master | fix ...), nearest-neighbour x S,
// a 6 px grey gutter, a red 1-px tick at the crop centre's top and left edges.
//   node sheet.mjs <out.png> <S> <half> "<x,y>;<x,y>..." <a.png> [<b.png> ...]
// x, y are device px in the pictures (all the same size); half = crop half-size in device px.
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG, toRGB } from "./png.mjs";
const [, , outp, sA, hA, ptsA, ...ins] = process.argv;
const S = +sA, R = +hA, G = 6;
const pts = ptsA.split(";").filter(Boolean).map((t) => t.split(",").map(Number));
const imgs = ins.map((f) => toRGB(decodePNG(readFileSync(f))));
const cw = 2 * R * S, W = ins.length * cw + (ins.length + 1) * G, H = pts.length * cw + (pts.length + 1) * G;
const out = Buffer.alloc(W * H * 3, 128);
pts.forEach(([px, py], r) => imgs.forEach((img, c) => {
  const ox = G + c * (cw + G), oy = G + r * (cw + G);
  for (let y = 0; y < cw; y++) for (let x = 0; x < cw; x++) {
    const sx = px - R + Math.floor(x / S), sy = py - R + Math.floor(y / S);
    const o = ((oy + y) * W + ox + x) * 3;
    if (sx < 0 || sy < 0 || sx >= img.W || sy >= img.H) { out[o] = 255; out[o + 1] = 0; out[o + 2] = 255; continue; }
    const i = (sy * img.W + sx) * 3;
    out[o] = img.data[i]; out[o + 1] = img.data[i + 1]; out[o + 2] = img.data[i + 2];
  }
  for (let k = -S; k < S; k++) { // centre ticks on the crop's top and left edges
    const t = ((oy) * W + ox + R * S + k) * 3; out[t] = 255; out[t + 1] = 0; out[t + 2] = 0;
    const l = ((oy + R * S + k) * W + ox) * 3; out[l] = 255; out[l + 1] = 0; out[l + 2] = 0;
  }
}));
writeFileSync(outp, encodePNG({ W, H, data: out }));
console.log("wrote", outp, W, H);

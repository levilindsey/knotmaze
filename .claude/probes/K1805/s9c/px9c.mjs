// K1805 s9c (px9c.mjs): print the pixels beyond a level threshold between <name>_gl.png and <name>_wg.png inside a rect,
// with both builds' RGB, so a speck can be read as "which build has what".
//   node px9c.mjs <dir> <name> x0,y0,x1,y1 [thr=2]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [dir, name, rect, thr = "2"] = process.argv.slice(2);
const [x0, y0, x1, y1] = rect.split(",").map(Number);
const A = decodePNG(readFileSync(join(dir, `${name}_gl.png`))), B = decodePNG(readFileSync(join(dir, `${name}_wg.png`)));
const px = (P, x, y) => { const i = (y * P.W + x) * P.ch; return [P.data[i], P.data[i + 1], P.data[i + 2]]; };
let n = 0;
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
  const a = px(A, x, y), b = px(B, x, y), d = Math.max(...a.map((v, k) => Math.abs(v - b[k])));
  if (d > +thr) { n++; if (n <= 40) console.log(`${x},${y} gl ${a.join(" ")} wg ${b.join(" ")} d ${d}`); }
}
console.log(`${name}: ${n} px beyond ${thr} in ${rect}`);

// K1805 s9b: print gl | wg rows of two same7 shots (red channel) round a point, to tell a shift from a blur
//   node row9b.mjs <dir> <name> <x> <y> [halfW=12] [rows=3]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [dir, name, xs, ys, hw = "12", nr = "3"] = process.argv.slice(2);
const A = decodePNG(readFileSync(join(dir, `${name}_gl.png`))), B = decodePNG(readFileSync(join(dir, `${name}_wg.png`)));
const X = +xs, Y = +ys, H = +hw, R = +nr;
for (let y = Y - R; y <= Y + R; y++) {
  const a = [], b = [], d = [];
  for (let x = X - H; x <= X + H; x++) { const o = (y * A.W + x) * A.ch; a.push(A.data[o]); b.push(B.data[o]); d.push(B.data[o] - A.data[o]); }
  console.log(`y ${y} x ${X - H}..${X + H}\n gl ${a.map((v) => String(v).padStart(3)).join(" ")}\n wg ${b.map((v) => String(v).padStart(3)).join(" ")}\n  d ${d.map((v) => String(v).padStart(3)).join(" ")}`);
}

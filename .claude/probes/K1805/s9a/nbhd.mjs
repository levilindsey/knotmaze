// K1805 s9a (nbhd.mjs): the red channel of <dir>/<name>_gl.png and _wg.png and their difference in a (2r+1)^2 window
// round each given pixel, to read a speck's shape (one device pixel, a 2x2 texel footprint, a bilinear blob).
//   node nbhd.mjs <dir> <name> <r> x,y [x,y ...]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";

const [dir, name, rs, ...pts] = process.argv.slice(2);
const r = +rs;
const a = decodePNG(readFileSync(join(dir, `${name}_gl.png`)));
const b = decodePNG(readFileSync(join(dir, `${name}_wg.png`)));
const at = (img, x, y) => img.data[(y * img.W + x) * img.ch];
for (const p of pts) {
  const [cx, cy] = p.split(",").map(Number);
  console.log(`== (${cx},${cy}) rows y-${r}..y+${r}: gl | wg | wg-gl`);
  for (let y = cy - r; y <= cy + r; y++) {
    const g = [], w = [], d = [];
    for (let x = cx - r; x <= cx + r; x++) { g.push(String(at(a, x, y)).padStart(3)); w.push(String(at(b, x, y)).padStart(3)); d.push(String(at(b, x, y) - at(a, x, y)).padStart(3)); }
    console.log(`${g.join(" ")} | ${w.join(" ")} | ${d.join(" ")}`);
  }
}

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [dir, name] = process.argv.slice(2);
const a = decodePNG(readFileSync(join(dir, `${name}_gl.png`))), b = decodePNG(readFileSync(join(dir, `${name}_wg.png`)));
const R = (img, x, y) => img.data[(y * img.W + x) * img.ch];
let n = 0, edge = 0, flat = 0, lighter = 0; const flatList = [];
for (let y = 1; y < a.H - 1; y++) for (let x = 1; x < a.W - 1; x++) {
  let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.data[(y * a.W + x) * a.ch + c] - b.data[(y * b.W + x) * b.ch + c]));
  if (d <= 2) continue; n++;
  if (R(b, x, y) > R(a, x, y)) lighter++;
  let mn = 255, mx = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const v = R(a, x + dx, y + dy); mn = Math.min(mn, v); mx = Math.max(mx, v); }
  if (mx - mn > 60) edge++; else { flat++; if (flatList.length < 8) flatList.push(`(${x},${y}) gl ${R(a, x, y)} wg ${R(b, x, y)} nb ${mn}-${mx}`); }
}
console.log(`${name}: ${n} beyond 2: ${edge} on a >60-level edge, ${flat} flat; wg lighter ${lighter}`); for (const s of flatList) console.log("  flat " + s);

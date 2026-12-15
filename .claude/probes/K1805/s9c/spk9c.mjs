// K1805 s9c (spk9c.mjs): one pixel block's red channel across many shots, to see which loads carry a speck.
//   node spk9c.mjs x0,y0,x1,y1 <png...>
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [rect, ...files] = process.argv.slice(2);
const [x0, y0, x1, y1] = rect.split(",").map(Number);
for (const f of files) {
  const P = decodePNG(readFileSync(f)), row = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) row.push(P.data[(y * P.W + x) * P.ch]);
  console.log(f.split(/[\\/]/).slice(-2).join("/"), row.join(" "));
}

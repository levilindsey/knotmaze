// K1456 S16: two cap13 captures compared outside a box (the start dot's): px differing, px over 24, max channel delta.
//   node box16.mjs <a.png> <b.png> x0,y0,x1,y1
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [a, b] = [2, 3].map((i) => decodePNG(readFileSync(process.argv[i])));
const [x0, y0, x1, y1] = process.argv[4].split(",").map(Number);
let all = 0, out = 0, over = 0, mx = 0;
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
  let d = 0; const i = (y * a.W + x) * a.ch, j = (y * b.W + x) * b.ch;
  for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a.data[i + c] - b.data[j + c]));
  if (!d) continue; all++;
  if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue;
  out++; if (d > 24) over++; mx = Math.max(mx, d);
}
console.log(`${a.W}x${a.H} px ${all}; outside box px ${out} over24 ${over} max ${mx}`);

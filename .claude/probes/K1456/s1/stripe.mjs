// K1456 S1e: the 12-px stripe's state in each still: sum of RGB over (865-877, 219-239) and the pixel set's signature.
//   node stripe.mjs <png>...
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
for (const f of process.argv.slice(2)) {
  const a = decodePNG(readFileSync(f)); let s = 0; let sig = "";
  for (let y = 219; y <= 239; y++) for (let x = 865; x <= 877; x++) { const i = (y * a.W + x) * a.ch; s += a.data[i] + a.data[i + 1] + a.data[i + 2]; }
  for (const [x, y] of [[865, 239], [870, 230], [876, 219]]) { const i = (y * a.W + x) * a.ch; sig += ` ${a.data[i]}/${a.data[i + 1]}/${a.data[i + 2]}`; }
  console.log(`sum ${s}${sig}  ${f.split(/[\\/]/).slice(-3).join("/")}`);
}

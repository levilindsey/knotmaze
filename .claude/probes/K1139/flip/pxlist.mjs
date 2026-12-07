// K1139 flip: list a still pair's differing pixels (values, a histogram of the level step, where).
//   node pxlist.mjs <a.png> <b.png> [n=12]
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [, , FA, FB, N] = process.argv;
const a = decodePNG(readFileSync(FA)), b = decodePNG(readFileSync(FB));
const hist = {}, list = [];
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
  const i = y * a.W + x; let m = 0; const va = [], vb = [];
  for (let c = 0; c < 3; c++) { va.push(a.data[i * a.ch + c]); vb.push(b.data[i * b.ch + c]); m = Math.max(m, Math.abs(va[c] - vb[c])); }
  if (m) { hist[m] = (hist[m] || 0) + 1; list.push([m, x, y, va.join("/"), vb.join("/")]); }
}
console.log("hist", JSON.stringify(hist));
list.sort((p, q) => q[0] - p[0]);
for (const r of list.slice(0, Number(N || 12))) console.log(r.join(" "));
const br = list.filter((r) => r[3].split("/").map(Number).reduce((s, v) => s + v, 0) > 240).length;
console.log("bright (sum>240) diffs", br, "of", list.length);

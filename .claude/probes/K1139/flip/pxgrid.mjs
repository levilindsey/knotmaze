// K1139 flip follow-up: where a still pair differs, binned on a coarse grid (counts per cell), plus the bbox.
//   node pxgrid.mjs <a.png> <b.png> [cols=16] [rows=9]
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [, , FA, FB, C = "16", R = "9"] = process.argv;
const a = decodePNG(readFileSync(FA)), b = decodePNG(readFileSync(FB));
const cols = +C, rows = +R, g = Array.from({ length: rows }, () => new Array(cols).fill(0));
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
  const i = y * a.W + x; let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
  if (m) { n++; g[Math.floor(y * rows / a.H)][Math.floor(x * cols / a.W)]++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
}
console.log(`n ${n} size ${a.W}x${a.H} bbox ${x0},${y0} - ${x1},${y1}`);
for (const r of g) console.log(r.map((v) => String(v).padStart(4)).join(""));

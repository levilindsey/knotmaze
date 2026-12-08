// K1456 S1e: where two stills differ, as 200 px cells (count, bbox, max) - tells a chrome change from a shader one.
//   node pxcells.mjs <a.png> <b.png>
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [fa, fb] = process.argv.slice(2);
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
const cells = new Map(); let n = 0;
for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
  const i = y * a.W + x; let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
  if (!m) continue; n++;
  const k = `${Math.floor(x / 200)},${Math.floor(y / 200)}`;
  const e = cells.get(k) ?? { n: 0, x0: x, x1: x, y0: y, y1: y, max: 0 };
  e.n++; e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x); e.y0 = Math.min(e.y0, y); e.y1 = Math.max(e.y1, y); e.max = Math.max(e.max, m);
  cells.set(k, e);
}
console.log(`px ${n} cells ${cells.size}`);
for (const [k, e] of [...cells].sort((p, q) => q[1].n - p[1].n).slice(0, 12)) console.log(`cell ${k} n ${e.n} x ${e.x0}-${e.x1} y ${e.y0}-${e.y1} max ${e.max}`);

// K1139 light-on: where two shots differ. Prints the differing pixels' bbox and the busiest 64 px tiles, and
// writes <out>.png: crop A | crop B | diff x4, around the busiest tile (crop 256 px).
//   node diffbox.mjs <a.png> <b.png> <out-prefix>
import { readFileSync, writeFileSync } from "node:fs";
import { decodePNG, encodePNG } from "../../diag1206/pulses/png.mjs";
const [, , FA, FB, OUTP] = process.argv;
const a = decodePNG(readFileSync(FA)), b = decodePNG(readFileSync(FB));
const W = a.W, H = a.H, T = 64;
const tiles = new Map();
let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0;
const dm = (i) => { let m = 0; for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c])); return m; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const m = dm(y * W + x);
  if (!m) continue;
  n++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  const k = `${Math.floor(x / T)},${Math.floor(y / T)}`;
  const t = tiles.get(k) ?? { n: 0, max: 0 }; t.n++; t.max = Math.max(t.max, m); tiles.set(k, t);
}
const top = [...tiles.entries()].sort((p, q) => q[1].n - p[1].n);
console.log(`px ${n} bbox ${x0},${y0}..${x1},${y1} tiles ${tiles.size} top ${JSON.stringify(top.slice(0, 8).map(([k, t]) => `${k}:${t.n}/${t.max}`))}`);
if (n && OUTP) {
  const [tx, ty] = top[0][0].split(",").map(Number);
  const C = 256, cx = Math.min(W - C, Math.max(0, tx * T + T / 2 - C / 2)), cy = Math.min(H - C, Math.max(0, ty * T + T / 2 - C / 2));
  const out = { W: C * 3 + 8, H: C, ch: 3, data: Buffer.alloc((C * 3 + 8) * C * 3) };
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const i = (cy + y) * W + (cx + x);
    for (let c = 0; c < 3; c++) {
      out.data[(y * out.W + x) * 3 + c] = a.data[i * a.ch + c];
      out.data[(y * out.W + x + C + 4) * 3 + c] = b.data[i * b.ch + c];
      out.data[(y * out.W + x + 2 * C + 8) * 3 + c] = Math.min(255, dm(i) * 4);
    }
  }
  writeFileSync(`${OUTP}.png`, encodePNG(out));
  console.log(`crop at ${cx},${cy} -> ${OUTP}.png`);
}

// K1805 s9a (specks.mjs): the pixels of <dir>/<name>_gl.png and _wg.png more than 2 levels apart: each one's
// position, both colours and its 3x3 neighbourhood's max difference (a lone speck or part of a cluster), plus the
// positions' residues (x, y mod 2 and 4: a lattice would show) and the colour difference's sign per channel.
//   node specks.mjs <dir> <name> [limit]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";

const [dir, name, lim = "40"] = process.argv.slice(2);
const a = decodePNG(readFileSync(join(dir, `${name}_gl.png`)));
const b = decodePNG(readFileSync(join(dir, `${name}_wg.png`)));
const W = a.W, H = a.H, ca = a.ch, cb = b.ch;
const px = (img, ch, x, y) => [img.data[(y * W + x) * ch], img.data[(y * W + x) * ch + 1], img.data[(y * W + x) * ch + 2]];
const dif = (x, y) => { const p = px(a, ca, x, y), q = px(b, cb, x, y); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
const list = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = dif(x, y); if (d > 2) list.push({ x, y, d }); }
list.sort((p, q) => q.d - p.d);
const mod = (k) => { const h = {}; for (const p of list) { const key = `${p.x % k},${p.y % k}`; h[key] = (h[key] ?? 0) + 1; } return h; };
let lone = 0;
for (const p of list) {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const x = p.x + dx, y = p.y + dy;
    if (x >= 0 && y >= 0 && x < W && y < H && dif(x, y) > 2) n++;
  }
  p.nb = n;
  if (!n) lone++;
}
console.log(`${name}: ${list.length} px beyond 2, ${lone} lone; mod2 ${JSON.stringify(mod(2))}; mod4 rows ${JSON.stringify(Object.entries(mod(4)).sort((p, q) => q[1] - p[1]).slice(0, 6))}`);
const hist = {};
for (const p of list) { const k = p.d > 100 ? ">100" : p.d > 20 ? "21-100" : p.d > 6 ? "7-20" : "3-6"; hist[k] = (hist[k] ?? 0) + 1; }
console.log(`levels: ${JSON.stringify(hist)}`);
for (const p of list.slice(0, +lim)) console.log(`(${p.x},${p.y}) d ${p.d} nb ${p.nb} gl ${px(a, ca, p.x, p.y)} wg ${px(b, cb, p.x, p.y)}`);

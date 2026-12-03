// K1649 s1: compare two pexact.mjs captures, clock by clock: differing pixels, max channel delta, their bbox;
// with a third name, also how far each clock's capture moved from clock 0 (the pulses moving).
//   node pcmp.mjs <dir> <nameA> <nameB> <n>
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
const [, , dir, a, b, nArg] = process.argv;
const n = +(nArg ?? 4);
const load = (nm, i) => gunzipSync(readFileSync(join(dir, `${nm}_${i}.rgba.gz`)));
const W = JSON.parse(readFileSync(join(dir, `${a}.json`), "utf8")).caps[0].w;
const diff = (x, y) => {
  let px = 0, mx = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let i = 0; i < x.length; i += 4) {
    const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]), Math.abs(x[i + 3] - y[i + 3]));
    if (!d) continue;
    px++; if (d > mx) mx = d;
    const p = i / 4, xx = p % W, yy = Math.floor(p / W);
    x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy);
  }
  return { px, max: mx, bbox: px ? [x0, y0, x1, y1] : null };
};
const A0 = load(a, 0);
for (let i = 0; i < n; i++) {
  const A = load(a, i), B = load(b, i);
  console.log(`clock ${i}: ${a} vs ${b} ${JSON.stringify(diff(A, B))}; ${a} moved from clock 0 ${JSON.stringify(diff(A0, A))}`);
}

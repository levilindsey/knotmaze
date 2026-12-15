// K1805 s9b: thread edges of two same7 shots (gl vs wg), sub-pixel, row by row: a shift (both edges of a thread move one
// way) or a widening (they move apart), and where. node edge9b.mjs <dir> <name> [minDelta=0.04]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [dir, name, md = "0.04"] = process.argv.slice(2);
const A = decodePNG(readFileSync(join(dir, `${name}_gl.png`))), B = decodePNG(readFileSync(join(dir, `${name}_wg.png`)));
const MD = +md, W = A.W, H = A.H;
const lum = (I, x, y) => { const o = (y * W + x) * I.ch; return (I.data[o] + I.data[o + 1] + I.data[o + 2]) / 3; };
// crossings of the mid level between a light run (>200) and a dark run (<60) within 4 px
function edges(I, y, dir) {
  const out = [];
  for (let x = 1; x < W - 5; x++) {
    const a = lum(I, x, y), b = lum(I, x + 1, y);
    if (a <= 200 || !(b < a)) continue;
    // find the dark end within 4 px
    let k = x + 1; while (k < x + 5 && lum(I, k, y) >= 60) k++;
    if (k >= x + 5) continue;
    const hi = a, lo = lum(I, k, y), mid = (hi + lo) / 2;
    for (let j = x; j < k; j++) { const p = lum(I, j, y), q = lum(I, j + 1, y); if (p >= mid && q < mid) { out.push(j + (p - mid) / (p - q)); break; } }
    x = k;
  }
  return out;
}
function edgesBoth(I, y) {
  const fall = edges(I, y);
  // rising: mirror the row
  const rise = [];
  for (let x = W - 2; x > 5; x--) {
    const a = lum(I, x, y), b = lum(I, x - 1, y);
    if (a <= 200 || !(b < a)) continue;
    let k = x - 1; while (k > x - 5 && lum(I, k, y) >= 60) k--;
    if (k <= x - 5) continue;
    const hi = a, lo = lum(I, k, y), mid = (hi + lo) / 2;
    for (let j = x; j > k; j--) { const p = lum(I, j, y), q = lum(I, j - 1, y); if (p >= mid && q < mid) { rise.push(j - (p - mid) / (p - q)); break; } }
    x = k;
  }
  return { fall, rise: rise.reverse() };
}
const near = (arr, v) => { let best = null; for (const u of arr) if (Math.abs(u - v) < 0.6 && (best === null || Math.abs(u - v) < Math.abs(best - v))) best = u; return best; };
let shift = 0, widen = 0, narrow = 0, n = 0; const rows = []; const sh = [], wd = [];
for (let y = 0; y < H; y++) {
  const ea = edgesBoth(A, y), eb = edgesBoth(B, y);
  for (const f of ea.fall) {
    const r = ea.rise.find((u) => u > f && u - f < 16); if (r === undefined) continue;
    const fb = near(eb.fall, f), rb = near(eb.rise, r); if (fb === null || rb === null) continue;
    const df = fb - f, dr = rb - r;
    if (Math.abs(df) < MD && Math.abs(dr) < MD) continue;
    n++;
    const s = (df + dr) / 2, wdd = dr - df; sh.push(s); wd.push(wdd);
    if (Math.abs(wdd) > Math.abs(s) * 2) { if (wdd > 0) widen++; else narrow++; } else shift++;
    if (rows.length < 40 || Math.random() < 0.002) rows.push(`y ${y} gl [${f.toFixed(2)}, ${r.toFixed(2)}] w ${(r - f).toFixed(2)}  wg-gl: left ${df.toFixed(3)} right ${dr.toFixed(3)}`);
  }
}
const med = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
console.log(`${name}: ${n} thread rows with an edge moved >= ${MD} px: shift-like ${shift}, wider in wg ${widen}, narrower in wg ${narrow}; median shift ${med(sh).toFixed(3)}, median widening ${med(wd).toFixed(3)}`);
console.log(rows.slice(0, 60).join("\n"));

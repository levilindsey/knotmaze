// K1762 s1: where two captures of one state differ on the GPU. Pixels whose max channel step > T (default 6, the border
// look's ink is ~30 levels off the paper at its fade) are clustered (8-neighbour, gap G px) and listed: centre, bbox,
// count, max step. Refuses a pair whose hash or view differs (the view gate).
//   node pdiff.mjs <capDir>/<a> <capDir>/<b> [T=6] [G=4]
import { readFileSync } from "node:fs";
import { decodePNG, toRGB } from "./png.mjs";
const [a, b, T0, G0] = process.argv.slice(2); const T = +(T0 ?? 6); const G = +(G0 ?? 4);
const ja = JSON.parse(readFileSync(`${a}.json`, "utf8")); const jb = JSON.parse(readFileSync(`${b}.json`, "utf8"));
const va = JSON.stringify(ja.view), vb = JSON.stringify(jb.view);
if (ja.hash !== jb.hash || va !== vb) { console.log(`REFUSED: hash ${ja.hash} vs ${jb.hash}, view ${va} vs ${vb}`); process.exit(2); }
const ia = toRGB(decodePNG(readFileSync(`${a}.png`))); const ib = toRGB(decodePNG(readFileSync(`${b}.png`)));
const W = ia.W, H = ia.H; if (W !== ib.W || H !== ib.H) { console.log("size differs"); process.exit(2); }
const d = new Uint8Array(W * H); let n = 0;
for (let i = 0; i < W * H; i++) {
  const s = Math.max(Math.abs(ia.data[3 * i] - ib.data[3 * i]), Math.abs(ia.data[3 * i + 1] - ib.data[3 * i + 1]), Math.abs(ia.data[3 * i + 2] - ib.data[3 * i + 2]));
  if (s > T) { d[i] = Math.min(255, s); n++; }
}
const seen = new Uint8Array(W * H); const out = [];
for (let i = 0; i < W * H; i++) {
  if (!d[i] || seen[i]) continue;
  const st = [i]; seen[i] = 1; let c = 0, mx = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, sx = 0, sy = 0;
  while (st.length) {
    const j = st.pop(); const x = j % W, y = (j / W) | 0; c++; mx = Math.max(mx, d[j]); sx += x; sy += y;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    for (let dy = -G; dy <= G; dy++) for (let dx = -G; dx <= G; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const k = Y * W + X; if (d[k] && !seen[k]) { seen[k] = 1; st.push(k); }
    }
  }
  out.push({ cx: Math.round(sx / c), cy: Math.round(sy / c), x0, y0, x1, y1, c, mx });
}
out.sort((p, q) => q.c - p.c);
console.log(`${a} vs ${b}: hash ${ja.hash}, ${n} px > ${T} in ${out.length} places (${W}x${H})`);
for (const o of out.slice(0, 40)) console.log(`  (${o.cx},${o.cy}) n ${o.c} box ${o.x0},${o.y0},${o.x1},${o.y1} max ${o.mx}`);

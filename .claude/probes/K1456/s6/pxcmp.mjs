// K1456 S6: px differing between two PNGs of one size (any channel; over 24; max), stills_tlk.mjs's diff.
//   node pxcmp.mjs <a.png> <b.png> [label]
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [, , fa, fb, label = ""] = process.argv;
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
if (a.W !== b.W || a.H !== b.H) { console.log(`PX ${label} size differs`); process.exit(0); }
// env MASK "x0,y0,x1,y1;..." (image px, end exclusive) skips page chrome; the differing px's bounding box is printed.
const masks = (process.env.MASK ?? "").split(";").filter(Boolean).map((r) => r.split(",").map(Number));
let any = 0, over = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
for (let i = 0; i < a.W * a.H; i++) {
  const x = i % a.W, y = (i / a.W) | 0;
  if (masks.some(([u0, v0, u1, v1]) => x >= u0 && x < u1 && y >= v0 && y < v1)) continue;
  let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
  if (m > 0) { any++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (m > 24) over++;
  if (m > max) max = m;
}
console.log(`PX ${label} px ${any} over24 ${over} max ${max}${any ? ` bbox ${x0},${y0}..${x1},${y1}` : ""}`);

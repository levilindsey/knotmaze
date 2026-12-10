// K1756 s1: px differing between two stills (any channel), rows y0..y1 (CSS px, x DSF) masked, plus the bounding box.
//   node pxdiff.mjs <a.png> <b.png> [y0,y1] [dsf=2]
import { readFileSync } from "node:fs";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [, , fa, fb, mask = "-1,-1", dsfArg = "2"] = process.argv;
const dsf = +dsfArg;
const [y0, y1] = mask.split(",").map((v) => +v * dsf);
const a = decodePNG(readFileSync(fa)), b = decodePNG(readFileSync(fb));
if (a.W !== b.W || a.H !== b.H) { console.log("size differs"); process.exit(1); }
let any = 0, max = 0, bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
for (let i = 0; i < a.W * a.H; i++) {
  const y = Math.floor(i / a.W), x = i % a.W;
  if (y >= y0 && y <= y1) continue;
  let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * a.ch + c] - b.data[i * b.ch + c]));
  if (m > 0) { any++; bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  if (m > max) max = m;
}
console.log(`px ${any} max ${max}` + (any ? ` box (css) x ${Math.floor(bx0 / dsf)}..${Math.floor(bx1 / dsf)} y ${Math.floor(by0 / dsf)}..${Math.floor(by1 / dsf)}` : ""));

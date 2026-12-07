// K1139 flip: per strips60 frame, the clip's mean luminance and its count of "lit" pixels (luma above a level).
//   node lumseries.mjs <dir> [lit=90]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";
const [, , D, L] = process.argv;
const lit = Number(L || 90);
const meta = JSON.parse(readFileSync(join(D, "meta.json"), "utf8"));
const out = [];
for (let i = 0; i < meta.frames.length; i++) {
  const f = meta.frames[i];
  if (!Number.isFinite(f.ms)) { out.push(`f${i} ${f.target} NaN`); continue; }
  const im = decodePNG(readFileSync(join(D, `f${i}.png`)));
  let s = 0, n = 0;
  for (let k = 0; k < im.W * im.H; k++) { const y = 0.2126 * im.data[k * im.ch] + 0.7152 * im.data[k * im.ch + 1] + 0.0722 * im.data[k * im.ch + 2]; s += y; if (y > lit) n++; }
  out.push(`f${i} ${f.ms.toFixed(0)}ms mean ${(s / (im.W * im.H)).toFixed(2)} lit ${n}`);
}
console.log(out.join("\n"));

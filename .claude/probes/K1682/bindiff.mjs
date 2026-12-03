// K1682 s1: where two saved textures (cap.mjs SAVETEX=1, out/<run>/tex/<hash>.<Type>.bin) differ: texel ranges
// (texel = 4 values, row-major, width W), count, and the first few differing texels with both values.
//   node .claude/probes/K1682/bindiff.mjs <binA> <binB> [W=2048] [show=8]
import { readFileSync } from "node:fs";
const [, , fa, fb, Wa, Sa] = process.argv;
const W = +(Wa ?? 2048), SHOW = +(Sa ?? 8);
const typ = (f) => (f.includes(".Uint32Array.") ? Uint32Array : f.includes(".Int32Array.") ? Int32Array : f.includes(".Uint8Array.") ? Uint8Array : Float32Array);
const ld = (f) => { const b = readFileSync(f); const T = typ(f); return new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); };
const a = ld(fa), b = ld(fb);
if (a.length !== b.length) console.log("length differs", a.length, b.length);
const ab = new Uint32Array(a.buffer, a.byteOffset, a.byteLength / 4), bb = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
const n = Math.min(a.length, b.length) / 4;
const ranges = []; let cnt = 0, shown = 0;
for (let t = 0; t < n; t++) {
  let d = false;
  for (let c = 0; c < 4; c++) if ((a.BYTES_PER_ELEMENT === 4 ? ab[4 * t + c] !== bb[4 * t + c] : a[4 * t + c] !== b[4 * t + c])) d = true;
  if (!d) continue;
  cnt++;
  const last = ranges[ranges.length - 1];
  if (last && last[1] === t - 1) last[1] = t; else ranges.push([t, t]);
  if (shown++ < SHOW) console.log(`texel ${t} (x ${t % W}, y ${(t / W) | 0}): [${Array.from(a.subarray(4 * t, 4 * t + 4)).join(", ")}] | [${Array.from(b.subarray(4 * t, 4 * t + 4)).join(", ")}]`);
}
console.log(`${cnt} texels differ of ${n}; ${ranges.length} ranges: ${ranges.slice(0, 30).map(([s, e]) => (s === e ? `${s}` : `${s}-${e}`)).join(" ")}${ranges.length > 30 ? " ..." : ""}`);

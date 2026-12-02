// K1650 s2: compare pix.mjs shots. For each shot name, every pair of prefixes: differing pixels, max channel delta,
// the bounding box of the differences, and how many pixels differ from the same run's "pre" shot (the confetti's own
// footprint, so a 0 px pair is known to contain confetti).
//   node pixcmp.mjs <prefixA> <prefixB> [shots=pre,f1,f30,f90]
import { readFileSync } from "node:fs";
import { decodePNG } from "file:///C:/Users/lsl/Repositories/knotmaze/.claude/probes/png.mjs"; // the main checkout's helper (untracked)

const [, , pa, pb, shotsS = "pre,f1,f30,f90"] = process.argv;
const load = (f) => decodePNG(readFileSync(f));
const diff = (a, b) => { // decodePNG gives { W, H, ch, data }
  if (!(a.W > 0) || a.W !== b.W || a.H !== b.H) throw new Error(`size ${a.W}x${a.H} vs ${b.W}x${b.H}`);
  const ca = a.ch, cb = b.ch;
  let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
    const i = y * a.W + x; let d = 0;
    for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(a.data[i * ca + k] - b.data[i * cb + k]));
    if (d > 0) { n++; if (d > max) max = d; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { px: n, max, bbox: n ? [x0, y0, x1, y1] : null };
};
for (const s of shotsS.split(",")) {
  const A = load(`${pa}_${s}.png`), B = load(`${pb}_${s}.png`);
  const r = diff(A, B);
  const fp = s === "pre" ? "" : ` | confetti footprint A ${diff(load(`${pa}_pre.png`), A).px} px, B ${diff(load(`${pb}_pre.png`), B).px} px`;
  console.log(`${s.padEnd(4)} ${JSON.stringify(r)}${fp}`);
}

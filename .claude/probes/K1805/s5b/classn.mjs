// K1805 s5b item 3 probe: the composite reads its own pixel's targets and, in the fringe (no colour label), its
// nearest labelled neighbour's within 5x5. For each eps-bar beyond-2 pixel of a class, the largest out byte
// difference (o0, o1, o2, oSh) over that 5x5, and where, so a "composite" pixel (own bytes equal) splits into
// "a neighbour's input differs" and "every input in reach equal".
//   node classn.mjs <runDir> <cmpDir> <scene_pose> [tagA=gl] [tagB=wg] [class=composite]
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const [, , runDir, cmpDir, sp, tA = "gl", tB = "wg", cls = "composite"] = process.argv;
const load = (tag) => {
  const m = JSON.parse(readFileSync(join(runDir, `${sp}_${tag}.json`), "utf8")).files.out;
  const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_out.u32.gz`)));
  return { m, d: new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4) };
};
const A = load(tA), B = load(tB);
const idx = (T, x, y) => (T.m.rows === "bottom-up" ? (T.m.h - 1 - y) * T.m.w + x : y * T.m.w + x) * 4;
const LN = ["o0", "o1", "o2", "oSh"];
const rows = readFileSync(join(cmpDir, `${sp}_eps_beyond.tsv`), "utf8").split(/\r?\n/).filter(Boolean).slice(1).map((r) => r.split("\t"));
let nEq = 0, nNb = 0; const lanes = {}; const eg = [];
for (const r of rows) {
  if (r[6] !== cls) continue;
  const x = +r[2], y = +r[3]; let best = 0, at = null;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= A.m.w || qy >= A.m.h) continue;
    const ia = idx(A, qx, qy), ib = idx(B, qx, qy);
    for (let l = 0; l < 4; l++) for (let c = 0; c < 4; c++) {
      const v = Math.abs(((A.d[ia + l] >>> (8 * c)) & 255) - ((B.d[ib + l] >>> (8 * c)) & 255));
      if (v > best) { best = v; at = `${LN[l]}.${c} @${dx},${dy}`; }
    }
  }
  if (best === 0) nEq++; else { nNb++; const k = at.split(" ")[0]; lanes[k] = (lanes[k] ?? 0) + 1; }
  if (eg.length < 6) eg.push(`(${x},${y}) lv ${r[4]} max5x5 ${best}${at ? " " + at : ""}`);
}
console.log(`${sp} ${cls}: every input in 5x5 equal ${nEq}; a neighbour's differs ${nNb} ${JSON.stringify(lanes)}`);
for (const e of eg) console.log("   " + e);

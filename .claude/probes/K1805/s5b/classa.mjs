// K1805 s5b item 3 probe: for each class of cmp.mjs's eps-bar beyond-2 pixels, the composite's alpha inputs there
// (half.x ink, half.y cov, the non-border looks' a = ink + (1 - ink) cov) on side A, and both canvases, to see whether a
// class sits at partial coverage (edges) or inside the threads.
//   node classa.mjs <runDir> <cmpDir> <scene_pose> [tagA=gl]
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const [, , runDir, cmpDir, sp, tA = "gl"] = process.argv;
const j = JSON.parse(readFileSync(join(runDir, `${sp}_${tA}.json`), "utf8"));
const m = j.files.half;
const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tA}_half.u32.gz`)));
const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
const at = (x, y) => { const q = (m.rows === "bottom-up" ? (m.h - 1 - y) * m.w + x : y * m.w + x) * 4; return [asF(d[q]), asF(d[q + 1])]; };
const rows = readFileSync(join(cmpDir, `${sp}_eps_beyond.tsv`), "utf8").split(/\r?\n/).filter(Boolean).slice(1).map((r) => r.split("\t"));
const by = {};
for (const r of rows) {
  const [x, y, lv, cls] = [+r[2], +r[3], +r[4], r[6]];
  const [ink, cov] = at(x, y), a = ink + (1 - ink) * cov;
  (by[cls] ??= []).push({ x, y, lv, ink, cov, a });
}
for (const [cls, ps] of Object.entries(by)) {
  const bins = [0, 0, 0, 0, 0]; // a: 0, (0,0.25], (0.25,0.75], (0.75,1), 1
  for (const p of ps) bins[p.a <= 0 ? 0 : p.a <= 0.25 ? 1 : p.a <= 0.75 ? 2 : p.a < 1 ? 3 : 4]++;
  const inkb = [0, 0, 0]; for (const p of ps) inkb[p.ink <= 0 ? 0 : p.ink < 1 ? 1 : 2]++;
  console.log(`${sp} ${cls}: n ${ps.length}; a = 0 ${bins[0]}, (0,.25] ${bins[1]}, (.25,.75] ${bins[2]}, (.75,1) ${bins[3]}, 1 ${bins[4]}; ink 0 ${inkb[0]}, (0,1) ${inkb[1]}, 1 ${inkb[2]}`);
  for (const p of ps.slice(0, 4)) console.log(`   (${p.x},${p.y}) lv ${p.lv} ink ${p.ink.toFixed(5)} cov ${p.cov.toFixed(5)} a ${p.a.toFixed(4)}`);
}

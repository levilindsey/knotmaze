// K1805 s5b item 3 probe: the composite's fringe search (gf_look.ts: a pixel with no colour label takes its nearest
// labelled neighbour's within 5x5, the FIRST found at the least dx*dx+dy*dy, dy outer and dx inner, in TEXTURE rows).
// Hypothesis: GL's targets are bottom-up and WebGPU's top-down, so at a tie the two backends scan from opposite screen
// edges and can take different neighbours. Read from side A's out lane (o1 = the colour label; its alpha byte > 0 =
// labelled), for every fringe pixel in the rect (half.x ink or half.y cov > 0, own label alpha 0):
//   pick "bottom-first" (screen dy +2 .. -2) and "top-first" (screen dy -2 .. +2), dx -2 .. +2 in both;
//   split = the two picks' label bytes differ.
// Then a 2x2 of split against the canvas (beyond 2 levels; any difference), and, at split pixels, whether the canvas
// difference's sign per channel follows label(bottom-first) - label(top-first) (side A = bottom-first).
//   node classt.mjs <runDir> <scene_pose> [tagA=gl] [tagB=wg] [x0,y0,x1,y1 = the cmp rect, exclusive]
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { decodePNG } from "../../diag1206/pulses/png.mjs";

const [, , runDir, sp, tA = "gl", tB = "wg", rectArg] = process.argv;
const load = (tag, role) => {
  const m = JSON.parse(readFileSync(join(runDir, `${sp}_${tag}.json`), "utf8")).files[role];
  const b = gunzipSync(readFileSync(join(runDir, `${sp}_${tag}_${role}.u32.gz`)));
  const d = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  return (x, y) => ({ d, q: (m.rows === "bottom-up" ? (m.h - 1 - y) * m.w + x : y * m.w + x) * 4 });
};
const outA = load(tA, "out"), halfA = load(tA, "half");
const pA = decodePNG(readFileSync(join(runDir, `${sp}_${tA}.png`))), pB = decodePNG(readFileSync(join(runDir, `${sp}_${tB}.png`)));
const ch = pA.channels ?? pA.data.length / (pA.W * pA.H);
const W = pA.W, H = pA.H;
const [x0, y0, x1, y1] = (rectArg ?? `0,0,${W},${H}`).split(",").map(Number);
const u32 = new Uint32Array(1), f32 = new Float32Array(u32.buffer);
const asF = (u) => { u32[0] = u; return f32[0]; };
const lab = (x, y) => { const { d, q } = outA(x, y); return d[q + 1]; };
const labelled = (x, y) => ((lab(x, y) >>> 24) & 255) > 0;
function pick(x, y, topFirst) {
  let bd = 1e9, best = null;
  for (let i = 0; i < 5; i++) {
    const dy = topFirst ? i - 2 : 2 - i;
    for (let dx = -2; dx <= 2; dx++) {
      const qx = Math.min(W - 1, Math.max(0, x + dx)), qy = Math.min(H - 1, Math.max(0, y + dy));
      const dd = dx * dx + dy * dy;
      if (labelled(qx, qy) && dd < bd) { bd = dd; best = lab(qx, qy); }
    }
  }
  return best;
}
const cv = (P, x, y) => { const q = (y * W + x) * ch; return [P.data[q], P.data[q + 1], P.data[q + 2]]; };
// env CLS=<cmpDir>: also split cmp.mjs's eps-bar beyond-2 classes (<scene_pose>_eps_beyond.tsv) by split / not split
if (process.env.CLS) {
  const rows = readFileSync(join(process.env.CLS, `${sp}_eps_beyond.tsv`), "utf8").split(/\r?\n/).filter(Boolean).slice(1).map((r) => r.split("\t"));
  const by = {};
  for (const r of rows) {
    const x = +r[2], y = +r[3], c = r[6]; by[c] ??= { split: 0, labelled: 0, noFringe: 0, no: 0 };
    const { d, q } = halfA(x, y);
    if (!(asF(d[q]) > 0) && !(asF(d[q + 1]) > 0)) { by[c].noFringe++; continue; }
    if (labelled(x, y)) { by[c].labelled++; continue; }
    const b = pick(x, y, false), tp = pick(x, y, true);
    by[c][b !== null && tp !== null && b !== tp ? "split" : "no"]++;
  }
  console.log(`${sp} eps classes: ${JSON.stringify(by)}`);
}
const t = { splitBeyond: 0, splitDiff: 0, splitSame: 0, noBeyond: 0, noDiff: 0, noSame: 0 };
let signN = 0, signOk = 0, signBad = 0; const eg = [];
for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
  const { d, q } = halfA(x, y);
  if (!(asF(d[q]) > 0) && !(asF(d[q + 1]) > 0)) continue;
  if (labelled(x, y)) continue;
  const b = pick(x, y, false), tp = pick(x, y, true);
  const split = b !== null && tp !== null && b !== tp;
  const a = cv(pA, x, y), c = cv(pB, x, y);
  const lv = Math.max(...a.map((v, i) => Math.abs(v - c[i])));
  const k = split ? "split" : "no";
  t[k + (lv > 2 ? "Beyond" : lv > 0 ? "Diff" : "Same")]++;
  if (split && lv > 2) {
    for (let i = 0; i < 3; i++) {
      const dl = ((b >>> (8 * i)) & 255) - ((tp >>> (8 * i)) & 255), dc = a[i] - c[i];
      if (Math.abs(dc) <= 2 || dl === 0) continue;
      signN++; if (Math.sign(dl) === Math.sign(dc)) signOk++; else signBad++;
    }
    if (eg.length < 5) eg.push(`(${x},${y}) canvas ${tA} ${a} ${tB} ${c}; label bottom-first ${[0, 8, 16, 24].map((s) => (b >>> s) & 255)} top-first ${[0, 8, 16, 24].map((s) => (tp >>> s) & 255)}`);
  }
}
console.log(`${sp} fringe pixels: split ${t.splitBeyond + t.splitDiff + t.splitSame} (beyond-2 ${t.splitBeyond}, 1-2 lv ${t.splitDiff}, equal ${t.splitSame}); not split ${t.noBeyond + t.noDiff + t.noSame} (beyond-2 ${t.noBeyond}, 1-2 lv ${t.noDiff}, equal ${t.noSame})`);
console.log(`  split beyond-2 channels with a label difference: ${signN}; canvas ${tA}-${tB} sign = label bottom-first - top-first: ${signOk}, opposite: ${signBad}`);
for (const e of eg) console.log("   " + e);

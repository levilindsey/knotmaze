// K1805 s9a (classes.mjs): the class of each beyond-2 canvas pixel of a gf_same run's gl:wg comparison, cmp.mjs's
// rules without the eps bar's flips: tie (an unlabelled fringe pixel whose nearest-labelled search picks another label
// scanning from the screen's bottom, GL's texture order, than from its top, WebGPU's), composite (every out byte
// equal), byte1 (out bytes at most 1 level off), out>1. Prints the counts and the level histogram per class.
//   node classes.mjs <runDir> <scene> [<scene> ...]
import { readFileSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";

const [runDir, ...scenes] = process.argv.slice(2);
function load(stem, role, meta) {
  const p = join(runDir, `${stem}_${role}.u32.gz`);
  if (!meta || !existsSync(p)) return null;
  const b = gunzipSync(readFileSync(p));
  const src = new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  const { w, h } = meta;
  if (meta.rows === "top-down") return { w, h, d: src };
  const d = new Uint32Array(src.length);
  for (let y = 0; y < h; y++) d.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  return { w, h, d };
}
for (const sc of scenes) {
  const ja = JSON.parse(readFileSync(join(runDir, `${sc}_rest_gl.json`), "utf8"));
  const jb = JSON.parse(readFileSync(join(runDir, `${sc}_rest_wg.json`), "utf8"));
  const oa = load(`${sc}_rest_gl`, "out", ja.files?.out), ob = load(`${sc}_rest_wg`, "out", jb.files?.out);
  const W = oa.w, H = oa.h;
  const lab = (x, y) => oa.d[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4 + 1];
  const pick = (x, y, top) => {
    let bd = 1e9, best = null;
    for (let s = 0; s < 5; s++) { const dy = top ? s - 2 : 2 - s; for (let dx = -2; dx <= 2; dx++) { const dd = dx * dx + dy * dy, L = lab(x + dx, y + dy); if (L >>> 24 && dd < bd) { bd = dd; best = L; } } }
    return best;
  };
  const rows = readFileSync(join(runDir, "cmp_gl_wg", `${sc}_rest_beyond.tsv`), "utf8").split(/\r?\n/).filter(Boolean).slice(1);
  const cls = {}, worst = {};
  for (const r of rows) {
    const f = r.split("\t"), x = +f[2], y = +f[3], lv = +f[4], i = y * W + x;
    let ob1 = 0;
    for (let l = 0; l < 4; l++) for (let k = 0; k < 32; k += 8) ob1 = Math.max(ob1, Math.abs(((oa.d[i * 4 + l] >>> k) & 255) - ((ob.d[i * 4 + l] >>> k) & 255)));
    const tie = !(lab(x, y) >>> 24) && (() => { const b = pick(x, y, false), t = pick(x, y, true); return b !== null && t !== null && b !== t; })();
    const c = tie ? "tie" : ob1 === 0 ? "composite" : ob1 <= 1 ? "byte1" : "out>1";
    const e = (cls[c] ??= { n: 0, max: 0, h: { "3-6": 0, "7-20": 0, ">20": 0 } });
    e.n++; e.max = Math.max(e.max, lv); e.h[lv > 20 ? ">20" : lv > 6 ? "7-20" : "3-6"]++;
    if (!worst[c] || lv > worst[c].lv) worst[c] = { x, y, lv };
  }
  console.log(`${sc}: ${rows.length} beyond 2`);
  for (const [c, e] of Object.entries(cls)) console.log(`  ${c.padEnd(9)} ${String(e.n).padStart(4)} max ${e.max} ${JSON.stringify(e.h)} worst (${worst[c].x},${worst[c].y})`);
}

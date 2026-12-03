// K1649 s2: pflow.mjs captures (raw RGBA, bottom-up rows, gzipped) to PNG crops, diff maps and per-tile counts.
// Coordinates are screen px, top-down (CSS px at dsf 1).
//   node pcrop.mjs png   <dir> <name> <i> <out.png> [x y w h scale]
//   node pcrop.mjs diff  <dir> <nameA> <nameB> <i> <out.png> [x y w h scale]   (A dimmed, differing px magenta)
//   node pcrop.mjs tiles <dir> <nameA> <nameB> <i> [tile=50] [top=20] [thr=0]  (differing px per tile, worst first)
//   node pcrop.mjs count <dir> <nameA> <nameB> <i> <x> <y> <w> <h>            (differing px and max delta in a rect)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, deflateSync } from "node:zlib";
const [, , mode, dir, ...rest] = process.argv;
const meta = (nm) => JSON.parse(readFileSync(join(dir, `${nm}.json`), "utf8"));
const load = (nm, i) => {
  const m = meta(nm).caps[i];
  const raw = gunzipSync(readFileSync(join(dir, `${nm}_${i}.rgba.gz`)));
  const W = m.w, H = m.h, out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) raw.copy(out, y * W * 4, (H - 1 - y) * W * 4, (H - y) * W * 4);
  return { W, H, px: out };
};
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, cr]); };
function png(W, H, rgba) {
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
  const rows = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) { rows[y * (W * 4 + 1)] = 0; rgba.copy(rows, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(rows, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
}
function crop(img, x, y, w, h, s, f) {
  const out = Buffer.alloc(w * s * h * s * 4);
  for (let yy = 0; yy < h * s; yy++) for (let xx = 0; xx < w * s; xx++) {
    const sx = Math.min(img.W - 1, Math.max(0, x + Math.floor(xx / s))), sy = Math.min(img.H - 1, Math.max(0, y + Math.floor(yy / s)));
    const si = (sy * img.W + sx) * 4, di = (yy * w * s + xx) * 4;
    const c = f ? f(si) : [img.px[si], img.px[si + 1], img.px[si + 2]];
    out[di] = c[0]; out[di + 1] = c[1]; out[di + 2] = c[2]; out[di + 3] = 255;
  }
  return png(w * s, h * s, out);
}
const dl = (a, b, i) => Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
if (mode === "png") {
  const [nm, i, out, x = 0, y = 0, w, h, s = 1] = rest;
  const img = load(nm, +i);
  writeFileSync(out, crop(img, +x, +y, +(w ?? img.W), +(h ?? img.H), +s));
} else if (mode === "diff") {
  const [a, b, i, out, x = 0, y = 0, w, h, s = 1] = rest;
  const A = load(a, +i), B = load(b, +i);
  writeFileSync(out, crop(A, +x, +y, +(w ?? A.W), +(h ?? A.H), +s, (si) => {
    if (dl(A.px, B.px, si)) return [255, 0, 255];
    const g = (A.px[si] + A.px[si + 1] + A.px[si + 2]) / 3; return [g * 0.45 + 60, g * 0.45 + 60, g * 0.45 + 60];
  }));
} else if (mode === "tiles") {
  const [a, b, i, T = 50, top = 20, thr = 0] = rest;
  const A = load(a, +i), B = load(b, +i), t = +T;
  const nx = Math.ceil(A.W / t), ny = Math.ceil(A.H / t), cnt = new Int32Array(nx * ny), mx = new Int32Array(nx * ny);
  let tot = 0, totMax = 0;
  for (let y = 0; y < A.H; y++) for (let x = 0; x < A.W; x++) {
    const si = (y * A.W + x) * 4, d = dl(A.px, B.px, si);
    if (d > +thr) { const k = Math.floor(y / t) * nx + Math.floor(x / t); cnt[k]++; mx[k] = Math.max(mx[k], d); tot++; totMax = Math.max(totMax, d); }
  }
  const list = [...cnt.keys()].filter((k) => cnt[k]).sort((p, q) => cnt[q] - cnt[p]);
  console.log(`${a} vs ${b} clock ${i}: ${tot} px over ${thr} (max ${totMax}) in ${list.length} of ${nx * ny} tiles of ${t}`);
  for (const k of list.slice(0, +top)) console.log(`  tile x ${(k % nx) * t} y ${Math.floor(k / nx) * t}: ${cnt[k]} px, max ${mx[k]}`);
} else if (mode === "sheet") {
  // one PNG per place and clock: top line A | B | diff at x1 over a W x H rect, bottom line the same at x4 over the
  // rect's centre W/4 x H/4 (scaled to W x H); prints the counts of both rects
  const [a, b, i, out, x, y, w, h] = rest;
  const A = load(a, +i), B = load(b, +i), X = +x, Y = +y, Wd = +w, Ht = +h, G = 6;
  const W4 = Math.floor(Wd / 4), H4 = Math.floor(Ht / 4), X4 = X + Math.floor((Wd - W4) / 2), Y4 = Y + Math.floor((Ht - H4) / 2);
  const SW = Wd * 3 + G * 2, SH = Ht * 2 + G, o = Buffer.alloc(SW * SH * 4, 255);
  const put = (img, rx, ry, rw, rh, s, ox, oy, diff) => {
    for (let yy = 0; yy < rh * s; yy++) for (let xx = 0; xx < rw * s; xx++) {
      const si = ((ry + Math.floor(yy / s)) * img.W + rx + Math.floor(xx / s)) * 4, di = ((oy + yy) * SW + ox + xx) * 4;
      let c = [img.px[si], img.px[si + 1], img.px[si + 2]];
      if (diff) { if (dl(A.px, B.px, si)) c = [255, 0, 255]; else { const g = (c[0] + c[1] + c[2]) / 3; c = [g * 0.45 + 60, g * 0.45 + 60, g * 0.45 + 60]; } }
      o[di] = c[0]; o[di + 1] = c[1]; o[di + 2] = c[2]; o[di + 3] = 255;
    }
  };
  put(A, X, Y, Wd, Ht, 1, 0, 0); put(B, X, Y, Wd, Ht, 1, Wd + G, 0); put(A, X, Y, Wd, Ht, 1, 2 * (Wd + G), 0, true);
  put(A, X4, Y4, W4, H4, 4, 0, Ht + G); put(B, X4, Y4, W4, H4, 4, Wd + G, Ht + G); put(A, X4, Y4, W4, H4, 4, 2 * (Wd + G), Ht + G, true);
  writeFileSync(out, png(SW, SH, o));
  const cnt = (rx, ry, rw, rh) => { let p = 0, m = 0; for (let yy = ry; yy < ry + rh; yy++) for (let xx = rx; xx < rx + rw; xx++) { const d = dl(A.px, B.px, (yy * A.W + xx) * 4); if (d) { p++; m = Math.max(m, d); } } return { px: p, max: m }; };
  console.log(JSON.stringify({ a, b, i: +i, x1: { rect: [X, Y, Wd, Ht], ...cnt(X, Y, Wd, Ht) }, x4: { rect: [X4, Y4, W4, H4], ...cnt(X4, Y4, W4, H4) } }));
} else if (mode === "count") {
  const [a, b, i, x, y, w, h] = rest;
  const A = load(a, +i), B = load(b, +i);
  let px = 0, m = 0; const over = { 2: 0, 4: 0, 8: 0, 16: 0, 48: 0 };
  for (let yy = +y; yy < +y + +h; yy++) for (let xx = +x; xx < +x + +w; xx++) { const d = dl(A.px, B.px, (yy * A.W + xx) * 4); if (d) { px++; m = Math.max(m, d); for (const t in over) if (d > +t) over[t]++; } }
  console.log(JSON.stringify({ a, b, i: +i, rect: [+x, +y, +w, +h], px, max: m, over }));
}

// K1805 s11a (diff11.mjs): s9d's diff9d.mjs with the pair's tags in every output's name (<name>_<A><B>_diff.png,
// _crop<k>.png, _rect.png; diff11_<A>_<B>_all.txt), so gl:au and au:wg on one run keep both; a B tag of au or wg
// must have run WebGPU (else REFUSED).
// K1805 s9d (diff9d.mjs): s7's diff7.mjs with the pair's tags from env A (default gl) and B (default wg): A=wg B=wgr is
// bgra8unorm against rgba8unorm. Its outputs are named as diff7's.
// K1805 s7 (diff7.mjs): same7.mjs's pairs, <name>_gl.png against <name>_wg.png: per pair the pixels off by 1-2 levels
// and beyond 2 (max channel), the share within 2 (plan 4.4's 99.99%), the max level, whether the physics hash and the
// view are equal (else REFUSED); a diff map (<name>_diff.png: beyond 2 red, 1-2 grey) and the worst clusters as crops
// (gl | wg | diff x16, 4x: <name>_crop<k>.png). CROP=x0,y0,x1,y1 (device px) cuts that rect for every pair as well
// (<name>_rect.png: gl | wg | diff x16 side by side, at SCALE, default 2).
//   node diff7.mjs <dir> <name> [...]     env MASK=[[x0,y0,x1,y1],...] (device px, inclusive; dropped from the counts)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { decodePNG as dec0, encodePNG as enc0 } from "../../diag1206/pulses/png.mjs";

// png.mjs speaks {W, H, ch, data} (RGB or RGBA) and encodes RGB; this file works on {width, height, data: RGBA}.
function decodePNG(buf) {
  const p = dec0(buf), n = p.W * p.H, data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { data[i * 4] = p.data[i * p.ch]; data[i * 4 + 1] = p.data[i * p.ch + 1]; data[i * 4 + 2] = p.data[i * p.ch + 2]; data[i * 4 + 3] = 255; }
  return { width: p.W, height: p.H, data };
}
function encodePNG(img) {
  const n = img.width * img.height, rgb = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) { rgb[i * 3] = img.data[i * 4]; rgb[i * 3 + 1] = img.data[i * 4 + 1]; rgb[i * 3 + 2] = img.data[i * 4 + 2]; }
  return enc0({ W: img.width, H: img.height, data: rgb });
}

const [dir, ...names] = process.argv.slice(2);
const MASK = process.env.MASK ? JSON.parse(process.env.MASK) : [];
const CROP = process.env.CROP ? process.env.CROP.split(",").map(Number) : null;
const SCALE = +(process.env.SCALE ?? 2);
const masked = (x, y) => MASK.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
function sheet(A, B, x0, y0, w, h, s) {
  const out = { width: w * s * 3 + 8, height: h * s, data: new Uint8Array((w * s * 3 + 8) * h * s * 4) };
  const put = (ox, X, Y, r, g, b) => { for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const o = ((Y * s + dy) * out.width + ox + X * s + dx) * 4; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; } };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y;
    if (X < 0 || Y < 0 || X >= A.width || Y >= A.height) continue;
    const o = (Y * A.width + X) * 4;
    put(0, x, y, A.data[o], A.data[o + 1], A.data[o + 2]);
    put(w * s + 4, x, y, B.data[o], B.data[o + 1], B.data[o + 2]);
    const d = Math.max(Math.abs(A.data[o] - B.data[o]), Math.abs(A.data[o + 1] - B.data[o + 1]), Math.abs(A.data[o + 2] - B.data[o + 2]));
    const v = Math.min(255, d * 16);
    put(2 * (w * s + 4), x, y, v, d > 2 ? 0 : v, d > 2 ? 0 : v);
  }
  return out;
}
const lines = [];
for (const name of names) {
  const TA = process.env.A ?? "gl", TB = process.env.B ?? "wg";
  const fa = join(dir, `${name}_${TA}.png`), fb = join(dir, `${name}_${TB}.png`);
  if (!existsSync(fa) || !existsSync(fb)) { lines.push(`${name}: missing`); continue; }
  // s11a: RAW=1 compares the two PNGs alone (winpix's pinned win frames carry no same11 json; their state is pinned by
  // the walk itself), so no hash/view gate.
  const ja = process.env.RAW ? {} : JSON.parse(readFileSync(join(dir, `${name}_${TA}.json`), "utf8")), jb = process.env.RAW ? { backend: "wgpu" } : JSON.parse(readFileSync(join(dir, `${name}_${TB}.json`), "utf8"));
  const why = ja.hash !== jb.hash ? `hash ${ja.hash} vs ${jb.hash}` : (ja.view?.x !== jb.view?.x || ja.view?.y !== jb.view?.y || ja.view?.s !== jb.view?.s) ? `view ${JSON.stringify(ja.view)} vs ${JSON.stringify(jb.view)}` : /^(wg|au)/.test(TB) && jb.backend !== "wgpu" && !process.env.ANYBK ?`${TB} backend ${jb.backend}` : null;
  const pre = `${name}_${TA}${TB}`; // s11a: the pair's tags in every output name
  const A = decodePNG(readFileSync(fa)), B = decodePNG(readFileSync(fb));
  if (A.width !== B.width || A.height !== B.height) { lines.push(`${name}: size differs`); continue; }
  const D = { width: A.width, height: A.height, data: new Uint8Array(A.width * A.height * 4) };
  let n = 0, n12 = 0, nb = 0, mx = 0, nm = 0;
  const G = 32, gw = Math.ceil(A.width / G), bins = new Map();
  for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) {
    const o = (y * A.width + x) * 4;
    D.data[o + 3] = 255;
    if (masked(x, y)) { nm++; D.data[o + 2] = 80; continue; }
    n++;
    const d = Math.max(Math.abs(A.data[o] - B.data[o]), Math.abs(A.data[o + 1] - B.data[o + 1]), Math.abs(A.data[o + 2] - B.data[o + 2]));
    if (d > mx) mx = d;
    if (d > 2) { nb++; D.data[o] = 255; const k = Math.floor(y / G) * gw + Math.floor(x / G); bins.set(k, (bins.get(k) ?? 0) + 1); }
    else if (d > 0) { n12++; D.data[o] = D.data[o + 1] = D.data[o + 2] = 110; }
  }
  writeFileSync(join(dir, `${pre}_diff.png`), encodePNG(D));
  const top = [...bins.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  top.forEach(([k, c], i) => {
    const bx = (k % gw) * G, by = Math.floor(k / gw) * G;
    writeFileSync(join(dir, `${pre}_crop${i}.png`), encodePNG(sheet(A, B, bx - 16, by - 16, G + 32, G + 32, 4)));
  });
  if (CROP) writeFileSync(join(dir, `${pre}_rect.png`), encodePNG(sheet(A, B, CROP[0], CROP[1], CROP[2] - CROP[0] + 1, CROP[3] - CROP[1] + 1, SCALE)));
  const within = ((n - nb) / n) * 100;
  lines.push(`${name}: ${why ? "REFUSED (" + why + ") " : ""}px ${n} (masked ${nm}) | 1-2 levels ${n12} | beyond 2 ${nb} | within 2 ${within.toFixed(4)}% ${within >= 99.99 ? "(>= 99.99)" : "(BELOW 99.99)"} | max ${mx} | worst bins ${top.map(([k, c]) => `${(k % gw) * G},${Math.floor(k / gw) * G}:${c}`).join(" ")}` +
    ` | gl bg ${ja.bg?.program} wg bg ${jb.bg?.program} | wg bgPasses ${jb.wg?.bgPasses} bgComps ${jb.wg?.bgComps} rippleComps ${jb.wg?.rippleComps} misses ${jb.wg?.misses} fail ${jb.wg?.fail}` +
    (jb.rip ? ` | rip gl ${JSON.stringify(ja.rip)} wg ${JSON.stringify(jb.rip)}` : ""));
}
const txt = lines.join("\n");
console.log(txt);
writeFileSync(join(dir, `diff11_${process.env.A ?? "gl"}_${process.env.B ?? "wg"}_${names.length > 1 ? "all" : names[0]}.txt`), txt + "\n");

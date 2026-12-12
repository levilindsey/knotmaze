// K1805 s2 (cmpwg.mjs): capwg.mjs's pairs compared. For each link and each pair "a:b" (tags), the view gate
// (view_gate.mjs: x, y, s bit-equal) and the physics hash first (REFUSED otherwise); then px differing (any channel),
// over 24, max, bbox, the differing px by 3x3 region of the frame, a diff map (<link>_<a>-<b>_diff.png: the A picture
// darkened, px over 24 red, 1..24 yellow), and side-by-side crops (A | B, 3x) of the N 64-px tiles with the most px over
// 24 (<link>_<a>-<b>_crop<k>.png). env MASK as pxcmp.mjs (screenshot px, "x0,y0,x1,y1;...").
//   node cmpwg.mjs <capDir> <links comma> <a:b> [...]      env CROPS=4
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { decodePNG, encodePNG, toRGB } from "../../diag1206/pulses/png.mjs";
import { viewGate } from "../../view_gate.mjs";

const [dir, linksArg, ...pairs] = process.argv.slice(2);
const N = +(process.env.CROPS ?? 4), T = 64, Z = 3;
const masks = (process.env.MASK ?? "").split(";").filter(Boolean).map((r) => r.split(",").map(Number));
for (const link of linksArg.split(",")) for (const pr of pairs) {
  const [ta, tb] = pr.split(":");
  const ja = join(dir, `${link}_${ta}.json`), jb = join(dir, `${link}_${tb}.json`);
  const pa = join(dir, `${link}_${ta}_pre.png`), pb = join(dir, `${link}_${tb}_pre.png`);
  if (![ja, jb, pa, pb].every(existsSync)) { console.log(`MISSING ${link} ${pr}`); continue; }
  const A = JSON.parse(readFileSync(ja, "utf8")), B = JSON.parse(readFileSync(jb, "utf8"));
  const why = viewGate(A.view, B.view);
  if (why) { console.log(`REFUSED ${link} ${pr}: ${why}`); continue; }
  if (A.hash !== B.hash) { console.log(`REFUSED ${link} ${pr}: physics hash ${A.hash} vs ${B.hash}`); continue; }
  const a = toRGB(decodePNG(readFileSync(pa))), b = toRGB(decodePNG(readFileSync(pb)));
  if (a.W !== b.W || a.H !== b.H) { console.log(`${link} ${pr}: size differs`); continue; }
  const W = a.W, H = a.H;
  let any = 0, over = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  const tw = Math.ceil(W / T), th = Math.ceil(H / T), tile = new Int32Array(tw * th), reg = new Int32Array(9);
  const map = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = (i / W) | 0;
    for (let c = 0; c < 3; c++) map[i * 3 + c] = a.data[i * 3 + c] >> 2;
    if (masks.some(([u0, v0, u1, v1]) => x >= u0 && x < u1 && y >= v0 && y < v1)) continue;
    let m = 0;
    for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(a.data[i * 3 + c] - b.data[i * 3 + c]));
    if (!m) continue;
    any++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    if (m > max) max = m;
    if (m > 24) { over++; tile[((y / T) | 0) * tw + ((x / T) | 0)]++; reg[Math.min(2, (3 * y / H) | 0) * 3 + Math.min(2, (3 * x / W) | 0)]++; map[i * 3] = 255; map[i * 3 + 1] = 0; map[i * 3 + 2] = 0; }
    else { map[i * 3] = 255; map[i * 3 + 1] = 220; map[i * 3 + 2] = 0; }
  }
  const tag = `${link}_${ta}-${tb}`;
  writeFileSync(join(dir, `${tag}_diff.png`), encodePNG({ W, H, data: map }));
  console.log(`PX ${link} ${pr}: px ${any} over24 ${over} max ${max}${any ? ` bbox ${x0},${y0}..${x1},${y1}` : ""} | over24 by region (rows top..bottom) [${[0, 1, 2].map((r) => [0, 1, 2].map((c) => reg[r * 3 + c]).join(" ")).join(" / ")}] | backends ${A.backend}/${B.backend}`);
  if (!over) continue;
  const order = [...tile.keys()].filter((k) => tile[k] > 0).sort((p, q) => tile[q] - tile[p]).slice(0, N);
  order.forEach((k, n) => {
    const tx = (k % tw) * T, ty = ((k / tw) | 0) * T, w = Math.min(T, W - tx), h = Math.min(T, H - ty);
    const G = 6, OW = 2 * w * Z + G, OH = h * Z;
    const px = Buffer.alloc(OW * OH * 3, 128);
    [a, b].forEach((im, s) => {
      for (let y = 0; y < OH; y++) for (let x = 0; x < w * Z; x++) {
        const si = ((ty + ((y / Z) | 0)) * W + tx + ((x / Z) | 0)) * 3, ti = (y * OW + s * (w * Z + G) + x) * 3;
        px[ti] = im.data[si]; px[ti + 1] = im.data[si + 1]; px[ti + 2] = im.data[si + 2];
      }
    });
    const f = join(dir, `${tag}_crop${n + 1}.png`);
    writeFileSync(f, encodePNG({ W: OW, H: OH, data: px }));
    console.log(`  crop${n + 1} tile ${tx},${ty} (${w}x${h}) over24 ${tile[k]} -> ${f}`);
  });
}

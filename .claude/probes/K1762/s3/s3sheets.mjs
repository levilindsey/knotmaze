// K1762 s3: the sharp | round | mixed sheets (x8, at least 12 corners a maze) and the list of every change that is
// not at a tight corner. Inputs: cap3.mjs captures <capDir>/<link>_{s,r,x}.{png,json} of one build (s = default,
// r = &tcn=round, x = &tcn=mixed) and mix.mts's json run on <capDir>/<link>_s (key "<link>_s").
//   node s3sheets.mjs <capDir> <mix.json> <outDir> <link>...
// Corners: every capped one (mixed-round first), then the tightest uncapped ones until 12. Each diff cluster
// (s vs r, s vs x; max channel step > 6, 8-neighbour, gap 4) goes to the nearest capped corner within 4 thread
// half-widths (or 12 px) of its box; the rest are listed as NOT AT A TIGHT CORNER and get their own sheet.
// Writes <outDir>/<link>_sheet_<p>.png (6 rows a page; columns s | r | x), <link>_other.png, <link>_changes.txt.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePNG, toRGB } from "../png.mjs";
const HERE = dirname(fileURLToPath(import.meta.url));
const [capDir, mixPath, outDir, ...links] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const mix = JSON.parse(readFileSync(mixPath, "utf8"));
const T = 6, G = 4, S = 8, PAGE = 6;
const load = (n) => ({ j: JSON.parse(readFileSync(join(capDir, `${n}.json`), "utf8")), img: toRGB(decodePNG(readFileSync(join(capDir, `${n}.png`)))) });
function clusters(a, b) {
  const W = a.img.W, H = a.img.H, d = new Uint8Array(W * H); let n = 0;
  for (let i = 0; i < W * H; i++) {
    let s = 0; for (let c = 0; c < 3; c++) s = Math.max(s, Math.abs(a.img.data[3 * i + c] - b.img.data[3 * i + c]));
    if (s > T) { d[i] = Math.min(255, s); n++; }
  }
  const seen = new Uint8Array(W * H), out = [];
  for (let i = 0; i < W * H; i++) {
    if (!d[i] || seen[i]) continue;
    const st = [i]; seen[i] = 1; let c = 0, mx = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, sx = 0, sy = 0;
    while (st.length) {
      const j = st.pop(); const x = j % W, y = (j / W) | 0; c++; mx = Math.max(mx, d[j]); sx += x; sy += y;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      for (let dy = -G; dy <= G; dy++) for (let dx = -G; dx <= G; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const k = Y * W + X; if (d[k] && !seen[k]) { seen[k] = 1; st.push(k); }
      }
    }
    out.push({ cx: Math.round(sx / c), cy: Math.round(sy / c), x0, y0, x1, y1, c, mx });
  }
  return { n, out };
}
const boxDist = (o, x, y) => Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.y0 - y, 0, y - o.y1));
const lines = [];
for (const link of links) {
  const m = mix[`${link}_s`]; if (!m) { lines.push(`${link}: no mix rows`); continue; }
  const cs = { s: load(`${link}_s`), r: load(`${link}_r`), x: load(`${link}_x`) };
  const gate = ["r", "x"].map((t) => (cs[t].j.hash !== cs.s.j.hash || JSON.stringify(cs[t].j.view) !== JSON.stringify(cs.s.j.view) ? `${t}: hash ${cs[t].j.hash} vs ${cs.s.j.hash}, view differs ${JSON.stringify(cs[t].j.view) !== JSON.stringify(cs.s.j.view)}` : null)).filter(Boolean);
  const tcn = ["s", "r", "x"].map((t) => `${t}=${cs[t].j.tcn}`).join(" ");
  lines.push(`== ${link}: h ${m.h} (${m.hp.toFixed(2)} device px), capped ${m.rows.length}, mixed keeps ${m.rows.filter((r) => r.mix).length}; tcn ${tcn}`);
  if (gate.length) { lines.push(`  REFUSED: ${gate.join("; ")}`); continue; }
  const Ratt = Math.max(12, 4 * m.hp);
  const capped = m.rows.map((r, i) => ({ ...r, i, kind: r.mix ? "capped, mixed round" : "capped, mixed sharp", pr: 0, px: 0 }));
  const diffs = { r: clusters(cs.s, cs.r), x: clusters(cs.s, cs.x) };
  const other = [];
  for (const t of ["r", "x"]) {
    for (const o of diffs[t].out) {
      let best = null, bd = Infinity;
      for (const c of capped) { const dd = Math.min(boxDist(o, c.vx, c.vy), boxDist(o, c.x, c.y)); if (dd < bd) { bd = dd; best = c; } }
      if (best && bd <= Ratt) { if (t === "r") best.pr += o.c; else best.px += o.c; }
      else other.push({ t, ...o });
    }
  }
  // pick the sheet's corners
  const pick = [...capped.filter((c) => c.mix), ...capped.filter((c) => !c.mix)];
  const near = (a, b) => Math.hypot(a.vx - b.vx, a.vy - b.vy) < 2 * m.hp;
  for (const c of m.all) {
    if (pick.length >= 12) break;
    if (c.cap || pick.some((p) => near(p, c))) continue;
    pick.push({ ...c, kind: "tight, not capped", pr: 0, px: 0 });
  }
  const half = Math.ceil(Math.max(8, 3 * m.hp));
  const imgs = ["s", "r", "x"].map((t) => join(capDir, `${link}_${t}.png`));
  for (let p = 0; p * PAGE < pick.length; p++) {
    const pts = pick.slice(p * PAGE, (p + 1) * PAGE).map((c) => `${Math.round((c.vx + c.x) / 2)},${Math.round((c.vy + c.y) / 2)}`).join(";");
    execFileSync(process.execPath, [join(HERE, "..", "sheet.mjs"), join(outDir, `${link}_sheet_${p}.png`), `${S}`, `${half}`, pts, ...imgs]);
  }
  lines.push(`  s vs r: ${diffs.r.n} px in ${diffs.r.out.length} places; s vs x: ${diffs.x.n} px in ${diffs.x.out.length} places; attribution radius ${Ratt.toFixed(1)} px`);
  lines.push(`  sheet rows (${pick.length}; page = row / ${PAGE}; columns sharp | round | mixed; crop half ${half} px):`);
  pick.forEach((c, k) => lines.push(`   ${String(k).padStart(2)} (${c.x},${c.y}) v (${c.vx},${c.vy}) th ${c.th} ${c.kind}${c.r0 !== undefined ? ` r0 ${c.r0} rc ${c.rc} sag ${c.sagWant} clr ${c.clr}` : ""} | px r ${c.pr} x ${c.px}`));
  const badMix = capped.filter((c) => !c.mix && c.px > 0);
  const quiet = capped.filter((c) => c.pr === 0);
  lines.push(`  mixed changed a corner it keeps sharp: ${badMix.length ? badMix.map((c) => c.i).join(",") : "none"}; capped corners with no px change under round: ${quiet.length}`);
  lines.push(`  NOT AT A TIGHT CORNER: ${other.length}${other.length ? "" : " (none)"}`);
  for (const o of other) lines.push(`   ${o.t} (${o.cx},${o.cy}) n ${o.c} box ${o.x0},${o.y0},${o.x1},${o.y1} max ${o.mx}`);
  if (other.length) {
    const pts = other.slice(0, 12).map((o) => `${o.cx},${o.cy}`).join(";");
    execFileSync(process.execPath, [join(HERE, "..", "sheet.mjs"), join(outDir, `${link}_other.png`), "4", `${Math.max(half, 16)}`, pts, ...imgs]);
  }
}
writeFileSync(join(outDir, "changes.txt"), lines.join("\n") + "\n");
console.log(lines.filter((l) => /^==|REFUSED|NOT AT|mixed changed|s vs r/.test(l)).join("\n"));

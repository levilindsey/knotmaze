// K1715: compare two shots of shots.mjs: pixels (count, max, level histogram, bbox) and every dumped gf input
// (tables, gw, renderer clocks, gf stats scalars, texture shadows matched by (w, h, ifmt, ordinal), program
// uniforms matched by source hash). Prints only what differs.
//   node cmp.mjs <dir> <tagA> <tagB> [--px-only]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodePNG } from "../diag1206/pulses/png.mjs";

const [, , dir, A, B, flag] = process.argv;
const pa = decodePNG(readFileSync(join(dir, `${A}.png`))), pb = decodePNG(readFileSync(join(dir, `${B}.png`)));
let n = 0, max = 0; const hist = {}; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
for (let y = 0; y < pa.H; y++) for (let x = 0; x < pa.W; x++) {
  const i = y * pa.W + x; let m = 0;
  for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(pa.data[i * pa.ch + c] - pb.data[i * pb.ch + c]));
  if (m) { n++; hist[m] = (hist[m] ?? 0) + 1; if (m > max) max = m; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
}
const H = Object.entries(hist).sort((a, b) => +a[0] - +b[0]).slice(0, 8).map(([k, v]) => `${k}:${v}`).join(",");
console.log(`PX ${A} vs ${B}: ${n} px, max ${max}, hist {${H}}${n ? ` bbox ${x0},${y0}-${x1},${y1}` : ""}`);
if (flag === "--px-only") process.exit(0);
const ja = JSON.parse(readFileSync(join(dir, `${A}.json`), "utf8")), jb = JSON.parse(readFileSync(join(dir, `${B}.json`), "utf8"));
const show = (v) => { const s = JSON.stringify(v); return s && s.length > 90 ? s.slice(0, 90) + "..." : s; };
const objDiff = (label, a = {}, b = {}) => {
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]); const out = [];
  for (const k of keys) if (JSON.stringify(a?.[k]) !== JSON.stringify(b?.[k])) out.push(`  ${label}.${k}: ${show(a?.[k])} | ${show(b?.[k])}`);
  return out;
};
const lines = [];
for (const k of ["hash", "simTime", "stamp", "lost", "gfWaitS"]) if (JSON.stringify(ja[k]) !== JSON.stringify(jb[k])) lines.push(`  ${k}: ${show(ja[k])} | ${show(jb[k])}`);
if (JSON.stringify(ja.view) !== JSON.stringify(jb.view)) lines.push(`  view: ${show(ja.view)} | ${show(jb.view)}`);
lines.push(...objDiff("rk", ja.rk, jb.rk), ...objDiff("tables", ja.tables, jb.tables), ...objDiff("gw", ja.gw, jb.gw), ...objDiff("gf", ja.gf, jb.gf));
const statLines = objDiff("stats", ja.stats, jb.stats);
console.log(lines.join("\n"));
console.log(`  (stats scalars differing: ${statLines.length}; first 12)`); console.log(statLines.slice(0, 12).join("\n"));
// textures
const key = (t) => `${t.w}x${t.h}/${t.ifmt.toString(16)}`;
const group = (tex) => { const g = new Map(); for (const t of tex) { const k = key(t); if (!g.has(k)) g.set(k, []); g.get(k).push(t); } return g; };
const ga = group(ja.spy.tex), gb = group(jb.spy.tex);
const tl = [];
for (const [k, la] of ga) {
  const lb = gb.get(k) ?? [];
  if (la.length !== lb.length) tl.push(`  tex ${k}: count ${la.length} | ${lb.length}`);
  for (let i = 0; i < Math.min(la.length, lb.length); i++) {
    const a = la[i], b = lb[i];
    if (a.hash !== b.hash) tl.push(`  tex ${k}#${i} (id ${a.id}|${b.id}) hash ${a.hash}|${b.hash} up ${a.up}|${b.up} lastSim ${a.lastSim?.toFixed?.(3)}|${b.lastSim?.toFixed?.(3)} lastF ${a.lastF}|${b.lastF}`);
  }
}
for (const k of gb.keys()) if (!ga.has(k)) tl.push(`  tex ${k}: only in B (${gb.get(k).length})`);
console.log(`  textures: A ${ja.spy.tex.length} B ${jb.spy.tex.length}, differing/unmatched ${tl.length}${ja.spy.err || jb.spy.err ? ` spyErr ${ja.spy.err}|${jb.spy.err}` : ""}`);
console.log(tl.slice(0, 20).join("\n"));
// programs
const pm = (ps) => { const m = new Map(); for (const p of ps) { const k = p.src; if (!m.has(k)) m.set(k, []); m.get(k).push(p); } return m; };
const ma = pm(ja.spy.progs), mb = pm(jb.spy.progs);
const ul = [];
for (const [k, la] of ma) {
  const lb = mb.get(k);
  if (!lb) { ul.push(`  prog ${k} (len ${la[0].srcLen}): only in A`); continue; }
  for (let i = 0; i < Math.min(la.length, lb.length); i++) {
    const d = objDiff(`prog ${k}#${i}.u`, la[i].u, lb[i].u);
    ul.push(...d);
  }
}
for (const k of mb.keys()) if (!ma.has(k)) ul.push(`  prog ${k} (len ${mb.get(k)[0].srcLen}): only in B`);
console.log(`  programs: A ${ja.spy.progs.length} B ${jb.spy.progs.length}, uniform diffs ${ul.length}`);
console.log(ul.slice(0, 25).join("\n"));

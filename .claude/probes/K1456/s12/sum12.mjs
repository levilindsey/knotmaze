// K1456 S12: per-run values and medians of t12.mjs's JSON files (t12-<pre><i>-<tag>-<link>.json), by tag and link.
//   node sum12.mjs <dir> [filterRegex]
// Columns (seconds, page clock): pass1 = gf's first pass; shown = the loader's hide; all = the compile worker's "all";
// w1 = warm-up wave 1 done; def = the deferred ribbon group's submit-done; gapS = the longest rAF gap after shown (ms);
// gapP = the longest after pass1 (ms); maxGap = the longest anywhere (ms).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const [, , dir, filt] = process.argv;
const re = filt ? new RegExp(filt) : null;
const rows = [];
for (const f of readdirSync(dir).filter((x) => /^t12-.*\.json$/.test(x) && (!re || re.test(x))).sort()) {
  const m = f.match(/^t12-(.*?[a-z])(\d+)-([^-]+)-(.+)\.json$/);
  if (!m) continue;
  const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const K = j.k ?? { wk: { done: [] }, fg: [] };
  const all = (K.wk.done.find((d) => d.all) ?? { t: -1 }).t;
  const mg = (from) => (from > 0 ? K.fg.filter(([t]) => t >= from).reduce((a, [, g]) => Math.max(a, g), 0) : null);
  const W = j.warm;
  rows.push({ f, pre: m[1], i: +m[2], tag: m[3], lk: m[4], pass1: K.pass1, shown: K.shown, all, w1: W?.w1?.done ?? -1,
    dsub: W?.def?.sub ?? -1, ddone: W?.def?.done ?? -1, dn: W?.def?.n ?? 0, own: W?.own, gapS: mg(K.shown), gapP: mg(K.pass1),
    maxGap: K.fg.reduce((a, [, g]) => Math.max(a, g), 0), fb: j.fallback ?? "", drop: K.drop, capped: !!j.capped, err: j.errors?.length ?? 0 });
}
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const med = (a) => { const v = a.filter((x) => x != null && x >= 0).sort((p, q) => p - q); if (!v.length) return null; const h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
const groups = new Map();
for (const r of rows) { const k = `${r.lk} ${r.tag}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
for (const [k, g] of [...groups].sort()) {
  console.log(`== ${k} (${g.length})`);
  for (const r of g) console.log(`  ${r.pre}${r.i} pass1 ${s(r.pass1)} shown ${s(r.shown)} all ${s(r.all)} w1 ${s(r.w1)} def ${r.dn}:${s(r.dsub)}-${s(r.ddone)}${r.own ? "" : " page"} gapS ${r.gapS ?? "-"} gapP ${r.gapP ?? "-"} maxGap ${r.maxGap}${r.fb ? " fb " + String(r.fb).slice(0, 30) : ""}${r.drop > 0 ? " drop " + s(r.drop) : ""}${r.capped ? " CAPPED" : ""}${r.err ? " err" : ""}`);
  console.log(`  median pass1 ${s(med(g.map((r) => r.pass1)))} shown ${s(med(g.map((r) => r.shown)))} all ${s(med(g.map((r) => r.all)))} defDone ${s(med(g.map((r) => r.ddone)))} gapS ${med(g.map((r) => r.gapS)) ?? "-"} maxGap ${med(g.map((r) => r.maxGap))}`);
}

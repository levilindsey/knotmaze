// K1805 s11e (sum11e.mjs): drag10.mjs rows (GPUT=1 or not) per link, kind and build tag, PAIRED by round: for each
// phase (drag, rest) the median over rounds of the rAF frame (med / p95 / fps), the ticker's main-thread ms (p50 / p95 /
// mean), and with GPUT each WebGPU render pass's GPU ms (median of the load's passes) and GPU ms a second, plus the
// per-submit sum (all passes of one submit). Then new - old per round (tags given by --old / --new) with the median,
// min and max of the paired differences.
//   node sum11e.mjs <out.json>... [--old m] [--new n]
import { readFileSync } from "node:fs";
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const OLD = opt("--old", "m"), NEW = opt("--new", "n");
const files = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
const rows = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((r) => r.counted);
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "-");
// round index per (tag, link, kind), in file order
const seen = new Map();
for (const r of rows) { const k = `${r.tag} ${r.link} ${r.kind}`; r.round = seen.get(k) ?? 0; seen.set(k, r.round + 1); }
const metrics = (ph) => [
  [`${ph} frame med`, (r) => r[ph].raf.med], [`${ph} frame p95`, (r) => r[ph].raf.p95], [`${ph} fps`, (r) => r[ph].raf.fps],
  [`${ph} tick p50`, (r) => r[ph].tick?.p50], [`${ph} tick p95`, (r) => r[ph].tick?.p95], [`${ph} tick mean`, (r) => r[ph].tick?.mean],
  [`${ph} passes/s`, (r) => r[ph].passesPerS], [`${ph} sim/wall`, (r) => r[ph].simWall], [`${ph} glGpu med`, (r) => r[ph].glGpu?.med],
];
const gpuKeys = (ph) => [...new Set(rows.flatMap((r) => Object.keys(r[ph]?.wgGpu ?? {})))].sort();
for (const link of [...new Set(rows.map((r) => r.link))]) for (const kind of [...new Set(rows.map((r) => r.kind))]) {
  const sel = rows.filter((r) => r.link === link && r.kind === kind); if (!sel.length) continue;
  console.log(`\n== ${link} ${kind}: n ${OLD} ${sel.filter((r) => r.tag === OLD).length}, ${NEW} ${sel.filter((r) => r.tag === NEW).length}; backends ${[...new Set(sel.map((r) => r.backend))].join(",")}; lost ${sel.reduce((s, r) => s + (r.lost || 0), 0)}`);
  console.log("metric".padEnd(44) + `${OLD} med`.padStart(10) + `${NEW} med`.padStart(10) + "   paired new-old: med [min, max]   per round");
  const lines = [];
  for (const ph of ["drag", "rest"]) {
    for (const [name, g] of metrics(ph)) lines.push([name, g]);
    for (const k of gpuKeys(ph)) {
      lines.push([`${ph} GPU ${k} med ms`, (r) => r[ph].wgGpu?.[k]?.med]);
      lines.push([`${ph} GPU ${k} ms/s`, (r) => r[ph].wgGpu?.[k]?.msPerS]);
    }
  }
  for (const [name, g] of lines) {
    const val = (r) => { try { const v = g(r); return v == null ? NaN : +v; } catch { return NaN; } };
    const o = sel.filter((r) => r.tag === OLD), n = sel.filter((r) => r.tag === NEW);
    const mo = med(o.map(val)), mn = med(n.map(val));
    if (!Number.isFinite(mo) && !Number.isFinite(mn)) continue;
    const d = []; for (const a of n) { const b = o.find((x) => x.round === a.round); if (b) d.push(val(a) - val(b)); }
    const ds = d.filter(Number.isFinite);
    console.log(name.padEnd(44) + f(mo).padStart(10) + f(mn).padStart(10) + `   ${f(med(ds))} [${f(Math.min(...ds))}, ${f(Math.max(...ds))}]`.padEnd(30) + "   " + d.map((x) => f(x)).join(" "));
  }
  const errs = sel.flatMap((r) => (r.errors ?? []).filter((e) => !/^info:/.test(e)));
  if (errs.length) console.log(`errors: ${errs.length}: ${errs.slice(0, 3).join(" | ")}`);
}

// K1456 S16: gf pass GPU time (gpuGf, ms per gf pass) at rest and mid-drag, per build over drag10's rounds.
//   node drag16.mjs <drag10 out dir>     (files drag-<tag>-r<n>.json)
import { readFileSync, readdirSync } from "node:fs";
const dir = process.argv[2]; const by = {};
for (const f of readdirSync(dir).filter((f) => /^drag-\w+-r\d+\.json$/.test(f)).sort()) {
  const [, tag, r] = f.match(/^drag-(\w+)-r(\d+)\.json$/); const j = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  for (const ph of ["rest", "drag"]) { const g = j[ph]?.gpuGf; if (!g) continue; ((by[tag] ??= {})[ph] ??= []).push({ r: +r, mean: g.mean, p50: g.p50, p95: g.p95, n: g.n, fps: j[ph].fps }); }
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
for (const ph of ["rest", "drag"]) {
  const out = {};
  for (const [tag, o] of Object.entries(by)) { const v = o[ph] ?? []; out[tag] = { meanMed: med(v.map((x) => x.mean)), p50Med: med(v.map((x) => x.p50)), means: v.map((x) => x.mean), p50s: v.map((x) => x.p50), n: v.map((x) => x.n) };
    console.log(`${ph} ${tag}: mean per round ${out[tag].means.join(" ")} (median ${out[tag].meanMed}); p50 ${out[tag].p50s.join(" ")} (median ${out[tag].p50Med}); passes ${out[tag].n.join(" ")}`); }
  const tags = Object.keys(out); if (tags.length === 2) { const [a, b] = tags; console.log(`${ph} ${b}/${a}: mean ${(out[b].meanMed / out[a].meanMed * 100).toFixed(1)}%, p50 ${(out[b].p50Med / out[a].p50Med * 100).toFixed(1)}%`); }
}

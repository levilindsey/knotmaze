// K1456 S19: drag10's runs (drag-<tag>-r<k>.json) as gf pass ms (the GPU timer, gpuGf) at rest and mid-drag: each
// run's mean and p50, then per tag the median of the runs' means and its ratio to the first tag's.
//   node dsum19.mjs <drag dir>
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2];
const runs = {};
for (const f of readdirSync(dir).filter((x) => /^drag-.+-r\d+\.json$/.test(x)).sort()) {
  const [, tag, r] = f.match(/^drag-(.+)-r(\d+)\.json$/);
  const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const g = (ph) => j[ph]?.gpuGf ?? {};
  const host = j.drag?.host?.kind ?? "?";
  (runs[tag] ??= []).push({ r: +r, rest: g("rest").mean, drag: g("drag").mean, rp: g("rest").p50, dp: g("drag").p50, lost: j.lostTotal, fpsD: j.drag?.fps, host });
  console.log(`${tag} r${r} host ${host} rest ${g("rest").mean} (p50 ${g("rest").p50}) drag ${g("drag").mean} (p50 ${g("drag").p50}) lost ${j.lostTotal} dragfps ${j.drag?.fps} sim/wall ${j.drag?.simPerWall}`);
}
const med = (a) => { const s = [...a].filter((x) => x != null).sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const tags = Object.keys(runs); const b = tags[0];
for (const t of tags) {
  const R = med(runs[t].map((x) => x.rest)); const D = med(runs[t].map((x) => x.drag));
  const R0 = med(runs[b].map((x) => x.rest)); const D0 = med(runs[b].map((x) => x.drag));
  const F = med(runs[t].map((x) => x.fpsD)); const hosts = [...new Set(runs[t].map((x) => x.host))].join("/");
  console.log(`${t}: n ${runs[t].length} host ${hosts} rest med ${R.toFixed(2)} (${(100 * (R / R0 - 1)).toFixed(1)}%) drag med ${D.toFixed(2)} (${(100 * (D / D0 - 1)).toFixed(1)}%) dragfps med ${F}`);
}

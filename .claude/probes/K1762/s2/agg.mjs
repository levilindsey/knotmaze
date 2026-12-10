// K1762 s2: gf pass ms per build over drag10 runs (drag-<tag>-r<n>.json, warm-ups skipped): median over runs of
// rest.gpuGf.p50 / mean and drag.gpuGf.p50 / mean, each against tag m, plus every run's values.
//   node agg.mjs <dir>...
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const by = {};
for (const d of process.argv.slice(2)) for (const f of readdirSync(d)) {
  const m = f.match(/^drag-(\w+)-r\d+\.json$/); if (!m) continue;
  let j; try { j = JSON.parse(readFileSync(join(d, f), "utf8")); } catch { continue; }
  const g = (ph, k) => j?.[ph]?.gpuGf?.[k];
  (by[m[1]] ??= []).push({ f, rp: g("rest", "p50"), rm: g("rest", "mean"), dp: g("drag", "p50"), dm: g("drag", "mean"), rn: g("rest", "n"), dn: g("drag", "n") });
}
const med = (a) => { const v = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); if (!v.length) return NaN; const i = v.length >> 1; return v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2; };
const K = ["rp", "rm", "dp", "dm"]; const M = {};
for (const t of Object.keys(by)) M[t] = Object.fromEntries(K.map((k) => [k, med(by[t].map((r) => r[k]))]));
console.log("tag  n  rest.p50  rest.mean  drag.p50  drag.mean   (vs m)");
for (const t of Object.keys(by)) {
  const pc = (k) => (M.m && t !== "m" ? ` ${(((M[t][k] / M.m[k]) - 1) * 100).toFixed(1)}%` : "");
  console.log(`${t.padEnd(4)} ${by[t].length}  ` + K.map((k) => `${M[t][k].toFixed(2)}${pc(k)}`).join("  "));
}
for (const t of Object.keys(by)) console.log(`${t}: ` + by[t].map((r) => `[${K.map((k) => r[k]?.toFixed(1)).join(" ")}]`).join(" "));

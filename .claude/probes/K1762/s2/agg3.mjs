// K1762 s2: the three-build rise check's split, per build (median over drag11 runs, warm-ups skipped), at rest and
// mid-drag: gf's pass (gpuGf p50 / mean / n), the other GPU work (gpuOther), frames and fps, rAF ms, gf's passes,
// rebuilds and composites, gf's CPU tables / keys / work ms, physics ms per s, the view (canvas size), and the
// load's gf stats. What differs between builds beyond the pass is where a cost would come from.
//   node agg3.mjs <dir>...
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const by = {};
for (const d of process.argv.slice(2)) for (const f of readdirSync(d)) {
  const m = f.match(/^drag-(\w+)-r\d+\.json$/); if (!m) continue;
  try { (by[m[1]] ??= []).push(JSON.parse(readFileSync(join(d, f), "utf8"))); } catch { /* unfinished run */ }
}
const med = (a) => { const v = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); if (!v.length) return NaN; const i = v.length >> 1; return v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2; };
const F = {
  "gf.p50": (p) => p.gpuGf?.p50, "gf.mean": (p) => p.gpuGf?.mean, "gf.n": (p) => p.gpuGf?.n,
  "oth.mean": (p) => p.gpuOther?.mean, "oth.n": (p) => p.gpuOther?.n, frames: (p) => p.frames, fps: (p) => p.fps,
  "raf.p50": (p) => p.rafMs?.p50, "int.p50": (p) => p.interval?.p50, passes: (p) => p.gfPasses, rebuilds: (p) => p.gfRebuilds,
  comps: (p) => p.gfComposites, "tables": (p) => p.gf?.tablesMs?.mean, "keys": (p) => p.gf?.keysMs?.mean,
  "work": (p) => p.gf?.workMs?.mean, "gpuMs/s": (p) => p.gpuMsPerS, "phys/s": (p) => p.physMsPerS, "app/f": (p) => p.appCostMsPerFrame,
  "busy%": (p) => p.cdp?.mainBusyPct, asleep: (p) => (p.asleep ? 1 : 0),
};
const tags = Object.keys(by);
for (const ph of ["rest", "drag"]) {
  console.log(`--- ${ph}: ` + tags.map((t) => `${t}(${by[t].length})`).join(" "));
  for (const [k, g] of Object.entries(F)) console.log(k.padEnd(9) + tags.map((t) => med(by[t].map((j) => g(j[ph] ?? {}))).toFixed(2).padStart(10)).join(""));
}
for (const t of tags) {
  const j = by[t][0];
  console.log(`${t}: view ${JSON.stringify(j.view)} query ${j.query}`);
  console.log(`   load ${JSON.stringify(j.load ?? {}).slice(0, 400)}`);
}

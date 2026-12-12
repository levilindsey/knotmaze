// K1773: a .cpuprofile's self time inside one source file, split into line regions (through the build's sourcemaps).
// LIMITED: Chrome's CDP profiles of the physics WORKER carried only function-start positionTicks (every tick on a
// function's first line), so this split nothing there; nlines73.mjs (a Node --cpu-prof of bench73) is the line split.
// Needs an UNMINIFIED build (vite build --minify false --sourcemap): positionTicks carry lines, not columns.
//   node lines73.mjs <buildDir> <a.cpuprofile> <file-suffix> <label=from-to>...
// e.g. node lines73.mjs $env:TEMP\k1773-prev\u1 x.cpuprofile src/physics/forces.ts box=640-660 topo=661-694
// Each region sums the ticks whose generated line maps (first mapping on that line) into [from, to] of the file;
// prints ms, % of the thread's busy time and % of the file's self time. Unmatched lines of the file land in "other".
import fs from "node:fs"; import path from "node:path";
import { SourceMapConsumer } from "source-map-js";
const [, , dir, file, suffix, ...regArgs] = process.argv;
const regions = regArgs.map((r) => { const [k, v] = r.split("="); const [a, b] = v.split("-").map(Number); return { k, a, b, ticks: 0 }; });
const prof = JSON.parse(fs.readFileSync(file, "utf8"));
const lineMaps = new Map();
const lineMapFor = (url) => {
  const b = path.basename((url || "").split("?")[0]); if (!b.endsWith(".js")) return null;
  if (!lineMaps.has(b)) {
    const m = path.join(dir, "assets", b + ".map"); let lm = null;
    if (fs.existsSync(m)) {
      lm = new Map();
      new SourceMapConsumer(JSON.parse(fs.readFileSync(m, "utf8"))).eachMapping((e) => {
        if (e.source && !lm.has(e.generatedLine)) lm.set(e.generatedLine, { src: e.source, line: e.originalLine });
      });
    }
    lineMaps.set(b, lm);
  }
  return lineMaps.get(b);
};
let totalTicks = 0, idleTicks = 0, fileTicks = 0, other = 0;
const counts = new Map(); for (const s of prof.samples) counts.set(s, (counts.get(s) ?? 0) + 1);
for (const n of prof.nodes) {
  const hits = counts.get(n.id) ?? 0; totalTicks += hits;
  if (n.callFrame.functionName === "(idle)") { idleTicks += hits; continue; }
  const lm = lineMapFor(n.callFrame.url); if (!lm || !n.positionTicks) continue;
  for (const pt of n.positionTicks) {
    const o = lm.get(pt.line); if (!o || !o.src.replace(/\\/g, "/").endsWith(suffix)) continue;
    fileTicks += pt.ticks;
    const r = regions.find((q) => o.line >= q.a && o.line <= q.b);
    if (r) r.ticks += pt.ticks; else other += pt.ticks;
  }
}
const msPerTick = (prof.endTime - prof.startTime) / 1000 / totalTicks;
const busy = totalTicks - idleTicks;
const row = (k, t) => console.log(`${k.padEnd(14)} ${(t * msPerTick).toFixed(0).padStart(7)} ms ${(100 * t / busy).toFixed(1).padStart(6)} % busy ${(100 * t / fileTicks).toFixed(1).padStart(6)} % file`);
console.log(`busy ${(busy * msPerTick).toFixed(0)} ms of ${(totalTicks * msPerTick).toFixed(0)}; ${suffix} self ${(fileTicks * msPerTick).toFixed(0)} ms`);
for (const r of regions) row(`${r.k} ${r.a}-${r.b}`, r.ticks);
row("other", other);

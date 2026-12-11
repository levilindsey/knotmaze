// K1774 s1: line-level self time in one source file from a cpuprofile's positionTicks (needs an UNMINIFIED sourcemapped
// build: `npx vite build --sourcemap --minify false`). Ticks are scaled to ms by each node's self time.
//   node lt74.mjs <buildDir> <a.cpuprofile> [match=gf_look.ts] [top=30]
import fs from "node:fs"; import path from "node:path";
import { SourceMapConsumer } from "source-map-js";
const [, , dir, file, match = "gf_look.ts", topS = "30"] = process.argv;
const prof = JSON.parse(fs.readFileSync(file, "utf8"));
const maps = new Map();
const mapFor = (url) => {
  const b = path.basename((url || "").split("?")[0]); if (!b.endsWith(".js")) return null;
  if (!maps.has(b)) { const m = path.join(dir, "assets", b + ".map"); maps.set(b, fs.existsSync(m) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(m, "utf8"))) : null); }
  return maps.get(b);
};
const self = new Map(); for (const n of prof.nodes) self.set(n.id, 0);
for (let i = 0; i < prof.samples.length; i++) self.set(prof.samples[i], self.get(prof.samples[i]) + (prof.timeDeltas[i + 1] ?? 0) / 1000);
const byLine = new Map(); let tot = 0;
for (const n of prof.nodes) {
  const m = mapFor(n.callFrame.url); if (!m || !n.positionTicks?.length) continue;
  const fo = m.originalPositionFor({ line: n.callFrame.lineNumber + 1, column: n.callFrame.columnNumber });
  if (!(fo.source || "").includes(match)) continue;
  const nt = n.positionTicks.reduce((a, p) => a + p.ticks, 0), ms = self.get(n.id);
  for (const p of n.positionTicks) {
    let o = m.originalPositionFor({ line: p.line, column: 0, bias: SourceMapConsumer.LEAST_UPPER_BOUND });
    if (!o.source) o = m.originalPositionFor({ line: p.line, column: 0 });
    const k = (o.source || "").includes(match) ? `${o.line}` : `?${p.line}`;
    const v = ms * p.ticks / nt; tot += v;
    byLine.set(k, (byLine.get(k) ?? 0) + v);
  }
}
console.log(`${path.basename(file)}: ${match} self with ticks ${tot.toFixed(0)} ms`);
for (const [k, v] of [...byLine.entries()].sort((a, b) => b[1] - a[1]).slice(0, +topS)) console.log(`${v.toFixed(0).padStart(6)} ms  ${match}:${k}`);

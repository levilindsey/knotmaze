// K1773: line regions of one source file in a NODE cpuprofile taken through scripts/run_node.mjs (Vite SSR loader).
// The profile's lines are those of Vite's SSR transform of the file (the module runner keeps its wrapper on line 1),
// so this re-runs the same transform here and maps each line through its inline sourcemap to the .ts line.
//   node --cpu-prof --cpu-prof-dir=<dir> scripts/run_node.mjs .claude/probes/K1773/bench73.ts . . 1 A
//   node .claude/probes/K1773/nlines73.mjs <a.cpuprofile> <root> src/physics/forces.ts <label=from-to>...
import fs from "node:fs"; import path from "node:path";
import { createServer } from "vite";
import { SourceMapConsumer } from "source-map-js";
const [, , profPath, root, rel, ...regArgs] = process.argv;
const regions = regArgs.map((r) => { const [k, v] = r.split("="); const [a, b] = v.split("-").map(Number); return { k, a, b, ticks: 0 }; });
const abs = path.resolve(root, rel).replace(/\\/g, "/");
const server = await createServer({ configFile: false, root: path.resolve(root), logLevel: "error", server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] } });
const tr = await server.transformRequest("/@fs/" + abs, { ssr: true });
await server.close();
const map = new SourceMapConsumer(tr.map);
const lm = new Map();
map.eachMapping((e) => { if (!lm.has(e.generatedLine)) lm.set(e.generatedLine, e.originalLine); });
const prof = JSON.parse(fs.readFileSync(profPath, "utf8"));
const base = path.basename(rel);
let total = 0, fileTicks = 0, other = 0, idle = 0;
const fnTicks = new Map(); const others = new Map();
for (const n of prof.nodes) {
  const hits = n.hitCount ?? 0; total += hits;
  if (n.callFrame.functionName === "(idle)") idle += hits;
  if (!n.callFrame.url.replace(/\\/g, "/").endsWith(base)) continue;
  fnTicks.set(n.callFrame.functionName, (fnTicks.get(n.callFrame.functionName) ?? 0) + hits);
  for (const pt of n.positionTicks ?? []) {
    fileTicks += pt.ticks;
    // A line with no mapping of its own (a closing brace, a loop's back edge) takes the nearest mapped line above.
    let g = pt.line; while (g > 0 && !lm.has(g)) g--;
    const ol = lm.get(g);
    const r = ol == null ? null : regions.find((q) => ol >= q.a && ol <= q.b);
    if (r) r.ticks += pt.ticks; else { other += pt.ticks; const key = `${n.callFrame.functionName} gen ${pt.line} -> ts ${ol ?? "?"}`; others.set(key, (others.get(key) ?? 0) + pt.ticks); }
  }
}
const busy = total - idle;
const row = (k, t) => console.log(`${k.padEnd(22)} ${(100 * t / busy).toFixed(1).padStart(6)} % busy ${(100 * t / fileTicks).toFixed(1).padStart(6)} % file`);
console.log(`ticks ${total}, busy ${busy}, ${base} ${fileTicks}`);
for (const [k, v] of [...fnTicks].sort((a, b) => b[1] - a[1]).slice(0, 8)) row(`fn ${k}`, v);
for (const r of regions) row(`${r.k} ${r.a}-${r.b}`, r.ticks);
row("other lines", other);
for (const [k, v] of [...others].sort((a, b) => b[1] - a[1]).slice(0, 6)) row(`  ${k}`, v);

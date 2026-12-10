// K1771 s1: a .cpuprofile's self time by ORIGINAL source file and function (through the build's sourcemaps).
//   node prof71.mjs <buildDir> <a.cpuprofile> [top=25]
// Each sampled frame's (url, line, column) maps to src file + the original name at the function's start; self ms per
// file and per (file, function), busy = non-idle. Frames without a map (Chrome, extensions) group by their url.
import fs from "node:fs"; import path from "node:path";
import { SourceMapConsumer } from "source-map-js";
const [, , dir, file, topS = "25"] = process.argv; const TOP = +topS;
const prof = JSON.parse(fs.readFileSync(file, "utf8"));
const maps = new Map();
const mapFor = (url) => {
  const b = path.basename((url || "").split("?")[0]); if (!b.endsWith(".js")) return null;
  if (!maps.has(b)) { const m = path.join(dir, "assets", b + ".map"); maps.set(b, fs.existsSync(m) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(m, "utf8"))) : null); }
  return maps.get(b);
};
const nodes = new Map(prof.nodes.map((n) => [n.id, n]));
const where = new Map();
const keyOf = (n) => {
  if (where.has(n.id)) return where.get(n.id);
  const f = n.callFrame; let k;
  if (["(idle)", "(program)", "(garbage collector)", "(root)"].includes(f.functionName)) k = { file: f.functionName, fn: "" };
  else {
    const m = mapFor(f.url);
    if (m) { const o = m.originalPositionFor({ line: f.lineNumber + 1, column: f.columnNumber });
      const src = (o.source || "?").replace(/^.*?(src\/|node_modules\/)/, "$1").replace(/^(node_modules\/(@[^/]+\/)?[^/]+).*/, "$1");
      k = { file: src, fn: `${o.name ?? f.functionName ?? "(anon)"}:${o.line}` };
    } else k = { file: path.basename((f.url || "native").split("?")[0]) || "native", fn: f.functionName || "(anon)" };
  }
  where.set(n.id, k); return k;
};
const byFile = new Map(), byFn = new Map(); let total = 0, idle = 0;
for (let i = 0; i < prof.samples.length; i++) {
  const dt = (prof.timeDeltas[i + 1] ?? 0) / 1000; total += dt;
  const k = keyOf(nodes.get(prof.samples[i]));
  if (k.file === "(idle)") { idle += dt; continue; }
  byFile.set(k.file, (byFile.get(k.file) ?? 0) + dt);
  const fk = `${k.file} ${k.fn}`; byFn.set(fk, (byFn.get(fk) ?? 0) + dt);
}
const busy = total - idle;
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(6)} ms ${(100 * v / busy).toFixed(1).padStart(5)}%  ${k}`);
console.log(`${path.basename(file)}: total ${total.toFixed(0)} ms, busy ${busy.toFixed(0)} ms (${(100 * busy / total).toFixed(1)}%)`);
console.log("-- self by file"); for (const l of top(byFile, 14)) console.log(l);
console.log("-- self by function"); for (const l of top(byFn, TOP)) console.log(l);

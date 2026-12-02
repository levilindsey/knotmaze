// K1650 s2: the call tree (inclusive ms) of a CPU profile's k-th longest busy run (no idle/program sample inside).
//   node prof_tree.mjs <x.cpuprofile> [rank=1] [minMs=0.4] [depth=14]
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const [, , file, rank = "1", minMs = "0.4", depth = "14"] = process.argv;
const p = JSON.parse(readFileSync(file, "utf8"));
const nodes = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const name = (id) => { const f = nodes.get(id).callFrame; return (f.functionName || "(anon)") + (f.url ? ` ${basename(f.url.split("?")[0])}:${f.lineNumber + 1}:${f.columnNumber + 1}` : ""); };
const runs = []; let cur = null; let t = p.startTime / 1000;
for (let k = 0; k < p.samples.length; k++) {
  t += (p.timeDeltas[k] ?? 0) / 1000; const dt = (p.timeDeltas[k + 1] ?? 0) / 1000;
  const fn = nodes.get(p.samples[k]).callFrame.functionName;
  if (fn !== "(idle)" && fn !== "(program)") { if (!cur) cur = { start: t, ms: 0, ids: [] }; cur.ms += dt; cur.ids.push([p.samples[k], dt]); }
  else if (cur) { runs.push(cur); cur = null; }
}
if (cur) runs.push(cur);
runs.sort((a, b) => b.ms - a.ms);
const r = runs[+rank - 1];
console.log(`run rank ${rank}: ${r.ms.toFixed(1)} ms at ${(r.start - p.startTime / 1000).toFixed(0)} ms into the profile (${runs.length} runs)`);
// Build the run's tree from root paths.
const root = { k: "(root)", ms: 0, kids: new Map() };
for (const [sid, dt] of r.ids) {
  const path = []; let id = sid; while (id != null) { path.push(id); id = parent.get(id); }
  path.reverse(); let nd = root; nd.ms += dt;
  for (const id of path.slice(1)) { const k = name(id); let c = nd.kids.get(k); if (!c) { c = { k, ms: 0, kids: new Map() }; nd.kids.set(k, c); } c.ms += dt; nd = c; }
}
const pr = (nd, d) => {
  if (d > +depth) return;
  for (const c of [...nd.kids.values()].sort((a, b) => b.ms - a.ms)) {
    if (c.ms < +minMs) continue;
    console.log(`${"  ".repeat(d)}${c.ms.toFixed(2).padStart(7)}  ${c.k}`);
    pr(c, d + 1);
  }
};
pr(root, 0);

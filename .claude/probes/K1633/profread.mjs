// read a .cpuprofile and print the top self-time functions
import { readFileSync } from "node:fs";
const p = JSON.parse(readFileSync(process.argv[2], "utf8"));
const self = new Map();
const nodes = new Map(p.nodes.map((n) => [n.id, n]));
for (let i = 0; i < p.samples.length; i++) {
  const id = p.samples[i], d = p.timeDeltas[i] ?? 0;
  self.set(id, (self.get(id) ?? 0) + d);
}
const byFn = new Map();
for (const [id, t] of self) {
  const n = nodes.get(id); if (!n) continue;
  const f = n.callFrame;
  const name = (f.functionName || "(anon)") + " @" + (f.url || "").split("/").slice(-2).join("/") + ":" + (f.lineNumber + 1);
  byFn.set(name, (byFn.get(name) ?? 0) + t);
}
const tot = [...byFn.values()].reduce((a, b) => a + b, 0);
[...byFn.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, t]) => console.log((t / 1000).toFixed(1).padStart(8), "ms", (100 * t / tot).toFixed(1).padStart(5), "%", k));
console.log("total", (tot / 1000).toFixed(1), "ms");

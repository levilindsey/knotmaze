// K1773 s2: per-function self time per substep from CPU profiles, side by side.
//   node prof_cmp.mjs <label>=<file.cpuprofile>@<substeps> ...   (substeps in the profile's window)
import { readFileSync } from "node:fs";
const cols = process.argv.slice(2).map((a) => {
  const [label, rest] = a.split("="); const [file, subs] = rest.split("@");
  const p = JSON.parse(readFileSync(file, "utf8"));
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const self = new Map(); let total = 0, idle = 0;
  for (let i = 0; i < p.samples.length; i++) {
    const cf = byId.get(p.samples[i]).callFrame; const d = (p.timeDeltas[i + 1] ?? 0) / 1000;
    const k = cf.functionName || "(anon)"; self.set(k, (self.get(k) ?? 0) + d); total += d; if (k === "(idle)") idle += d;
  }
  return { label, self, total, idle, subs: +subs };
});
const keys = new Map();
for (const c of cols) for (const [k, v] of c.self) keys.set(k, Math.max(keys.get(k) ?? 0, v / c.subs));
const top = [...keys.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k]) => k);
console.log("ms per substep (self)".padEnd(34) + cols.map((c) => c.label.padStart(10)).join(""));
for (const k of top) console.log(k.slice(0, 33).padEnd(34) + cols.map((c) => ((c.self.get(k) ?? 0) / c.subs).toFixed(3).padStart(10)).join(""));
console.log("total sampled ms".padEnd(34) + cols.map((c) => c.total.toFixed(0).padStart(10)).join(""));
console.log("non-idle ms per substep".padEnd(34) + cols.map((c) => ((c.total - c.idle) / c.subs).toFixed(3).padStart(10)).join(""));

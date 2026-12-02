// K1643 s13: a Node .cpuprofile's self time by function (url-filtered) and, for the top functions, by source line
// (positionTicks; lines are the transformed module's, which vite's SSR transform keeps 1:1 for TS-only edits).
//   node nprof.cjs <file.cpuprofile> [match=gf_look] [top=12]
const fs = require("fs");
const [file, matchArg, topArg, xformArg, offArg] = process.argv.slice(2);
const XF = xformArg ? fs.readFileSync(xformArg, "utf8").split("\n") : null, OFF = +(offArg ?? 3);
const allLines = new Map();
const MATCH = matchArg ?? "gf_look", TOP = +(topArg ?? 12);
const p = JSON.parse(fs.readFileSync(file, "utf8"));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const self = new Map(); let total = 0;
for (let i = 0; i < p.samples.length; i++) { const dt = (p.timeDeltas[i + 1] ?? 0) / 1000; total += dt; self.set(p.samples[i], (self.get(p.samples[i]) ?? 0) + dt); }
const fn = new Map();
const tickMs = total / p.samples.length;
for (const n of p.nodes) {
  const ms = self.get(n.id) ?? 0; const cf = n.callFrame;
  const k = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`;
  const e = fn.get(k) ?? { ms: 0, lines: new Map(), url: cf.url };
  e.ms += ms;
  for (const t of n.positionTicks ?? []) { e.lines.set(t.line, (e.lines.get(t.line) ?? 0) + t.ticks * tickMs); if (cf.url.includes(MATCH)) allLines.set(t.line, (allLines.get(t.line) ?? 0) + t.ticks * tickMs); }
  fn.set(k, e);
}
console.log(`total ${total.toFixed(0)} ms, ${p.samples.length} samples`);
const rows = [...fn].filter(([k]) => !k.startsWith("(idle)") && !k.startsWith("(root)")).sort((a, b) => b[1].ms - a[1].ms);
for (const [k, e] of rows.slice(0, TOP)) {
  console.log(`${(100 * e.ms / total).toFixed(1).padStart(5)} %  ${e.ms.toFixed(0).padStart(6)} ms  ${k}`);
  if (e.url.includes(MATCH)) {
    const ls = [...e.lines].sort((a, b) => b[1] - a[1]).slice(0, 8);
    console.log("         lines: " + ls.map(([l, ms]) => `${l}:${(100 * ms / total).toFixed(1)}%`).join("  "));
  }
}
if (XF) {
  console.log("-- top lines (all functions in " + MATCH + "):");
  for (const [l, ms] of [...allLines].sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`${(100 * ms / total).toFixed(1).padStart(5)} %  ${String(l - OFF).padStart(5)}  ${(XF[l - OFF - 1] ?? "").trim().slice(0, 130)}`);
}
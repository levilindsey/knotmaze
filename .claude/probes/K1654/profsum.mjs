// K1654 s1: summarize a .cpuprofile: self time by function (name:line) and, for the named functions, by source line.
//   node profsum.mjs <file.cpuprofile> [fnRegex] [top=30]
import { readFileSync } from "node:fs";
const [, , file, fnRe, topArg] = process.argv;
const top = Number(topArg ?? 30);
const p = JSON.parse(readFileSync(file, "utf8"));
const dt = new Map();
for (let i = 0; i < p.samples.length; i++) dt.set(p.samples[i], (dt.get(p.samples[i]) ?? 0) + (p.timeDeltas[i] ?? 0));
let total = 0; for (const v of dt.values()) total += v;
const byFn = new Map(), byLine = new Map();
for (const n of p.nodes) {
  const cf = n.callFrame; const key = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`;
  const t = dt.get(n.id) ?? 0;
  byFn.set(key, (byFn.get(key) ?? 0) + t);
  if (fnRe && new RegExp(fnRe).test(cf.functionName) && n.positionTicks && n.hitCount) {
    for (const pt of n.positionTicks) {
      const lk = `${cf.functionName}:${pt.line}`;
      byLine.set(lk, (byLine.get(lk) ?? 0) + (t * pt.ticks) / n.hitCount);
    }
  }
}
const pr = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).forEach(([k, v]) => console.log(`${(100 * v / total).toFixed(1).padStart(5)} %  ${k}`));
console.log(`total ${(total / 1000).toFixed(0)} ms`);
pr(byFn);
if (fnRe) { console.log("--- lines"); pr(byLine); }

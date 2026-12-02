// K1643 s9: a .cpuprofile's ticks of one function summed over line ranges of the compiled file (pmicro's
// forces_<tag>.mjs), plus the other functions' self ticks, as shares of the whole pass.
//   node .claude/probes/K1643s9/regions.mjs <profile> <compiled.mjs> "name:a-b,name:c-d,..." [fn=applySegmentCollision]
import { readFileSync } from "node:fs";
const [, , profPath, srcPath, rangesArg, fnArg] = process.argv;
const FN = fnArg ?? "applySegmentCollision";
const ranges = rangesArg.split(",").map((r) => {
  const [name, span] = r.split(":");
  const [a, b] = span.split("-").map(Number);
  return { name, a, b, t: 0 };
});
const prof = JSON.parse(readFileSync(profPath, "utf8"));
const file = srcPath.split(/[\\/]/).pop();
const fnSelf = new Map();
let fnTicks = 0, other = 0;
for (const n of prof.nodes) {
  const self = n.hitCount ?? 0;
  if (!n.callFrame.url.includes(file)) continue;
  fnSelf.set(n.callFrame.functionName, (fnSelf.get(n.callFrame.functionName) ?? 0) + self);
  if (n.callFrame.functionName !== FN) continue;
  fnTicks += self;
  for (const pt of n.positionTicks ?? []) {
    const r = ranges.find((x) => pt.line >= x.a && pt.line <= x.b);
    if (r) r.t += pt.ticks; else other += pt.ticks;
  }
}
const all = [...fnSelf.values()].reduce((a, b) => a + b, 0);
const pct = (v) => ((100 * v) / all).toFixed(1).padStart(5);
console.log(`ticks in ${file}: ${all}`);
for (const [k, v] of [...fnSelf].sort((a, b) => b[1] - a[1])) if (k !== FN && v) console.log(`${pct(v)} % fn ${k}`);
for (const r of ranges) console.log(`${pct(r.t)} % ${r.name} (L${r.a}-${r.b})`);
console.log(`${pct(other)} % ${FN} other lines`);

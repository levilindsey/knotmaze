// K1643 s8: a .cpuprofile's self ticks by function, and one function's ticks by source line (positionTicks),
// with the line's text from the compiled file pmicro.mjs wrote.
//   node .claude/probes/K1643s8/lines.mjs <profile.cpuprofile> <compiled.mjs> [fn=applySegmentCollision] [top=40]
import { readFileSync } from "node:fs";
const [, , profPath, srcPath, fnArg, topArg] = process.argv;
const FN = fnArg ?? "applySegmentCollision";
const TOP = +(topArg ?? 40);
const prof = JSON.parse(readFileSync(profPath, "utf8"));
const src = readFileSync(srcPath, "utf8").split(/\r?\n/);
const byFn = new Map();
const byLine = new Map();
let total = 0, fnTicks = 0;
for (const n of prof.nodes) {
  const self = n.hitCount ?? 0;
  total += self;
  const key = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}`;
  byFn.set(key, (byFn.get(key) ?? 0) + self);
  if (n.callFrame.functionName === FN && n.callFrame.url.includes(srcPath.split(/[\\/]/).pop())) {
    fnTicks += self;
    for (const pt of n.positionTicks ?? []) byLine.set(pt.line, (byLine.get(pt.line) ?? 0) + pt.ticks);
  }
}
console.log(`total self ticks ${total}`);
for (const [k, v] of [...byFn].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`  ${((100 * v) / total).toFixed(1)} % ${k}`);
console.log(`${FN}: ${fnTicks} ticks; by line:`);
for (const [line, t] of [...byLine].sort((a, b) => b[1] - a[1]).slice(0, TOP)) {
  console.log(`${((100 * t) / fnTicks).toFixed(1).padStart(5)} % L${String(line).padStart(4)}: ${(src[line - 1] ?? "").trim().slice(0, 130)}`);
}

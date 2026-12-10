// K1456 S14: HLSL-level variants for FXC experiments.  node var14.mjs <in.hlsl> <out.hlsl> <mode,...>
//   loop: [loop] on every for; unroll: [unroll] on constant-bound fors; branch: [branch] on every if;
//   flatten: [flatten] on every if; loopc: [loop] only on constant-bound fors; loopd: [loop] only on the rest
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, modes] = process.argv; const M = new Set(modes.split(","));
let t = readFileSync(inp, "utf8");
const constBound = (line) => /for\s*\(\s*int\s+\w+\s*=\s*\{?-?\d+\}?;\s*\(\w+\s*<=?\s*\d+\)/.test(line);
t = t.split("\n").map((line) => {
  if (/\bfor\s*\(/.test(line)) {
    const c = constBound(line);
    if (M.has("loop") || (M.has("loopc") && c) || (M.has("loopd") && !c)) line = line.replace(/\bfor\s*\(/, "[loop] for(");
    else if (M.has("unroll") && c) line = line.replace(/\bfor\s*\(/, "[unroll] for(");
  }
  if (M.has("branch")) line = line.replace(/(^|[^\w])if\s*\(/g, "$1[branch] if (");
  if (M.has("flatten")) line = line.replace(/(^|[^\w])if\s*\(/g, "$1[flatten] if (");
  return line;
}).join("\n");
writeFileSync(outp, t);

// K1456 S19: list a translated HLSL's for loops with the function holding each, its condition, and whether the bound
// is a literal (FXC may unroll those) and whether the loop carries ANGLE's [loop].
//   node loops19.mjs <hlsl> [all]
import { readFileSync } from "node:fs";
const [, , inp, all] = process.argv;
const L = readFileSync(inp, "utf8").split(/\r?\n/);
let fn = "";
L.forEach((ln, i) => {
  const f = ln.match(/^\w[\w ]*\s(f_\w+|main)\(/); if (f) fn = f[1];
  const m = ln.match(/for\s*\((.*?);\s*\((.*?)\);/); if (!m) return;
  const lit = /<=?\s*\(?-?\d+\)?\s*$/.test(m[2]);
  const attr = /\[loop\]/.test(ln) || /\[loop\]/.test(L[i - 1] || "") ? " [loop]" : "";
  if (all || lit) console.log(`${i + 1} ${fn} :: ${m[2]}${lit ? " LIT" : ""}${attr}`);
});

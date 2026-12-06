// diag1206 coldload: loop-bound variants of a gf fragment source, to test whether FXC's unrolling of the
// constant-bound loops drives the cold compile. A bound "< 24" becomes "< 24 + uKZ" (uKZ an unset uniform,
// so 0 at run time, unknown to the compiler, which can then no longer unroll the loop).
//   node mkvar.mjs <in.frag> <outDir>
// Writes <outDir>/new.l24.frag (the three 24-step binary searches) and new.lall.frag (every constant bound:
// 24, 2, 4 and MAXP) and new.lmax.frag (also 4, 40, 256, 63: every constant bound).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
const addU = (s) => s.replace(/^(\s*uniform int [^\n]*\n)/m, "$1uniform int uKZ;\n");
const cnt = (s, re) => (s.match(re) ?? []).length;
const l24 = addU(src.replace(/\bit < 24;/g, "it < 24 + uKZ;"));
let all = l24
  .replace(/\b(sd|s|d) < 2;/g, "$1 < 2 + uKZ;")
  .replace(/\bk <= 4;/g, "k <= 4 + uKZ;")
  .replace(/\bm < MAXP;/g, "m < MAXP + uKZ;");
writeFileSync(join(outDir, "new.l24.frag"), l24);
writeFileSync(join(outDir, "new.lall.frag"), all);
const max = all.replace(/\b(k|i) < 4;/g, "$1 < 4 + uKZ;").replace(/\bi <= 40;/g, "i <= 40 + uKZ;").replace(/\bbi < 256;/g, "bi < 256 + uKZ;").replace(/\bk < 63;/g, "k < 63 + uKZ;");
writeFileSync(join(outDir, "new.lmax.frag"), max);
console.log(`l24: ${cnt(l24, /\+ uKZ/g)} bounds; lall: ${cnt(all, /\+ uKZ/g)} bounds; lmax: ${cnt(max, /\+ uKZ/g)} bounds; uniform added ${cnt(all, /uniform int uKZ;/g)}`);

// K1456 S14: nesting-depth probes (not value-identical; compile-cost probes only).  node var16.mjs <in> <out> <mode>
//   cfg1: the cfg loop runs once (a constant trip, so FXC drops that nesting level); pdeep: pieceD's loop wrapped in one
//   more dynamic loop (one level deeper at each of its copies); odeep: the same for outlineBur's first (segment) loop
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, mode] = process.argv; let t = readFileSync(inp, "utf8"); let note = "";
const wrapFirstLoop = (fn) => {
  const i = t.search(new RegExp(`^\\w+ ${fn}\\(`, "m")); const k = t.indexOf("{ for(", i); let d = 0, j = k;
  for (; j < t.length; j++) { if (t[j] === "{") d++; else if (t[j] === "}") { d--; if (d === 0) break; } }
  t = t.slice(0, k) + "{ for(int _tzz = 0; _tzz < _uuGDim.x; _tzz++) " + t.slice(k, j + 1) + "}" + t.slice(j + 1); note = `${fn} wrapped`;
};
if (mode === "cfg1") { const n0 = t.length; t = t.replace(/(for\(int (_tcfg_\d+) = \{0\}; \(\2 <= )_tnr_\d+\)/, "$10)"); note = t.length !== n0 ? "cfg1 ok" : "cfg1 MISSING"; }
if (mode === "pdeep") wrapFirstLoop("f_pieceD_int");
if (mode === "odeep") wrapFirstLoop("f_outlineBur_int_int");
writeFileSync(outp, t); console.log(`${outp.split(/[\\/]/).pop()}: ${note}`);

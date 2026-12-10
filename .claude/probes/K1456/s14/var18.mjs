// K1456 S14: per-function texture-fetch probe (NOT value-identical; a cost probe).  node var18.mjs <in> <out> fn,fn,...
//   f_F_int(...) calls inside the named functions (exact HLSL names, or "main") go to f_Fn_int: arithmetic of the index, no Load
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, list] = process.argv; const fns = list.split(","); let t = readFileSync(inp, "utf8"); const notes = [];
t = t.replace(/(float4 f_F_int\(in int (_ti_\d+)\)\n\{\n[^\n]*\n\}\n)/, (s, a, v) => `${a}float4 f_Fn_int(in int ${v})\n{\nreturn float4(float(${v}), float(${v} >> 3), float(${v} & 7), float(${v} >> 5)) * _uuH;\n}\n`);
for (const fn of fns) {
  const i = t.search(new RegExp(`^\\w+ ${fn === "main" ? "gl_main" : fn}\\(`, "m")); if (i < 0) { notes.push(`${fn} MISSING`); continue; }
  const s = t.indexOf("{", i); let d = 0, j = s; for (; j < t.length; j++) { if (t[j] === "{") d++; else if (t[j] === "}") { d--; if (d === 0) break; } }
  const b = t.slice(s, j + 1); const n = (b.match(/f_F_int\(/g) || []).length; t = t.slice(0, s) + b.replaceAll("f_F_int(", "f_Fn_int(") + t.slice(j + 1); notes.push(`${fn}:${n}`);
}
writeFileSync(outp, t); console.log(`${outp.split(/[\\/]/).pop()}: ${notes.join(" ")}`);

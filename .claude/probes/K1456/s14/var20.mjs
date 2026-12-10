// K1456 S14: call-site stub probe (NOT value-identical; prices merging inline copies).  node var20.mjs <in> <out> fn@caller+caller,...
//   calls of fn inside the named callers go to fn_op, an opaque stand-in (a texel of F mixed with the params), so those
//   inline copies vanish while the other copies of fn stay; "what would one shared call site save"
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, list] = process.argv; let t = readFileSync(inp, "utf8"); const notes = [];
const body = (name) => { const i = t.search(new RegExp(`^\\w+ ${name}\\(`, "m")); if (i < 0) return null; const s = t.indexOf("{", i); let d = 0, j = s;
  for (; j < t.length; j++) { if (t[j] === "{") d++; else if (t[j] === "}") { d--; if (d === 0) break; } } return [i, s, j + 1]; };
for (const item of list.split(",")) {
  const [fn, callers] = item.split("@"); const r = body(fn); if (!r) { notes.push(`${fn} MISSING`); continue; }
  const sig = t.slice(r[0], r[1]).trim(); const m = /^(\w+) (\w+)\((.*)\)$/s.exec(sig); const [, type, , args] = m;
  const ip = /\bin\s+int\s+(\w+)/.exec(args)?.[1] ?? "0"; const fp = /\bin\s+float2\s+(\w+)/.exec(args)?.[1]; const T = `f_F_int(${ip})`;
  const ret = type === "bool" ? `return ${T}.x > ${fp ? fp + ".y" : "0.5"};` : type === "float" ? `return ${T}.x${fp ? " + " + fp + ".x" : ""};` : `return (${type})0;`;
  t = t.slice(0, r[2]) + `\n${type} ${fn}_op(${args})\n{\n${ret}\n}\n` + t.slice(r[2]);
  for (const c of callers.split("+")) { const q = body(c); if (!q) { notes.push(`${c} MISSING`); continue; } const b = t.slice(q[1], q[2]);
    const n = b.split(`${fn}(`).length - 1; t = t.slice(0, q[1]) + b.replaceAll(`${fn}(`, `${fn}_op(`) + t.slice(q[2]); notes.push(`${fn}@${c}:${n}`); }
}
writeFileSync(outp, t); console.log(`${outp.split(/[\\/]/).pop()}: ${notes.join(" ")}`);

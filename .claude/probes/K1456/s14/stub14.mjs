// K1456 S14: stub HLSL functions (ANGLE output) for FXC bisection: the body becomes "return 0" (out params zeroed).
//   node stub14.mjs <in.hlsl> <out.hlsl> <fnPrefix,...>   (f_cutJoin matches f_cutJoin_int_int; exact name or prefix + "_")
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, list] = process.argv; const items = list.split(",");
// "o:name": an OPAQUE stub (returns a texel of F mixed with the params) so the code downstream stays live
const want = items.map((w) => w.replace(/^o:/, "")); const opq = new Set(items.filter((w) => w.startsWith("o:")).map((w) => w.slice(2)));
const L = readFileSync(inp, "utf8").split("\n"); const out = []; const hit = [];
for (let i = 0; i < L.length; i++) {
  const m = /^([A-Za-z_][\w]*)\s+([A-Za-z_]\w*)\s*\((.*)\)\s*$/.exec(L[i]);
  if (!m || L[i + 1]?.trim() !== "{" || !want.some((w) => m[2] === w || m[2].startsWith(w + "_"))) { out.push(L[i]); continue; }
  let j = i + 2, dep = 1; for (; j < L.length; j++) { for (const ch of L[j]) { if (ch === "{") dep++; else if (ch === "}") dep--; } if (dep === 0) break; }
  const [, type, name, args] = m; hit.push(name);
  if (want.some((w) => opq.has(w) && (name === w || name.startsWith(w + "_")))) {
    const ip = /\bin\s+int\s+(\w+)/.exec(args)?.[1] ?? "0"; const fp = /\bin\s+float2\s+(\w+)/.exec(args)?.[1]; const T = `f_F_int(${ip})`;
    const o2 = [...args.matchAll(/\b(?:out|inout)\s+(\w+)\s+(\w+)/g)].map(([, t, n]) => `${n} = ${t === "float2" ? T + ".zw" : t === "float" ? T + ".w" : "(" + t + ")0"};`);
    const fx = fp ? ` + ${fp}.x` : ""; const fv = fp ? ` + ${fp}` : "";
    const r = type === "void" ? "" : type === "bool" ? `return ${T}.x > ${fp ? fp + ".y" : "0.5"};` : type === "float" ? `return ${T}.x${fx};`
      : type === "float2" ? `return ${T}.xy${fv};` : type === "float3" ? `return ${T}.xyz;` : type === "int" ? `return int(${T}.x);` : `return (${type})0;`;
    out.push(L[i], "{", ...o2, r, "}"); i = j; continue;
  }
  const outs = [...args.matchAll(/\b(?:out|inout)\s+(\w+)\s+(\w+)/g)].map(([, t, n]) => `${n} = (${t})0;`);
  const ret = type === "void" ? "" : type === "bool" ? "return false;" : `return (${type})0;`;
  out.push(L[i], "{", ...outs, ret, "}");
  i = j;
}
writeFileSync(outp, out.join("\n"));
console.log(`${outp.split(/[\\/]/).pop()}: stubbed ${hit.join(",") || "NOTHING"}`);

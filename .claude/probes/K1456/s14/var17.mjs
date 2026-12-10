// K1456 S14: texture-fetch probes.  node var17.mjs <in> <out> <texlit|notex>
//   texlit: each gl_texture2DFetch(_uuX, ...) calls a helper that indexes textures2D by the literal (same Load, same value);
//   notex: F() returns arithmetic of its index instead of a texel (NOT value-identical: a cost probe only)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp, mode] = process.argv; let t = readFileSync(inp, "utf8"); let note = "";
if (mode === "texlit") {
  const idx = Object.fromEntries([...t.matchAll(/static const uint (_uu\w+) = (\d+);/g)].map((m) => [m[1], m[2]])); let n = 0;
  const used = new Set();
  t = t.replace(/gl_texture2DFetch\((_uu\w+), /g, (s, v) => { if (!(v in idx)) return s; used.add(v); n++; return `gl_texture2DFetch${v}(`; });
  const defs = [...used].map((v) => `float4 gl_texture2DFetch${v}(int2 t, int mip)\n{\n    return textures2D[${idx[v]}].Load(int3(t.x, t.y, mip));\n}\n`).join("");
  t = t.replace(/(float4 gl_texture2DFetch\(uint samplerIndex, int2 t, int mip\)\n\{\n[^\n]*\n\}\n)/, `$1${defs}`); note = `texlit ${n} calls, ${used.size} helpers`;
}
if (mode === "notex") { const n0 = t.length; t = t.replace(/(float4 f_F_int\(in int (_ti_\d+)\)\n\{\n)return gl_texture2DFetch\([^\n]*\n/, "$1return float4(float($2), float($2 >> 3), float($2 & 7), float($2 >> 5)) * _uuH;\n"); note = t.length !== n0 ? "notex ok" : "notex MISSING"; }
writeFileSync(outp, t); console.log(`${outp.split(/[\\/]/).pop()}: ${note}`);

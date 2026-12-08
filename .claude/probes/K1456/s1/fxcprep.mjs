// K1456 s1b: cut the exact D3DCompile input out of ANGLE's translated fragment source (WEBGL_debug_shaders read
// after link: "// COMPILER INPUT HLSL BEGIN" .. "END"), so fxc.exe can compile it offline.
//   node fxcprep.mjs <in.hlsl> <out.hlsl>
import { readFileSync, writeFileSync } from "node:fs";

const [, , inp, outp] = process.argv;
const s = readFileSync(inp, "utf8");
const a = s.indexOf("// COMPILER INPUT HLSL BEGIN"), b = s.indexOf("// COMPILER INPUT HLSL END");
if (a < 0 || b < 0) { console.error(`${inp}: no compiler input section (read the source after link)`); process.exit(1); }
writeFileSync(outp, s.slice(a, b));
console.log(`${outp}: ${b - a} chars`);

// K1456 S14: fetch-pair probe.  node var19.mjs <in> <out>
//   each "float4 A = f_F_int(X); float4 B = f_F_int((X + 1));" pair -> one fetch site in a 2-trip [loop] (same addresses,
//   same values; GLSL would need a uniform trip bound, the S1b trick, for FXC to keep the loop)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp] = process.argv; let t = readFileSync(inp, "utf8"); let n = 0;
t = t.replace(/float4 (_tA_\d+) = f_F_int\((.+)\);\nfloat4 (_tB_\d+) = f_F_int\(\(\2 \+ 1\)\);/g, (s, A, X, B) => { n++;
  return `float4 ${A} = {0.0, 0.0, 0.0, 0.0}; float4 ${B} = {0.0, 0.0, 0.0, 0.0};\n[loop] for (int _th${n} = 0; _th${n} < 2; _th${n}++) { float4 _tv${n} = f_F_int((${X} + _th${n})); if (_th${n} == 0) ${A} = _tv${n}; else ${B} = _tv${n}; }`; });
writeFileSync(outp, t); console.log(`${outp.split(/[\\/]/).pop()}: ${n} pairs`);

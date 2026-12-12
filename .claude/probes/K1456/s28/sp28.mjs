// K1456 S28 step 3: pass B specialized to a scene's flags. Each variant turns scene-flag uniforms into constants
// with the value a scene without that feature writes (fl28.mjs reads what a link writes), so the compiler drops the
// code only that feature runs. On a scene whose flags match, the variant computes what B computes there.
//   noInh: uGi = 0 (no inherited gap windows: lkInhAt returns at once, no inherited trips, no br 3, no lkInhRzT)
//   noEx: uExLive = 0 (no thread reveal: exAt never read)   noInhEx: both   noGw: uGwLive = 0 and uGi = 0
//   node sp28.mjs <b.frag (pp25 output)> <outDir>   -> <outDir>/<name>.frag
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
mkdirSync(outDir, { recursive: true });
const rep = (a, b) => (s) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error("not once: " + a); return s.slice(0, i) + b + s.slice(i + a.length); };
const inh = rep("uniform int uGi;", "const int uGi = 0;");
const ex = rep("uniform float uExLive;", "const float uExLive = 0.0;");
const gw = rep("uniform float uGwLive;", "const float uGwLive = 0.0;");
const V = { noInh: inh, noEx: ex, noInhEx: (s) => ex(inh(s)), noGw: (s) => gw(inh(s)) };
writeFileSync(join(outDir, "base.frag"), src);
for (const [k, f] of Object.entries(V)) writeFileSync(join(outDir, k + ".frag"), f(src));
console.log("wrote base + " + Object.keys(V).join(","));

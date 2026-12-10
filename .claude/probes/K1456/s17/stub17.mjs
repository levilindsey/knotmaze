// K1456 S17: cost attribution on pass A. Writes stubbed copies of a dumped lookrev_a.frag (each variant cuts one
// part: its function returns at once, or its lines are gated off), for s7 hlsl.mjs and off17 -Extra. Not exact pixels:
// a timing tool only.  node stub17.mjs <lookrev_a.frag> <outDir> [variant,...]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir, only] = process.argv;
const src = readFileSync(inp, "utf8");
const head = (sig, ret) => (s) => { const i = s.indexOf(sig); if (i < 0) throw new Error(sig); const e = s.indexOf("{", i) + 1; return s.slice(0, e) + `\n  ${ret}\n` + s.slice(e); };
const gate = (pre) => (s) => { if (!s.includes(pre)) throw new Error(pre); return s.split(pre).join(pre.replace("if (", "if (false && ")); };
const V = {
  foldD: head("float foldD(int j, int S, vec2 p, vec2 q)", "return BIG;"),
  outline: head("float outlineBur(int j, vec2 q, vec2 p, int S)", "return 0.0;"),
  foldPair: head("bool foldPair(int j, int m, vec2 p)", "return false;"),
  oArms: head("bool outsideArms(int k, int own, vec2 p)", "return true;"),
  home: (s) => gate("if (bur < 1.0 && S >= 0 && (p34[j] & 1) == 1)")(gate("if (bur < 1.0 && S < -MAXP)")(s)),
};
mkdirSync(outDir, { recursive: true });
for (const [k, f] of Object.entries(V)) {
  if (only && !only.split(",").includes(k)) continue;
  writeFileSync(join(outDir, `st_${k}.frag`), f(src));
  console.log(k);
}

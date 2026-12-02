// K1673 s1: the bisect's variants of idx 0 (flattened by flat.mjs), one part stubbed each.
//   node make1.mjs <flat.frag> <outDir> <name>[,<name>...]|all
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { stub, cut, must } from "./flat.mjs";

const [, , inp, outDir, which = "all"] = process.argv;
const base = readFileSync(inp, "utf8");
const LOOP24 = "for (int it = 0; it < 24; it++) { if (b - a <= 1) break; int h = (a + b) >> 1; if (EX(lo + 2 * h).x <= s) a = h; else b = h; }";
const V = {
  // batch 1: the large parts
  look: (s) => must(cut(s, "if (lab >= 0) { vec2 lq", "if (lab >= 0) { lkCo = vec4(float(lab)); }"), " else if (ink > 0.0 || cov > 0.0) { lkFringe(p, ink, cov); }", ""),
  layers: (s) => stub(s, "layers", ""),
  lkGap: (s) => stub(s, "lkGap", "return vec2(0.0);"),
  lkRoute: (s) => stub(s, "lkRoute", "return col;"),
  lkNearOn: (s) => stub(s, "lkNearOn", "return vec3(0.0);"),
  exloops: (s) => must(s, LOOP24, "", 2),
  member: (s) => stub(s, "member", ""),
  depth: (s) => stub(s, "depth", "return 0.0;"),
  cutJoin: (s) => stub(s, "cutJoin", "return vec2(0.0);"),
  vtx: (s) => stub(s, "vtx", "return vec3(0.0);"),
  // batch 2: inside the look block
  fringe: (s) => stub(s, "lkFringe", ""),
  gloop: (s) => cut(s, "int lkgN = 1; for (int lkgI", "lkg2 = lkGap(lkCk, p, lkCq, lkCc);"),
  lkInh: (s) => stub(stub(s, "lkInhAt", ""), "lkInhRz", "return 0.0;"),
  gapj: (s) => cut(s.replace(/(vec2 lkGap\([\s\S]*?)for \(int j = 0; j < np; j\+\+\) \{/, "$1LKGAPJ {"), "LKGAPJ {", ""),
  lookrest: (s) => stub(stub(stub(s, "lkGap", "return vec2(0.0);"), "lkRoute", "return col;"), "lkFringe", ""),
  lkCut: (s) => stub(s, "lkCut", "return 0.0;"),
};
mkdirSync(outDir, { recursive: true });
for (const n of which === "all" ? Object.keys(V) : which.split(",")) {
  const s = V[n](base);
  writeFileSync(join(outDir, `${n}.frag`), s);
  console.log(`${n}: ${s.length} chars (${s.length - base.length})`);
}

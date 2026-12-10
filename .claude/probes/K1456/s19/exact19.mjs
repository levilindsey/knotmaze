// K1456 S19: exact rewrites of a dumped lookrev_b.frag's lkGap loop (same results: lkArc and lkCut are pure), for
// off19 -Extra; plus gapOnly (every look part outside lkGap stubbed: the gap half of a split B, a timing tool only).
//   node exact19.mjs <lookrev_b.frag> <outDir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
const rep = (a, b) => (s) => { const i = s.indexOf(a); if (i < 0) throw new Error("missing: " + a.slice(0, 60)); if (s.indexOf(a, i + 1) >= 0) throw new Error("twice: " + a.slice(0, 60)); return s.slice(0, i) + b + s.slice(i + a.length); };
const head = (sig, ret) => (s) => { const i = s.indexOf(sig); if (i < 0) throw new Error("missing: " + sig); const e = s.indexOf("{", i) + 1; return s.slice(0, e) + `\n  ${ret}\n` + s.slice(e); };
const all = (...fs) => (s) => fs.reduce((x, f) => f(x), s);
// E1: one lkArc call site (the piece's and the window's arc after the branch; the checks that read s follow it)
const arc1 = all(
  rep("Q = lookQ(j, p); o = PC(j); d = pd[j]; s = lkArc(o, Q);\n      if (cSelf && o == cU) { float da = s - aU; if (cPer > 0.0) da -= cPer * floor(da / cPer + 0.5); if (abs(da) < sx) continue; }\n      if (o == oC && !(pkey[j] > oKey + uZt)) continue;\n    } else {",
    "Q = lookQ(j, p); o = PC(j); d = pd[j];\n      if (o == oC && !(pkey[j] > oKey + uZt)) continue;\n    } else {"),
  rep("vec3 N = lkNearOn(", "N = lkNearOn("),
  rep("for (int a = 0; a < np + 1 + iN; a++) {", "for (int a = 0; a < np + 1 + iN; a++) {\n    vec3 N = vec3(0.0);"),
  rep("Q = N.yz; d = N.x; s = lkArc(o, Q);\n      if (inh || o == oC) zN = depth(o, s, keyBin(o, s));\n      if (o == oC && (w0 || !lkCF) && !(zN - N.x * uZt / uH > oKey + uZt)) continue;\n    }",
    "Q = N.yz; d = N.x;\n    }\n    s = lkArc(o, Q);\n    if (isP) { if (cSelf && o == cU) { float da = s - aU; if (cPer > 0.0) da -= cPer * floor(da / cPer + 0.5); if (abs(da) < sx) continue; } }\n    else {\n      if (inh || o == oC) zN = depth(o, s, keyBin(o, s));\n      if (o == oC && (w0 || !lkCF) && !(zN - N.x * uZt / uH > oKey + uZt)) continue;\n    }"));
// E2: one lkCut call site (c1, then c2 only on the branches that had it)
const cut1 = rep("float c1 = lkCut(d, sinT, exg, inh ? iW[ii] : wm, pxw, inh ? iSc[ii] : scA);\n    bool c2i = br == 3; bool c2j = jf && (br == 2 || (w0 && !fo));\n    float c2 = c1;\n    if (c2i || c2j) c2 = lkCut(d, c2i ? iSx[fJ] : sinT, exg, c2i ? iW[fJ] : wm, pxw, c2i ? iSc[fJ] : sc);",
  "bool c2i = br == 3; bool c2j = jf && (br == 2 || (w0 && !fo));\n    float c1 = 0.0; float c2 = 0.0;\n    for (int z = 0; z < 2; z++) {\n      bool b2 = z == 1; if (b2 && !(c2i || c2j)) { c2 = c1; break; }\n      float r = lkCut(d, b2 && c2i ? iSx[fJ] : sinT, exg, b2 ? (c2i ? iW[fJ] : wm) : (inh ? iW[ii] : wm), pxw, b2 ? (c2i ? iSc[fJ] : sc) : (inh ? iSc[ii] : scA));\n      if (b2) c2 = r; else c1 = r;\n    }");
const gapOnly = all(...[
  ["vec3 lkRoute(vec3 col, int lab, vec2 lq, vec2 p, bool web, inout float gp)", "return col;"],
  ["vec2 lkCornerMix(int lab, int k, vec2 p, vec2 lq0, inout vec4 W, inout float gp)", "return vec2(0.0);"],
  ["int lkCornerArm(int c, vec2 p, inout vec2 q, inout float key)", "return c;"],
  ["vec2 lkBall(vec2 p, int c, float arc)", "return vec2(1.0, 0.0);"],
  ["int lkFringeSel(vec2 p, out float kU)", "kU = 0.0; return -1;"],
  ["float lkMarker(int c, float arc, vec2 p)", "return 0.0;"],
  ["float lkRimF(int lab, vec2 lq, vec2 p)", "return 0.0;"],
  ["float lkXF(", "return 0.0;"],
  ["float lkPulse(vec4 w)", "return 0.0;"],
  ["vec3 gfNoise(vec3 v)", "return vec3(0.0);"],
  ["bool lkFanArm(int lab, float ls, int d, int nB)", "return false;"],
].map(([a, b]) => head(a, b)));
// none: gapOnly with lkGap stubbed too (the scan and the write alone: lkGap's own term is gapOnly - none)
const none = all(gapOnly, head("vec2 lkGap(float key, vec2 p, vec2 qU, int cU)", "return vec2(0.0);"));
const V = { arc1, cut1, ec12: all(arc1, cut1), gapOnly, none };
mkdirSync(outDir, { recursive: true });
for (const [k, f] of Object.entries(V)) {
  try { writeFileSync(join(outDir, `ex_${k}.frag`), f(src)); console.log(k); } catch (e) { console.log(k + " FAILED " + e.message); }
}

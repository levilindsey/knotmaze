// K1456 S25: one-part stubs of pass A (lookrev_a, preprocessed by pp25.mjs) for the attribution table: each variant
// removes ONE part (a function made trivial, or a block dropped). Timing tools only: the pictures are wrong.
//   node st25.mjs <a.frag (pp25 output)> <outDir>    -> <outDir>/<name>.frag, one per stub, plus base.frag
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
mkdirSync(outDir, { recursive: true });
const rep = (a, b) => (s) => { const i = s.indexOf(a); if (i < 0) throw new Error("missing: " + a.slice(0, 70)); if (s.indexOf(a, i + 1) >= 0) throw new Error("twice: " + a.slice(0, 70)); return s.slice(0, i) + b + s.slice(i + a.length); };
const head = (sig, ret) => (s) => { const i = s.indexOf(sig); if (i < 0) throw new Error("missing: " + sig); if (s.indexOf(sig, i + 1) >= 0) throw new Error("twice: " + sig); const e = s.indexOf("{", i) + 1; return s.slice(0, e) + `\n  ${ret}\n` + s.slice(e); };
const repLast = (a, b) => (s) => { const i = s.lastIndexOf(a); if (i < 0) throw new Error("missing: " + a.slice(0, 70)); return s.slice(0, i) + b + s.slice(i + a.length); };
const all = (...fs) => (s) => fs.reduce((x, f) => f(x), s);
// a block from its first line `a` to the matching close brace, replaced by b
const block = (a, b) => (s) => { const i = s.indexOf(a); if (i < 0) throw new Error("missing: " + a.slice(0, 70)); if (s.indexOf(a, i + 1) >= 0) throw new Error("twice: " + a.slice(0, 70));
  let k = s.indexOf("{", i) + 1, d = 1; while (d > 0) { const c = s[k++]; if (c === "{") d++; else if (c === "}") d--; } return s.slice(0, i) + b + s.slice(k); };
const S = {
  warp: head("vec2 gfFlowWarp(vec2 p) {", "return p;"),
  rvM: head("float rvM(int c, float s) {", "return 1.0;"),
  exAt: head("vec4 exAt(int c, float s) {", "return vec4(1.0, -1.0, 0.0, 0.0);"),
  member: head("void member(int c, float s, vec4 KB, float z) {", "mg = -1; mramp = 1.0; mhb = -1; m34 = 0; mjm = 0; return;"),
  depth: head("float depth(int c, float s, vec4 KB) {", "mz = 0.0; return 0.0;"),
  keys: all(head("void member(int c, float s, vec4 KB, float z) {", "mg = -1; mramp = 1.0; mhb = -1; m34 = 0; mjm = 0; return;"),
    head("float depth(int c, float s, vec4 KB) {", "mz = 0.0; return 0.0;"), head("vec4 keyBin(int c, float s) {", "return vec4(0.0);"),
    head("float tipSink(int c, float s) {", "return 0.0;")),
  thru: rep("if (d2 <= lim * lim && inSector(k, p)) { if (thruK < 0)", "if (false) { if (thruK < 0)"),
  layers: head("void layers(vec2 p) {", "return;"),
  lyEntry: all(block("  for (int j = 0; j < np; j++) {\n    if (!(pd[j] < h + aa)) continue;\n    int e = entry(PSURF(j));", ""),
    block("  for (int i = 0; i < nk; i++) {\n    int k = kk[i]; if (kIn[i] != 2) continue;", "")),
  lyKEntry: block("  for (int i = 0; i < nk; i++) {\n    int k = kk[i]; if (kIn[i] != 2) continue;", ""),
  sort: rep("for (int i = 1; i < ns; i++) { int v = sord[i]; int m = i - 1; while (m >= 0 && skey[sord[m]] < skey[v]) { sord[m + 1] = sord[m]; m--; } sord[m + 1] = v; }", ""),
  faces: block("    for (int fj = 0; fj < np + 3 * nk; fj++) {", ""),
  cornerFaces: rep("bool isP = fj < np; int j = fj; int fc = max(fj - np, 0);", "bool isP = fj < np; if (!isP) continue; int j = fj; int fc = max(fj - np, 0);"),
  pieceFaces: rep("bool isP = fj < np; int j = fj; int fc = max(fj - np, 0);", "bool isP = fj < np; if (isP) continue; int j = fj; int fc = max(fj - np, 0);"),
  burLoop: block("      for (int m = 0; m < np && bur < 1.0; m++) {\n        if (!isP) {", ""),
  armBur: head("float armBur(int k, int m, vec2 q, vec2 p, int S) {", "return 1.0;"),
  foldPair: head("bool foldPair(int j, int m, vec2 p) {", "return false;"),
  fillBlk: block("      if (bur < 1.0) { // a piece face's point in another corner's fill", ""),
  foldD: head("float foldD(int j, int S, vec2 p, vec2 q) {", "return BIG;"),
  cjM: head("float cjM(int e) {", "return 0.0;"),
  composite: rep("  float r = comp(-1);\n  for (int i = 0; i + 1 < ns; i++) {", "  float r = comp(-1); return r;\n  for (int i = 0; i + 1 < ns; i++) {"),
  pieceD: head("float pieceD(int j, vec2 p) {", "vec2 e9 = p - vec2(pfx[j], pfy[j]); return dot(e9, e9);"),
  inSector: head("bool inSector(int k, vec2 p) {", "return true;"),
  // the second set: inside the burial loop (outlineBur, foldPair) and the fill block
  obFoot: block("  for (int s = plo[j]; s <= phi[j]; s++) {", "  d2 = 1.0; fo = q - vec2(1.0, 0.0);"),
  obInner: block("  for (int m = 0; m < np && bur < 1.0; m++) {\n    if (PSURF(m) != S || PC(m) == c) continue;", ""),
  obCell: rep("  float x = p.x; float y = p.y; // the cell main() binned p in", "  return bur;\n  float x = p.x; float y = p.y; // the cell main() binned p in"),
  obOA: rep("inSector(k, qO) && outsideArms(k, c, qO)) bur = 1.0;", "inSector(k, qO)) bur = 1.0;"),
  oaAll: head("bool outsideArms(int k, int own, vec2 p) {", "return true;"),
  fpCorner: head("bool foldCorner(int c, int k0, int k1, vec2 p, float s1, float s2) {", "return true;"),
  burHome: rep("} else if (S < -MAXP || (S >= 0 && (p34[j] & 1) == 1)) {", "} else if (false) {"),
  burJm: rep("if (cT >= 0 && PSURF(m) == S) { float jd = h - pd[m];", "if (false) { float jd = h - pd[m];"),
  fillTube: repLast("for (int m = 0; m < np; m++) { if (PSURF(m) == S && pieceD(m, xc) < lim2) { inTube = true; break; } }", ""),
  fillOA: rep("inSector(k2, iq) && outsideArms(k2, own, iq))) continue;", "inSector(k2, iq))) continue;"),
};
writeFileSync(join(outDir, "base.frag"), src);
const only = process.argv[4] ? process.argv[4].split(",") : Object.keys(S);
for (const k of only) { const t = S[k](src); if (t === src) throw new Error("no change: " + k); writeFileSync(join(outDir, k + ".frag"), t); }
console.log(`wrote base + ${only.length}: ${only.join(" ")}`);

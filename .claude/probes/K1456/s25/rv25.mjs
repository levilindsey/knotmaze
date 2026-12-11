// K1456 S25: exact rewrites of pass A's oneFace burial loop (layers), on pp25 text, to time before porting to src.
// deferArm: a corner face's own-arm pieces (armBur -> outlineBur) leave the burial loop: the loop records their
// value (aw[m]) and a second loop over the pieces, after it, takes wb2 * armBur only where it could raise bur.
// deferFold: the same for a piece face's same-chain pieces (foldPair). deferBoth: both, one second loop.
// Exact: bur is a max over the pieces of values computed by the same expressions; the skips (wb2 > bur, bur < 1)
// drop only values that cannot raise it (armBur in [0, 1]; foldPair's min only lowers).
//   node rv25.mjs <a.frag (pp25)> <outDir> [names]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [, , inp, outDir] = process.argv;
const src = readFileSync(inp, "utf8");
mkdirSync(outDir, { recursive: true });
const rep = (a, b) => (s) => { const i = s.indexOf(a); if (i < 0) throw new Error("missing: " + a.slice(0, 70)); if (s.indexOf(a, i + 1) >= 0) throw new Error("twice: " + a.slice(0, 70)); return s.slice(0, i) + b + s.slice(i + a.length); };
const all = (...fs) => (s) => fs.reduce((x, f) => f(x), s);
const decl = rep("float armBur(int k, int m, vec2 q, vec2 p, int S) {", "float aw[MAXP]; // K1456 S25: the burial loop's deferred values\nfloat armBur(int k, int m, vec2 q, vec2 p, int S) {");
const top = rep("      for (int m = 0; m < np && bur < 1.0; m++) {\n        if (!isP) {", "      for (int m = 0; m < np && bur < 1.0; m++) {\n        aw[m] = 0.0;\n        if (!isP) {");
const loopEnd = "        if (wb2 > bur) bur = wb2;\n      }\n      if (bur < 1.0) { // a piece face's point";
const armIn = rep("          if (wb2 > bur) wb2 *= armBur(k, m, q, p, S);", "          int cm = PC(m); vec4 K3a = F(uOK + 6 * k + 3); if (cm == int(K3a.x) || cm == int(K3a.y)) { aw[m] = wb2; continue; }");
const foldIn = rep("          if (wb2 > bur && PC(m) == PC(j) && foldPair(j, m, p)) wb2 = min(wb2, ss(W - aa, W + aa, h - pd[m])); // K1646 s3: a fold cut by sigma",
  "          if (PC(m) == PC(j)) { aw[m] = wb2; continue; }");
const second = (expr) => rep(loopEnd, `        if (wb2 > bur) bur = wb2;\n      }\n      for (int m = 0; m < np && bur < 1.0; m++) { // K1456 S25: the deferred pieces\n        if (!(aw[m] > bur)) continue;\n        float wb2 = ${expr};\n        if (wb2 > bur) bur = wb2;\n      }\n      if (bur < 1.0) { // a piece face's point`);
// f0one: the burial loop's two pieceD call sites as one: a piece face's loop starts at m = -1, which takes q's own
// fold depth f0 from pieceD(j, q) (the lazy line's same expressions, taken unconditionally: pieceD is pure).
const f0one = all(
  rep("      for (int m = 0; m < np && bur < 1.0; m++) {\n        if (!isP) {", "      for (int m = isP ? -1 : 0; m < np && bur < 1.0; m++) {\n        if (m < 0) {\n        } else if (!isP) {"),
  rep("        if (PSURF(m) != S || (isP ? m == j : PC(m) == cT)) continue;\n        float dm = sqrt(pieceD(m, q)); if (!(dm < h)) continue;",
    "        if (m >= 0 && (PSURF(m) != S || (isP ? m == j : PC(m) == cT))) continue;\n        float dm = sqrt(pieceD(m < 0 ? j : m, q));\n        if (m < 0) { f0 = max(0.0, h - dm); fo = f0 * (1.0 - ss(2.0 * aa, 4.0 * aa, f0)); continue; }\n        if (!(dm < h)) continue;"),
  rep("          if (fo < 0.0) { f0 = max(0.0, h - sqrt(pieceD(j, q))); fo = f0 * (1.0 - ss(2.0 * aa, 4.0 * aa, f0)); }\n", ""));
// flat*: a loop over pieces that calls pieceD (a loop over the piece's segments) as ONE loop over the pieces'
// segments (one nesting level less), pieceD's body inline with the same expressions. flatOA: outsideArms (an
// existence test: min < lim2 iff some segment's e2 < lim2); flatTube: the fill block's inTube (the same);
// flatOB: outlineBur's burial of qO (each piece's min finalized when its segments end, as the per-piece loop did).
const SEG = (pt) => `    int kq = q; q++;
    if (closed) kq = pmod(kq, nseg); else if (kq < 0 || kq >= nseg) continue;
    vec4 A = F(uOV + v0 + kq); vec4 B = F(uOV + v0 + kq + 1);
    vec2 a = A.xy; vec2 dd = B.xy - a;
    float l2 = dot(dd, dd); float u = l2 > 0.0 ? clamp(dot(${pt} - a, dd) / l2, 0.0, 1.0) : 0.0;
    vec2 e = ${pt} - a - dd * u; float e2 = dot(e, e);`;
const LOAD = (cv) => `vec4 C0 = F(uOCh + 3 * ${cv}); v0 = int(C0.x); nseg = int(C0.y) - 1; closed = C0.z > 0.5; q = plo[m]; qe = phi[m];`;
const flatOA = rep("  for (int m = 0; m < np; m++) { int c = PC(m); if ((c == cA || c == cB) && c != own && pieceD(m, p) < lim2) return false; }\n  return true;",
  `  int m = -1; int q = 0; int qe = -1; int v0 = 0; int nseg = 1; bool closed = false;
  while (true) { // K1456 S25: the pieces' segments as one loop
    if (q > qe) {
      m++; if (m >= np) break;
      int c = PC(m); if (!((c == cA || c == cB) && c != own)) continue;
      ${LOAD("c")}
      continue;
    }
${SEG("p")}
    if (e2 < lim2) return false;
  }
  return true;`);
const flatTube = (s) => { const a = "for (int m = 0; m < np; m++) { if (PSURF(m) == S && pieceD(m, xc) < lim2) { inTube = true; break; } }"; const i = s.lastIndexOf(a);
  return s.slice(0, i) + `{ int m = -1; int q = 0; int qe = -1; int v0 = 0; int nseg = 1; bool closed = false;
              while (true) { // K1456 S25: the pieces' segments as one loop
                if (q > qe) { m++; if (m >= np) break; if (PSURF(m) != S) continue; int cm = PC(m); ${LOAD("cm")} continue; }
${SEG("xc")}
                if (e2 < lim2) { inTube = true; break; }
              } }` + s.slice(i + a.length); };
const flatOB = rep(`  for (int m = 0; m < np && bur < 1.0; m++) {
    if (PSURF(m) != S || PC(m) == c) continue;
    float wb2 = 1.0 - ss(uH - 2.0 * uAA, uH, sqrt(pieceD(m, qO)));
    if (wb2 > bur) bur = wb2;
  }`, `  { int m = -1; int mq = -1; int q = 0; int qe = -1; int v0 = 0; int nseg = 1; bool closed = false; float dq = BIG;
  while (bur < 1.0) { // K1456 S25: the pieces' segments as one loop; a piece's burial taken when its segments end
    if (q > qe) {
      if (mq >= 0) { float wb2 = 1.0 - ss(uH - 2.0 * uAA, uH, sqrt(dq)); if (wb2 > bur) bur = wb2; mq = -1; continue; }
      m++; if (m >= np) break;
      int cm = PC(m); if (PSURF(m) != S || cm == c) continue;
      mq = m; dq = BIG; ${LOAD("cm")}
      continue;
    }
${SEG("qO")}
    if (e2 < dq) dq = e2;
  } }`);
// dyn*: a constant trip count FXC may unroll, made a runtime one with the same value (uGDim.x, the grid's width,
// is >= 0, so min(uGDim.x, 0) is 0 at run time but not to the compiler). fcDyn: foldCorner's 5 iterations only;
// dynAll: every `x < <digit>` loop bound in the program.
const fcDyn = rep("  for (int it = 0; it < 5; it++) {\n    vec2 f1; float r1;", "  for (int it = 0; it < 5 + min(uGDim.x, 0); it++) { // K1456 S25: a runtime trip count\n    vec2 f1; float r1;");
const dynAll = (s) => s.replace(/(for \(int (\w+) = [^;]+; \2 <=? )(\d+);/g, "$1($3 + min(uGDim.x, 0));");
const V = {
  fcDyn, dynAll,
  flatOA, flatTube, flatOB, flatAll: all(flatOA, flatTube, flatOB),
  f0one,
  deferArm: all(decl, top, armIn, second("isP ? aw[m] : aw[m] * armBur(k, m, q, p, S)")),
  deferFold: all(decl, top, foldIn, second("isP && foldPair(j, m, p) ? min(aw[m], ss(W - aa, W + aa, h - pd[m])) : aw[m]")),
  deferBoth: all(decl, top, armIn, foldIn, second("isP ? (foldPair(j, m, p) ? min(aw[m], ss(W - aa, W + aa, h - pd[m])) : aw[m]) : aw[m] * armBur(k, m, q, p, S)")),
};
const only = process.argv[4] ? process.argv[4].split(",") : Object.keys(V);
for (const k of only) writeFileSync(join(outDir, k + ".frag"), V[k](src));
console.log(`wrote ${only.join(" ")}`);

// K1604 s12: compile-bisection variants of captured gf sources (k11src.mjs output): applies named text edits to every
// source that holds them and writes a new sources file for ctime.mjs. Each edit must hit at least one source.
//   node var12.mjs <in.json> <out.json> <edit,edit,...>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inF, outF, names] = process.argv;
const EDITS = {
  // the far-term loop over the named inherited overs: a dynamic trip count (the same iterations)
  far: ["  for (int i = 0; i < 4; i++) {\n    if (i >= iN || g >= 0.999) break;", "  for (int i = 0; i < iN; i++) {\n    if (g >= 0.999) break;"],
  // the piece loop's inner match loop: a dynamic trip count (the same iterations)
  inner: ["      for (int i = 0; i < 4; i++) {\n        if (i >= iN) break;\n", "      for (int i = 0; i < iN; i++) {\n"],
  // tiers: a flagged arc's pixel discards (the full program draws it); the inherited reads only in the full program
  tier: ["  if (iF) lkInhAt(cU, qU, p, tu);\n", "#ifdef TIER\n  if (iF) { discard; return vec2(0.0); }\n#else\n  if (iF) lkInhAt(cU, qU, p, tu);\n#endif\n"],
  tierPiece: ["    else if (iN > 0) {\n", "#ifndef TIER\n    else if (iN > 0) {\n"],
  tierPiece2: ["        break;\n      }\n    }\n    // K1417: no casing term", "        break;\n      }\n    }\n#endif\n    // K1417: no casing term"],
  tierFar: ["  // K1604 s11: each named inherited over's far term, as the slot's own, where that over lies above the pixel\n", "#ifndef TIER\n  // K1604 s11: each named inherited over's far term, as the slot's own, where that over lies above the pixel\n"],
  // the label's two lkGap calls (the plain one and lkBall's re-call) as one call site in a dynamic loop
  loop: ["vec2 lkg2 = lkKb < BIG ? lkGap(lkKb, p, lq, lab) : vec2(0.0); if (lkKb < BIG) { vec2 lkb2 = lkBall(p, lab, lkArc(lab, lq)); if (lkb2.y > 0.0 || ((lkg2.x > 0.0 || lkg2.y > 0.0) && lkb2.x < 1.0)) { lkBs = lkb2.x; lkTw = lkb2.y; lkg2 = lkGap(lkKb, p, lq, lab); lkBs = 1.0; lkTw = 0.0; } }",
    "vec2 lkg2 = vec2(0.0); if (lkKb < BIG) { int lkgN = 1; for (int lkgI = 0; lkgI < lkgN; lkgI++) { lkg2 = lkGap(lkKb, p, lq, lab); if (lkgI > 0) break; vec2 lkb2 = lkBall(p, lab, lkArc(lab, lq)); if (lkb2.y > 0.0 || ((lkg2.x > 0.0 || lkg2.y > 0.0) && lkb2.x < 1.0)) { lkBs = lkb2.x; lkTw = lkb2.y; lkgN = 2; } } lkBs = 1.0; lkTw = 0.0; }"],
  tierFar2: ["    g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);\n  }\n  return vec2(g, gA);", "    g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);\n  }\n#endif\n  return vec2(g, gA);"],
};
const S = JSON.parse(readFileSync(inF, "utf8"));
for (const n of names.split(",")) {
  const [a, b] = EDITS[n]; let hit = 0;
  S.srcs = S.srcs.map((s) => { const k = s.split(a).length - 1; hit += k; return s.split(a).join(b); });
  console.log(`${n}: ${hit} sites`);
  if (!hit) throw new Error(`edit ${n} hit nothing`);
}
writeFileSync(outF, JSON.stringify({ vs: S.vs, srcs: S.srcs }));

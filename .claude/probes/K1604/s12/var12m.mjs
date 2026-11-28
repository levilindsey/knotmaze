// K1604 s12: variant M of the captured gf sources: s11's port with the tier route (var12's tier edits: a flagged
// arc's pixel discards in a tier, the inherited reads only in the full program) and lkGap's two far terms (the
// slot's, K1458, and each named inherited over's, s11) merged into ONE loop with one lkNearOn call site; the tiers
// keep master's slot block verbatim. Every edit must hit.
//   node var12m.mjs <k11src_P.json> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inF, outF] = process.argv;
const SLOT = `  if (uGwLive > 0.5 && wm > -pxw && g < 0.999) {
    if (sl.x >= 0.0) {
      int cO = int(sl.x + 0.5);
      vec3 N = lkNearOn(cO, sl.y, sl.z, p, cO == cU ? aU : -1.0, sx);
      bool nOk = true;
      if (cO == oC && N.y >= 0.0) { float sN = lkArc(cO, N.yz); nOk = depth(cO, sN, keyBin(cO, sN)) - N.x * uZt / uH > oKey + uZt; }
      if (N.y >= 0.0 && nOk) {
        vec2 to = lkTanS(cO, N.yz);
        float sinT = abs(tu.x * to.y - tu.y * to.x);
        float exg = uExLive > 0.5 ? exAt(cO, lkArc(cO, N.yz)).x : 1.0;
        float cN = lkCut(N.x, sinT, exg, wm, pxw, scA);
        if (!fo) g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN);
        if (gA < 0.999 && g0 < 0.999) gA = max(gA, cN);
      }
    }
  }
`;
const INH = `  // K1604 s11: each named inherited over's far term, as the slot's own, where that over lies above the pixel
  for (int i = 0; i < 4; i++) {
    if (i >= iN || g >= 0.999) break;
    int o = iO[i];
    if (iW[i] <= -pxw || o == cS) continue;
    vec3 N = lkNearOn(o, iNk[i], iScn[i], p, o == cU ? aU : -1.0, sx);
    if (N.y < 0.0) continue;
    float sN = lkArc(o, N.yz); float zN = depth(o, sN, keyBin(o, sN));
    if (o == oC && !(zN - N.x * uZt / uH > oKey + uZt)) continue;
    if (!(zN > key + uZt)) continue;
    float exg = uExLive > 0.5 ? exAt(o, sN).x : 1.0;
    float cN = lkCut(N.x, iSx[i], exg, iW[i], pxw, iSc[i]);
    g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);
  }
`;
const MERGED = `#ifdef TIER
${SLOT}#else
  // K1604 s12: the slot's far term (K1458) and each named inherited over's (s11: where that over lies above the
  // pixel), in one loop (i = -1 the slot), so the program holds one lkNearOn site per lkGap
  for (int i = -1; i < iN; i++) {
    if (g >= 0.999) break;
    bool s0 = i < 0;
    int o = 0; float nk = 0.0; float scn = 0.0; float w = wm; vec2 cs = scA; float sinT = 0.0;
    if (s0) {
      if (!(uGwLive > 0.5 && wm > -pxw) || sl.x < 0.0) continue;
      o = int(sl.x + 0.5); nk = sl.y; scn = sl.z;
    } else {
      o = iO[i];
      if (iW[i] <= -pxw || o == cS) continue;
      nk = iNk[i]; scn = iScn[i]; w = iW[i]; cs = iSc[i]; sinT = iSx[i];
    }
    vec3 N = lkNearOn(o, nk, scn, p, o == cU ? aU : -1.0, sx);
    if (N.y < 0.0) continue;
    float sN = lkArc(o, N.yz);
    if (o == oC || !s0) {
      float zN = depth(o, sN, keyBin(o, sN));
      if (o == oC && !(zN - N.x * uZt / uH > oKey + uZt)) continue;
      if (!s0 && !(zN > key + uZt)) continue;
    }
    if (s0) { vec2 to = lkTanS(o, N.yz); sinT = abs(tu.x * to.y - tu.y * to.x); }
    float exg = uExLive > 0.5 ? exAt(o, sN).x : 1.0;
    float cN = lkCut(N.x, sinT, exg, w, pxw, cs);
    if (s0) {
      if (!fo) g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN);
      if (gA < 0.999 && g0 < 0.999) gA = max(gA, cN);
    } else { g = max(g, cN); if (gA < 0.999) gA = max(gA, cN); }
  }
#endif
`;
const EDITS = [
  ["tier", "  if (iF) lkInhAt(cU, qU, p, tu);\n", "#ifdef TIER\n  if (iF) { discard; return vec2(0.0); }\n#else\n  if (iF) lkInhAt(cU, qU, p, tu);\n#endif\n"],
  ["tierPiece", "    else if (iN > 0) {\n", "#ifndef TIER\n    else if (iN > 0) {\n"],
  ["tierPiece2", "        break;\n      }\n    }\n    // K1417: no casing term", "        break;\n      }\n    }\n#endif\n    // K1417: no casing term"],
  ["inner", "      for (int i = 0; i < 4; i++) {\n        if (i >= iN) break;\n", "      for (int i = 0; i < iN; i++) {\n"],
  ["merge", SLOT + INH, MERGED],
];
const S = JSON.parse(readFileSync(inF, "utf8"));
for (const [n, a, b] of EDITS) {
  let hit = 0;
  S.srcs = S.srcs.map((s) => { const k = s.split(a).length - 1; hit += k; return s.split(a).join(b); });
  console.log(`${n}: ${hit} sites`);
  if (!hit) throw new Error(`edit ${n} hit nothing`);
}
writeFileSync(outF, JSON.stringify({ vs: S.vs, srcs: S.srcs }));

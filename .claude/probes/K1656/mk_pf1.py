# K1656 s1: writes p_f1.json, the first fix prototype (a patch on master's shader): the j loop's named inherited over
# no longer drops at its hard depth gate. A piece of a named inherited over that fails pkey[j] > key + uZt still
# cuts, times lkInhRzA: 1 - ss(0, 0.4, the arc along O to where O rises above the key, scanned 0.1 apart both ways)
# times 1 - ss(0.3, 0.6, how far below), so the cut eases out along the length instead of switching at one pixel.
import json, os
FN = ("float lkInhRzA(int o, float sN, float e, float key) {\n"
      "  if (e > 0.0) return 1.0;\n"
      "  if (-e >= 0.6) return 0.0;\n"
      "  float mz0 = mz; float st = 0.1; float best = 0.4;\n"
      "  for (int d = 0; d < 2; d++) {\n"
      "    float dir = d == 0 ? -1.0 : 1.0; float pe = e;\n"
      "    for (int k = 1; k <= 4; k++) {\n"
      "      float s = sN + dir * float(k) * st;\n"
      "      float ek = depth(o, s, keyBin(o, s)) - key - uZt;\n"
      "      if (ek > 0.0) { best = min(best, (float(k - 1) + pe / (pe - ek)) * st); break; }\n"
      "      pe = ek;\n"
      "    }\n"
      "  }\n"
      "  mz = mz0;\n"
      "  return (1.0 - ss(0.0, 0.4, best)) * (1.0 - ss(0.3, 0.6, -e));\n"
      "}\n")
P = [
 ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FN + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
 ["    if (!(pkey[j] > key + uZt)) continue;",
  "    float lkRj = 1.0;\n"
  "    if (!(pkey[j] > key + uZt)) { bool lkNm = false; for (int i = 0; i < iN; i++) if (iO[i] == PC(j)) lkNm = true; if (!lkNm || PC(j) == cS) continue; lkRj = -1.0; }"],
 ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
  "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n"
  "        if (lkRj < 0.0) cI *= lkInhRzA(PC(j), lkArc(PC(j), qO), pkey[j] - key - uZt, key);"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p_f1.json'), 'w'), indent=0)
print('p_f1.json', len(P))

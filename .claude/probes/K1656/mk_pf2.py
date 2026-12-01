# K1656 s1: writes p_f2.json, the second fix prototype (p_f1 extended the named cut past the gate and greyed borders
# master leaves solid). This one eases the named inherited cut IN on the gate's open side: once a named over's piece
# passes pkey[j] > key + uZt, its cut is scaled by ss(0, LZ, the arc along O from the near point to where O drops
# to the key), scanned 4 steps each way (LZ 0.3 world), so it starts at 0 at the gate and reaches full LZ later.
# Never adds a cut master lacks.
import json, os, sys
LZ = float(sys.argv[1]) if len(sys.argv) > 1 else 0.3; NAME = sys.argv[2] if len(sys.argv) > 2 else 'p_f2.json'
FN = ("float lkInhRzOn(int o, float sN, float e, float key) {\n"
      "  float mz0 = mz; float st = %r; float best = %r;\n"
      "  for (int d = 0; d < 2; d++) {\n"
      "    float dir = d == 0 ? -1.0 : 1.0; float pe = e;\n"
      "    for (int k = 1; k <= 4; k++) {\n"
      "      float s = sN + dir * float(k) * st;\n"
      "      float ek = depth(o, s, keyBin(o, s)) - key - uZt;\n"
      "      if (!(ek > 0.0)) { best = min(best, (float(k - 1) + pe / (pe - ek)) * st); break; }\n"
      "      pe = ek;\n"
      "    }\n"
      "  }\n"
      "  mz = mz0;\n"
      "  return ss(0.0, %r, best);\n"
      "}\n") % (LZ / 4, LZ, LZ)
P = [
 ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FN + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
 ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
  "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n"
  "        if (cI > 0.0) cI *= lkInhRzOn(PC(j), lkArc(PC(j), qO), pkey[j] - key - uZt, key);"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), NAME), 'w'), indent=0)
print(NAME, len(P), LZ)

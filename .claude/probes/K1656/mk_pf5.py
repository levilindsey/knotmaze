# K1656 s2: writes a candidate patch on master (a661bb8): the named inherited cut past its gate eases in along the
# BORDER's own arc (E's tangent at the pixel), not O's: ss(0, L, the distance along E's tangent from the pixel to where
# the named over's gate closes), the gate re-read at each step from O's nearest point there (its key depth less its
# distance zK) against the key (fixed, or following E's depth on a piece label: kv).
#   python mk_pf5.py <L> <kv: F|V> <tp: 0 (iTp 0 windows only) | 1 (every window)> <name.json>
import json, os, sys
L = float(sys.argv[1]); KV = sys.argv[2]; TP = sys.argv[3]; NAME = sys.argv[4]; N = 4
FE = ("float lkInhRzE(int j, vec2 p, vec2 tu, float e, float key, int cU, float aU, bool kv) {\n"
      "  float mz0 = mz; float st = %r; float best = %r; int o = PC(j);\n"
      "  float zE0 = kv ? depth(cU, aU, keyBin(cU, aU)) : 0.0;\n"
      "  for (int d = 0; d < 2; d++) {\n"
      "    float dir = d == 0 ? -1.0 : 1.0; float pe = e;\n"
      "    for (int k = 1; k <= %d; k++) {\n"
      "      float t = dir * float(k) * st; vec2 pk = p + t * tu; vec2 qk = lookQ(j, pk); float sk = lkArc(o, qk);\n"
      "      float kk = key; if (kv) { float aE = aU + t; kk += depth(cU, aE, keyBin(cU, aE)) - zE0; }\n"
      "      float ek = depth(o, sk, keyBin(o, sk)) - length(pk - lkFoot(o, qk)) * uZt / uH - kk - uZt;\n"
      "      if (!(ek > 0.0)) { best = min(best, (float(k - 1) + pe / (pe - ek)) * st); break; }\n"
      "      pe = ek;\n"
      "    }\n"
      "  }\n"
      "  mz = mz0;\n"
      "  return ss(0.0, %r, best);\n"
      "}\n") % (L / N, L, N, L)
kv = 'false' if KV == 'F' else '!(lkKib >= 0 && lkJb < 0)'
cond = 'cI > 0.0 && iTp[i] < 0.5' if TP == '0' else 'cI > 0.0'
P = [
 ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FE + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
 ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
  "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n"
  "        if (%s) cI *= lkInhRzE(j, p, tu, pkey[j] - key - uZt, key, cU, aU, %s);" % (cond, kv)],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), NAME), 'w'), indent=0)
print(NAME, len(P), L, KV, TP)

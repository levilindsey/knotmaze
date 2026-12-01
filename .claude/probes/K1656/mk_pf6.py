# K1656 s2: writes a candidate patch on master (a661bb8). The named inherited cut past its gate eases in along the
# BORDER's own arc (E's tangent tu at the pixel), not O's. The gate is re-read at t along tu, O taken as straight at its
# near point (arc sO + t (tu.to), signed offset n + t (tu.nO)): e(t) = depth(O, sO + t ca) - |n + t cn| zK - key(t) - zt,
# key(t) = key + t kE, kE E's depth slope (finite difference) on a piece label, 0 on a corner (its key is fixed). The
# cut is scaled by ss(0, L, the nearest t either way where e(t) <= 0), searched in N steps. One depth() call site in
# the loop (stage 1's compile cost), two for the slope. dF's lookQ in the loop never compiled on A_4 (480 s).
#   python mk_pf6.py <L> <tp: 0 (iTp 0 windows only) | 1 (every window)> <name.json> [debug]
import json, os, sys
L = float(sys.argv[1]); TP = sys.argv[2]; NAME = sys.argv[3]; DBG = len(sys.argv) > 4 and sys.argv[4] == 'debug'; N = 4
FE = ("float lkInhRzE(int o, float sO, vec2 to, vec2 dp, float pdj, vec2 tu, float e, float key, int cU, float aU, bool kv) {\n"
      "  float mz0 = mz; float st = %r; float best = %r;\n"
      "  vec2 nO = vec2(-to.y, to.x); float n = dot(dp, nO) < 0.0 ? -pdj : pdj; float ca = dot(tu, to); float cn = dot(tu, nO);\n"
      "  float kE = 0.0;\n"
      "  if (kv) { for (int k = 0; k < 2; k++) { float aE = aU + (k == 0 ? -st : st); float zE = depth(cU, aE, keyBin(cU, aE)); kE += k == 0 ? -zE : zE; } kE /= 2.0 * st; }\n"
      "  for (int d = 0; d < 2; d++) {\n"
      "    float dir = d == 0 ? -1.0 : 1.0; float pe = e;\n"
      "    for (int k = 1; k <= %d; k++) {\n"
      "      float t = dir * float(k) * st; float sk = sO + t * ca;\n"
      "      float ek = depth(o, sk, keyBin(o, sk)) - abs(n + t * cn) * uZt / uH - key - t * kE - uZt;\n"
      "      if (!(ek > 0.0)) { best = min(best, (float(k - 1) + pe / (pe - ek)) * st); break; }\n"
      "      pe = ek;\n"
      "    }\n"
      "  }\n"
      "  mz = mz0;\n"
      "  return ss(0.0, %r, best);\n"
      "}\n") % (L / N, L, N, L)
cond = 'cI > 0.0 && iTp[i] < 0.5' if TP == '0' else 'cI > 0.0'
call = "lkInhRzE(PC(j), lkArc(PC(j), qO), to, p - lkFoot(PC(j), qO), pd[j], tu, pkey[j] - key - uZt, key, cU, aU, !(lkKib >= 0 && lkJb < 0))"
if not DBG:
    P = [
     ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FE + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
     ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
      "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n        if (%s) cI *= %s;" % (cond, call)],
    ]
else:
    # q0: lkg | cI before the ease | the ease   q1: label / 128 | kind | 0.5 + e   q2: 0.5 + tu.to / 2 | iTp | ink0
    P = [
     ["float lkTw = 0.0;", "float lkTw = 0.0; float lkDbC = 0.0; float lkDbR = 0.0; float lkDbM = -0.5; float lkDbA = 0.0; float lkDbT = 0.0; float lkDbI = 0.0; float lkDbG = 0.0;"],
     ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FE + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
     ["  float g = 0.0; float gA = 0.0;\n  vec2 tu = lkTanS(cU, qU);",
      "  float g = 0.0; float gA = 0.0; lkDbC = 0.0; lkDbR = 0.0; lkDbM = -0.5; lkDbA = 0.0; lkDbT = 0.0;\n  vec2 tu = lkTanS(cU, qU);"],
     ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
      "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n"
      "        if (cI > 0.0) { float rE = %s; if (cI > lkDbC) { lkDbC = cI; lkDbR = rE; lkDbM = pkey[j] - key - uZt; lkDbA = dot(tu, to); lkDbT = iTp[i]; } if (iTp[i] < 0.5) cI *= rE; }" % call],
     ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
     ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
      "    { int lkQ = int(mod(gl_FragCoord.x, 2.0)) + 2 * int(mod(gl_FragCoord.y, 2.0)); vec3 c3 = vec3(0.0);"
      " if (lkQ == 0) c3 = vec3(lkDbG, lkDbC, lkDbR);"
      " else if (lkQ == 1) c3 = vec3(float(lab) / 128.0, lkKib >= 0 ? 1.0 : (lkJb >= 0 ? 0.5 : 0.0), 0.5 + clamp(lkDbM, -0.5, 0.5));"
      " else if (lkQ == 2) c3 = vec3(0.5 + 0.5 * lkDbA, lkDbT, lkDbI);"
      " else c3 = vec3(fract(gl_FragCoord.x / 200.0), fract(gl_FragCoord.y / 200.0), fract((gl_FragCoord.x + gl_FragCoord.y) / 200.0));"
      " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
      " oInk = 0.0; oCov = lab >= 0 ? 1.0 : 0.0; if (lab < 0) lkCo = vec4(0.0); }"],
    ]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), NAME), 'w'), indent=0)
print(NAME, len(P), L, TP, 'debug' if DBG else '')

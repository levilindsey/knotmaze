# K1656 s2: writes p_dF.json, a debug patch (layout rules as mk_pde.py) on top of f4's ease, reading at a named
# inherited cut: the cut before the ease, stage 1's O-arc ease, and two border-arc (E) eases: the arc along E's own
# tangent from the pixel to where the named over's gate closes, with the key fixed (EF) or following E's depth (EV).
# The cut applied (lkg) uses EV. Per 2x2 parity q:
#   q0: lkg | cI before the ease (max over named pieces) | O-arc ease at that piece
#   q1: label chain / 128 | label kind (1 corner, 0.5 piece) | 0.5 + gate margin e (clamped +-0.5)
#   q2: EF ease | EV ease | ink before the cut
#   q3: that window's iSx | iTp | 0
import json, os
L = 0.3; N = 4
FO = ("float lkInhRzOn(int o, float sN, float e, float key) {\n"
      "  float mz0 = mz; float st = %r; float best = %r;\n"
      "  for (int d = 0; d < 2; d++) {\n"
      "    float dir = d == 0 ? -1.0 : 1.0; float pe = e;\n"
      "    for (int k = 1; k <= %d; k++) {\n"
      "      float s = sN + dir * float(k) * st;\n"
      "      float ek = depth(o, s, keyBin(o, s)) - key - uZt;\n"
      "      if (!(ek > 0.0)) { best = min(best, (float(k - 1) + pe / (pe - ek)) * st); break; }\n"
      "      pe = ek;\n"
      "    }\n"
      "  }\n"
      "  mz = mz0;\n"
      "  return ss(0.0, %r, best);\n"
      "}\n") % (L / N, L, N, L)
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
P = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; float lkDbC = 0.0; float lkDbO = 0.0; float lkDbM = -0.5; float lkDbEF = 0.0; float lkDbEV = 0.0; float lkDbS = 0.0; float lkDbT = 0.0; float lkDbI = 0.0; float lkDbG = 0.0;"],
 ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FO + FE + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
 ["  float g = 0.0; float gA = 0.0;\n  vec2 tu = lkTanS(cU, qU);",
  "  float g = 0.0; float gA = 0.0; lkDbC = 0.0; lkDbO = 0.0; lkDbM = -0.5; lkDbEF = 0.0; lkDbEV = 0.0; lkDbS = 0.0; lkDbT = 0.0;\n  vec2 tu = lkTanS(cU, qU);"],
 ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
  "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n"
  "        if (cI > 0.0 && iTp[i] < 0.5) { float eM = pkey[j] - key - uZt; float rO = lkInhRzOn(PC(j), lkArc(PC(j), qO), eM, key);"
  " float rF = lkInhRzE(j, p, tu, eM, key, cU, aU, false); float rV = lkInhRzE(j, p, tu, eM, key, cU, aU, !(lkKib >= 0 && lkJb < 0));"
  " if (cI > lkDbC) { lkDbC = cI; lkDbO = rO; lkDbM = eM; lkDbEF = rF; lkDbEV = rV; lkDbS = iSx[i]; lkDbT = iTp[i]; } cI *= rV; }"],
 ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
 ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
  "    { int lkQ = int(mod(gl_FragCoord.x, 2.0)) + 2 * int(mod(gl_FragCoord.y, 2.0)); vec3 c3 = vec3(0.0);"
  " if (lkQ == 0) c3 = vec3(lkDbG, lkDbC, lkDbO);"
  " else if (lkQ == 1) c3 = vec3(float(lab) / 128.0, lkKib >= 0 ? 1.0 : (lkJb >= 0 ? 0.5 : 0.0), 0.5 + clamp(lkDbM, -0.5, 0.5));"
  " else if (lkQ == 2) c3 = vec3(lkDbEF, lkDbEV, lkDbI);"
  " else c3 = vec3(lkDbS, lkDbT, 0.0);"
  " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
  " oInk = 0.0; oCov = lab >= 0 ? 1.0 : 0.0; if (lab < 0) lkCo = vec4(0.0); }"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p_dF.json'), 'w'), indent=0)
print('p_dF.json', len(P))

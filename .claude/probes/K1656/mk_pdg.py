# K1656 s2: writes p_dG.json, a debug patch on master (a661bb8) with f4's ease (stage 1's O-arc lkInhRzOn, iTp 0 only),
# reading the named inherited cut that wins (largest before the ease). Per 2x2 parity q (decode: dcdg.py):
#   q0: lkg | cI before the ease | the O-arc ease
#   q1: label chain / 128 | label kind (1 corner, 0.5 piece) | 0.5 + gate margin e (clamped +-0.5)
#   q2: sin of the angle between E and O at the pixel | the window's iSx | ink before the cut
#   q3: (iW + 0.3) / 1.3 | iTp | g from everything else at that point of the loop (the cut the ease cannot reach)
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
P = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; float lkDbC = 0.0; float lkDbR = 0.0; float lkDbM = -0.5; float lkDbS = 0.0; float lkDbX = 0.0; float lkDbW = -0.3; float lkDbT = 0.0; float lkDbP = 0.0; float lkDbI = 0.0; float lkDbG = 0.0;"],
 ["vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {", FO + "vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {"],
 ["  float g = 0.0; float gA = 0.0;\n  vec2 tu = lkTanS(cU, qU);",
  "  float g = 0.0; float gA = 0.0; lkDbC = 0.0; lkDbR = 0.0; lkDbM = -0.5; lkDbS = 0.0; lkDbX = 0.0; lkDbW = -0.3; lkDbT = 0.0; lkDbP = 0.0;\n  vec2 tu = lkTanS(cU, qU);"],
 ["        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);",
  "        float cI = lkCut(pd[j], iSx[i], exg, iW[i], pxw, iSc[i]);\n"
  "        if (cI > 0.0) { float rO = iTp[i] < 0.5 ? lkInhRzOn(PC(j), lkArc(PC(j), qO), pkey[j] - key - uZt, key) : 1.0;"
  " if (cI > lkDbC) { lkDbC = cI; lkDbR = rO; lkDbM = pkey[j] - key - uZt; lkDbS = sinT; lkDbX = iSx[i]; lkDbW = iW[i]; lkDbT = iTp[i]; lkDbP = g; } cI *= rO; }"],
 ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
 ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
  "    { int lkQ = int(mod(gl_FragCoord.x, 2.0)) + 2 * int(mod(gl_FragCoord.y, 2.0)); vec3 c3 = vec3(0.0);"
  " if (lkQ == 0) c3 = vec3(lkDbG, lkDbC, lkDbR);"
  " else if (lkQ == 1) c3 = vec3(float(lab) / 128.0, lkKib >= 0 ? 1.0 : (lkJb >= 0 ? 0.5 : 0.0), 0.5 + clamp(lkDbM, -0.5, 0.5));"
  " else if (lkQ == 2) c3 = vec3(lkDbS, lkDbX, lkDbI);"
  " else c3 = vec3((lkDbW + 0.3) / 1.3, lkDbT, lkDbP);"
  " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
  " oInk = 0.0; oCov = lab >= 0 ? 1.0 : 0.0; if (lab < 0) lkCo = vec4(0.0); }"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p_dG.json'), 'w'), indent=0)
print('p_dG.json', len(P))

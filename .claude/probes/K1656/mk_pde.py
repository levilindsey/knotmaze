# K1656 s1: writes p_dE.json, the third debug patch (layout rules as mk_pdc.py): the inherited entries a pixel reads
# and the j loop's depth gate on the named inherited over. Per 2x2 parity q:
#   q0: lkg | iN / 4 (entries after lkInhAt) | (the highest entry window iW + 0.3) / 1.3
#   q1: label chain / 128 | label kind (1 corner, 0.5 piece) | 0.5 + the named over's best gate margin
#       max over pieces j of that over of (pkey[j] - key - uZt), clamped to +-0.5 (0 = no such piece; < 0.5 = gated off)
#   q2: first entry's over chain / 128 | pieces of a named over seen / 4 | ink before the cut
#   q3: calibration ramps (as p_dC)
import json, os
P = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; float lkDbN = 0.0; float lkDbW = -0.3; float lkDbM = -0.5; float lkDbO = -1.0; float lkDbJ = 0.0; float lkDbI = 0.0; float lkDbG = 0.0;"],
 ["  if (iF) lkInhAt(cU, qU, p, tu);",
  "  if (iF) lkInhAt(cU, qU, p, tu); lkDbN = float(iN); lkDbW = -0.3; lkDbM = -0.5; lkDbJ = 0.0; lkDbO = iN > 0 ? float(iO[0]) : -1.0;"
  " for (int i = 0; i < iN; i++) lkDbW = max(lkDbW, iW[i]);"],
 ["    if (!(pkey[j] > key + uZt)) continue;",
  "    for (int i = 0; i < iN; i++) if (iO[i] == PC(j)) { lkDbM = max(lkDbM, pkey[j] - key - uZt); lkDbJ += 1.0; }"
  "    if (!(pkey[j] > key + uZt)) continue;"],
 ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
 ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
  "    { int lkQ = int(mod(gl_FragCoord.x, 2.0)) + 2 * int(mod(gl_FragCoord.y, 2.0)); vec3 c3 = vec3(0.0);"
  " if (lkQ == 0) c3 = vec3(lkDbG, lkDbN / 4.0, (lkDbW + 0.3) / 1.3);"
  " else if (lkQ == 1) c3 = vec3(float(lab) / 128.0, lkKib >= 0 ? 1.0 : (lkJb >= 0 ? 0.5 : 0.0), 0.5 + clamp(lkDbM, -0.5, 0.5));"
  " else if (lkQ == 2) c3 = vec3(max(lkDbO, 0.0) / 128.0, lkDbJ / 4.0, lkDbI);"
  " else c3 = vec3(fract(gl_FragCoord.x / 200.0), fract(gl_FragCoord.y / 200.0), fract((gl_FragCoord.x + gl_FragCoord.y) / 200.0));"
  " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
  " oInk = 0.0; oCov = lab >= 0 ? 1.0 : 0.0; if (lab < 0) lkCo = vec4(0.0); }"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p_dE.json'), 'w'), indent=0)
print('p_dE.json', len(P))

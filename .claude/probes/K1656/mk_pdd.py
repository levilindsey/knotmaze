# K1656 s1: writes p_dD.json, the second debug patch (see mk_pdc.py for the layout rules): the inherited far term's
# cut BEFORE its depth gate, to read whether the gate (rz) or the window switches at a step. Per 2x2 parity q:
#   q0: lkg | the strongest inherited far term's ungated cut (exg 1) | its rz (depth gate: 1 above, taper, 0 below)
#   q1: label chain / 128 | label kind (1 corner, 0.5 piece) | (key + 1) / 2   (the pixel's depth key)
#   q2: (that over's depth zN at its near point + 1) / 2 | (its window iW + 0.3) / 1.3 | ink before the cut
#   q3: calibration ramps (as p_dC)
import json, os
P = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; float lkDbU = 0.0; float lkDbR = 0.0; float lkDbZ = -1.0; float lkDbW = -0.3; float lkDbI = 0.0; float lkDbG = 0.0; float lkDbKy = -1.0;"],
 ["float g = 0.0; float gA = 0.0;", "float g = 0.0; float gA = 0.0; lkDbU = 0.0; lkDbR = 0.0; lkDbZ = -1.0; lkDbW = -0.3; lkDbKy = key;"],
 ["    float rz = zN > key + uZt ? 1.0 : (iTp[i] > 0.5 ? lkInhRz(o, sN, min(zN - key - uZt, 0.0), key) : 0.0);",
  "    float rz = zN > key + uZt ? 1.0 : (iTp[i] > 0.5 ? lkInhRz(o, sN, min(zN - key - uZt, 0.0), key) : 0.0);"
  " { float cU0 = lkCut(N.x, iSx[i], 1.0, iW[i], pxw, iSc[i]); if (cU0 > lkDbU) { lkDbU = cU0; lkDbR = rz; lkDbZ = zN; lkDbW = iW[i]; } }"],
 ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
 ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
  "    { int lkQ = int(mod(gl_FragCoord.x, 2.0)) + 2 * int(mod(gl_FragCoord.y, 2.0)); vec3 c3 = vec3(0.0);"
  " if (lkQ == 0) c3 = vec3(lkDbG, lkDbU, lkDbR);"
  " else if (lkQ == 1) c3 = vec3(float(lab) / 128.0, lkKib >= 0 ? 1.0 : (lkJb >= 0 ? 0.5 : 0.0), (lkDbKy + 1.0) / 2.0);"
  " else if (lkQ == 2) c3 = vec3((lkDbZ + 1.0) / 2.0, (lkDbW + 0.3) / 1.3, lkDbI);"
  " else c3 = vec3(fract(gl_FragCoord.x / 200.0), fract(gl_FragCoord.y / 200.0), fract((gl_FragCoord.x + gl_FragCoord.y) / 200.0));"
  " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
  " oInk = 0.0; oCov = lab >= 0 ? 1.0 : 0.0; if (lab < 0) lkCo = vec4(0.0); }"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p_dD.json'), 'w'), indent=0)
print('p_dD.json', len(P))

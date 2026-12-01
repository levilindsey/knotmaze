# K1657 s1: writes p_d1.json and p_d2.json, per-pixel debug readouts of the look's gap (no 2x2 parity: the faults are
# 1-2 px specks). Both replace the pixel's output with oInk 0, oCov 1 and the colour target = the readout (paper where
# the pixel has no label and no fringe cut). Decode with dcd.py.
#   d1: R = (label chain + 1) / 255 (a fringe pixel: its lowest covering piece's chain)
#       G = (kind * 64 + win * 8 + iF * 4 + slot * 2 + jf) / 255
#           kind: 0 fringe (lkFringe), 1 piece label, 2 corner label, 3 own (through corner, no gap)
#           win: the lkGap term that set the final g last: 0 none, 1 j loop outside a window, 2 j loop named slot over,
#                3 j loop named inherited over, 4 slot far term, 5 inherited far term
#       B = the cut applied (lkg, or the fringe's g.x * (1 - aT))
#   d2: R = ink before the cut; G = 0.5 + the named inherited over's best j-loop gate margin (pkey - key - uZt, clamped
#       +-0.5; 0 = no piece of a named over); B = iN * 0.25 (entries after lkInhAt) + 0.1 * (the inherited far loop's
#       best rz > 0)
import json, os
here = os.path.dirname(os.path.abspath(__file__))
BASE = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; int lkWn = 0; float lkDbM = -1.0; float lkDbI = 0.0; float lkDbG = 0.0; int lkDbF = -1; int lkDbC = -1; float lkDbN = 0.0; float lkDbR = 0.0; bool lkDbIF = false; bool lkDbS = false; bool lkDbJ = false;"],
 ["  float g = 0.0; float gA = 0.0;", "  float g = 0.0; float gA = 0.0; lkWn = 0; lkDbM = -1.0; lkDbR = 0.0;"],
 ["  if (iF) lkInhAt(cU, qU, p, tu);", "  if (iF) lkInhAt(cU, qU, p, tu); lkDbN = float(iN); lkDbIF = iF;"],
 ["    if (!(pkey[j] > key + uZt)) continue;",
  "    for (int i = 0; i < iN; i++) if (iO[i] == PC(j)) lkDbM = max(lkDbM, clamp(pkey[j] - key - uZt, -0.49, 0.5));\n    if (!(pkey[j] > key + uZt)) continue;"],
 ["    if (cS < 0 && !iF) g = max(g, cj);", "    if (cS < 0 && !iF) { if (cj > g) lkWn = 1; g = max(g, cj); }"],
 ["    else if (PC(j) == cS) { g = max(g, jf ? lkCut(pd[j], sinT, exg, wm, pxw, sc) : cj);",
  "    else if (PC(j) == cS) { float gO_ = g; g = max(g, jf ? lkCut(pd[j], sinT, exg, wm, pxw, sc) : cj); if (g > gO_) lkWn = 2;"],
 ["        g = max(g, cI); gA = max(gA, cI);", "        if (cI > g) lkWn = 3; g = max(g, cI); gA = max(gA, cI);"],
 ["        if (!fo) g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN);",
  "        if (!fo) { float gO_ = g; g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN); if (g > gO_) lkWn = 4; }"],
 ["    g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);", "    if (cN > g) lkWn = 5; lkDbR = max(lkDbR, rz); g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);"],
 ["  return vec2(g, gA);\n}", "  lkDbS = sl.x >= 0.0; lkDbJ = jf;\n  return vec2(g, gA);\n}"],
 ["  vec2 fq = lookQ(jU, p);", "  vec2 fq = lookQ(jU, p); lkDbF = PC(jU); lkDbG = 0.0;"],
 ["  ink *= 1.0 - g.x * (1.0 - aT); cov *= 1.0 - g.y * (1.0 - aT);",
  "  lkDbI = ink; lkDbG = g.x * (1.0 - aT); lkDbF = PC(jU);\n  ink *= 1.0 - g.x * (1.0 - aT); cov *= 1.0 - g.y * (1.0 - aT);"],
 ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
 ["    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n", "    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n    lkWn = 0; lkDbM = -1.0; lkDbI = 0.0; lkDbG = 0.0; lkDbF = -1; lkDbN = 0.0; lkDbR = 0.0; lkDbIF = false; lkDbS = false; lkDbJ = false; lkDbC = lab;\n"],
]
def out(c3):
    return ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
            "    { int kd = lkDbC >= 0 ? (lkKb >= BIG ? 3 : (lkKib >= 0 ? 2 : 1)) : 0; int ch = lkDbC >= 0 ? lkDbC : lkDbF; vec3 c3 = " + c3 + ";"
            " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
            " oInk = 0.0; oCov = ch >= 0 ? 1.0 : 0.0; if (ch < 0) lkCo = vec4(0.0); }"]
D1 = "vec3(float(ch + 1) / 255.0, float(kd * 64 + lkWn * 8 + (lkDbIF ? 4 : 0) + (lkDbS ? 2 : 0) + (lkDbJ ? 1 : 0)) / 255.0, lkDbG)"
D2 = "vec3(lkDbI, lkDbM < -0.5 ? 0.0 : 0.5 + lkDbM, lkDbN * 0.25 + (lkDbR > 0.0 ? 0.1 : 0.0))"
json.dump(BASE + [out(D1)], open(os.path.join(here, 'p_d1.json'), 'w'), indent=0)
json.dump(BASE + [out(D2)], open(os.path.join(here, 'p_d2.json'), 'w'), indent=0)
# d3: lkFringe's pixels only (paper elsewhere): R = the nearest piece's chain + 1, G = status * 40 + (that piece's
# pd - h) in half pixels (0..39), B = ink before the cut. Status: 1 a piece within h + aa, 2 the flagged-arc piece
# (within h + INH_FR) taken, 3 that piece found but its arc not flagged (dropped: no cut), 4 none within h + INH_FR,
# 5 none within h + aa and uGi <= 0 (no cut).
D3 = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; int lkD3s = 0; float lkD3d = 9.0; int lkD3c = -1; float lkD3i = 0.0;"],
 ["  int jU = -1; float kU = BIG;", "  int jU = -1; float kU = BIG; lkD3i = ink; lkD3d = 9.0; lkD3c = -1; for (int j = 0; j < np; j++) { if (pd[j] - uH < lkD3d) { lkD3d = pd[j] - uH; lkD3c = PC(j); } }"],
 ["  if (jU < 0 && uGi > 0) {", "  lkD3s = jU >= 0 ? 1 : 5;\n  if (jU < 0 && uGi > 0) {"],
 ["    if (jU >= 0) { lkWinM(PC(jU), lookQ(jU, p)); if (!lkGF) jU = -1; }",
  "    lkD3s = jU >= 0 ? 2 : 4; if (jU >= 0) { lkWinM(PC(jU), lookQ(jU, p)); if (!lkGF) { jU = -1; lkD3s = 3; } }"],
 ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
  "    oInk = min(1.0, ink); oCov = min(1.0, cov);\n    { vec3 c3 = vec3(float(lkD3c + 1) / 255.0, float(lkD3s * 40 + clamp(int(lkD3d / (2.0 * uAA) * 2.0 + 0.5), 0, 39)) / 255.0, lkD3i);"
  " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0; oInk = 0.0; oCov = lkD3s > 0 ? 1.0 : 0.0; if (lkD3s == 0) lkCo = vec4(0.0); }"],
]
json.dump(D3, open(os.path.join(here, 'p_d3.json'), 'w'), indent=0)
print('p_d1.json p_d2.json', len(BASE) + 1, 'p_d3.json', len(D3))

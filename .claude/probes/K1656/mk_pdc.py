# K1656 s1: writes p_dC.json, a debug patch (cap40pin PATCH via s2cap.ps1 -Patch) that paints every LABELLED pixel's
# fill colour with the shader's own gap terms (no ink, full coverage; run with &tlk=both so the fill shows) and leaves
# unlabelled pixels paper. 2x2 parity q = x%2 + 2*(y_gl%2), y_gl = H-1-y (image y), per q the RGB written:
#   q0: lkg (final outline cut) | (wm of the strongest cut + 0.3)/1.3 | (source + 8*iF)/16
#       source: 1 ordinary piece, 2 the slot's named piece, 3 inherited piece (cI), 4 slot far term, 5 inherited far
#   q1: label chain / 128 | label kind (1 corner, 0.5 piece, 0 other) | the strongest cut's value
#   q2: distance to the label's foot / 0.8 | label vertex lq.x / 64 | ink before the cut
#   q3: calibration ramps fract(x/200) | fract(y/200) | fract((x+y)/200)   (gl_FragCoord)
# Decode: dcd.py.
import json, os
P = [
 ["float lkTw = 0.0;", "float lkTw = 0.0; float lkDbW = -9.0; float lkDbC = 0.0; float lkDbS = 0.0; float lkDbF = 0.0; float lkDbI = 0.0; float lkDbG = 0.0; float lkDbK = 0.0; float lkDbD = 0.0;"],
 ["float g = 0.0; float gA = 0.0;", "float g = 0.0; float gA = 0.0; lkDbW = -9.0; lkDbC = 0.0; lkDbS = 0.0;"],
 ["bool iF = lkGF;", "bool iF = lkGF; lkDbF = iF ? 1.0 : 0.0;"],
 ["if (cS < 0 && !iF) g = max(g, cj);", "if (cS < 0 && !iF) g = max(g, cj); if (cS < 0 && !iF && cj > lkDbC) { lkDbC = cj; lkDbW = wm; lkDbS = 1.0; }"],
 ["else if (PC(j) == cS) { g = max(g, jf ? lkCut(pd[j], sinT, exg, wm, pxw, sc) : cj);",
  "else if (PC(j) == cS) { float lkDq = jf ? lkCut(pd[j], sinT, exg, wm, pxw, sc) : cj; if (lkDq > lkDbC) { lkDbC = lkDq; lkDbW = wm; lkDbS = 2.0; } g = max(g, jf ? lkCut(pd[j], sinT, exg, wm, pxw, sc) : cj);"],
 ["g = max(g, cI); gA = max(gA, cI);", "g = max(g, cI); gA = max(gA, cI); if (cI > lkDbC) { lkDbC = cI; lkDbW = iW[i]; lkDbS = 3.0; }"],
 ["if (!fo) g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN);",
  "if (!fo) { g = max(g, jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN); float lkDq = jf ? lkCut(N.x, sinT, exg, wm, pxw, sc) : cN; if (lkDq > lkDbC) { lkDbC = lkDq; lkDbW = wm; lkDbS = 4.0; } }"],
 ["g = max(g, cN); if (gA < 0.999) gA = max(gA, cN);", "g = max(g, cN); if (gA < 0.999) gA = max(gA, cN); if (cN > lkDbC) { lkDbC = cN; lkDbW = iW[i]; lkDbS = 5.0; }"],
 ["ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;", "lkDbI = ink; lkDbG = lkg; lkDbK = lq.x; lkDbD = length(p - lkFoot(lab, lq)); ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;"],
 ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
  "    { int lkQ = int(mod(gl_FragCoord.x, 2.0)) + 2 * int(mod(gl_FragCoord.y, 2.0)); vec3 c3 = vec3(0.0);"
  " if (lkQ == 0) c3 = vec3(lkDbG, (lkDbW + 0.3) / 1.3, (lkDbS + 8.0 * lkDbF) / 16.0);"
  " else if (lkQ == 1) c3 = vec3(float(lab) / 128.0, lkKib >= 0 ? 1.0 : (lkJb >= 0 ? 0.5 : 0.0), lkDbC);"
  " else if (lkQ == 2) c3 = vec3(lkDbD / 0.8, lkDbK / 64.0, lkDbI);"
  " else c3 = vec3(fract(gl_FragCoord.x / 200.0), fract(gl_FragCoord.y / 200.0), fract((gl_FragCoord.x + gl_FragCoord.y) / 200.0));"
  " lkCo = vec4(clamp(c3, 0.0, 1.0), 1.0); lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"
  " oInk = 0.0; oCov = lab >= 0 ? 1.0 : 0.0; if (lab < 0) lkCo = vec4(0.0); }"],
]
json.dump(P, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p_dC.json'), 'w'), indent=0)
print('p_dC.json', len(P))

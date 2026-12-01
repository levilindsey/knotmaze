# K1657 s2: prototype patches of the corner-pixel rule (the output site's lkGap call), for captures on the s1 build.
#   c1: a corner label's gap is cut at p's projection onto the label arm when that arm is flagged there, else at p's
#       projection onto the OTHER arm when that one is flagged (its chain and s stand in for the label's in lkGap);
#       a corner with neither arm flagged keeps the fixed corner point
import json, os
here = os.path.dirname(os.path.abspath(__file__))
FIND = "if (lkKb < BIG) { int lkgN = 1; for (int lkgI = 0; lkgI < lkgN; lkgI++) { lkg2 = lkGap(lkKb, p, lq, lab);"
PRE = ("if (lkKb < BIG) { vec2 lkCq = lq; int lkCc = lab; float lkCsb = lkSb; int lkCs0 = lkCs; float lkSb0 = lkSb;"
       " if (lkKib >= 0 && lkJb < 0) { vec4 cK3 = F(uOK + 6 * lkKib + 3); vec4 cK4 = F(uOK + 6 * lkKib + 4); vec4 cK5 = F(uOK + 6 * lkKib + 5);"
       " bool cA = lab == int(cK3.x) && lkSb == cK3.z; vec2 qL = lookQs(lab, lkArmS(lab, lkSb, p, cA ? cK4.zw : cK5.xy)); lkWinM(lab, qL);"
       " if (lkGF) lkCq = qL; else { int oc = cA ? int(cK3.y) : int(cK3.x); float os = cA ? cK3.w : cK3.z; vec2 qO = lookQs(oc, lkArmS(oc, os, p, cA ? cK5.xy : cK4.zw)); lkWinM(oc, qO);"
       " if (lkGF) { lkCq = qO; lkCc = oc; lkCsb = os; } } }"
       " int lkgN = 1; for (int lkgI = 0; lkgI < lkgN; lkgI++) { lkSb = lkCsb; lkCs = lkCc == lab ? lkCs0 : lkCc; lkg2 = lkGap(lkKb, p, lkCq, lkCc); lkSb = lkSb0; lkCs = lkCs0;")
json.dump([[FIND, PRE]], open(os.path.join(here, 'p_c1.json'), 'w'), indent=0)
print('p_c1.json')
# c2: c1, and a named inherited over that is the corner's other arm cuts by the inherited gate alone (K1627 s3's
#     other-arm height test lifted in the inherited loop); c3: that alone, on the fixed corner point
OCS = "if (o == oC && !(zN - N.x * uZt / uH > oKey + uZt)) continue;"
json.dump([[FIND, PRE], [OCS, ""]], open(os.path.join(here, 'p_c2.json'), 'w'), indent=0)
json.dump([[OCS, ""]], open(os.path.join(here, 'p_c3.json'), 'w'), indent=0)
print('p_c2.json p_c3.json')
# c4: c2, and the flagged arm's key is its z at p's projection less zt (the corner's key read where the pixel is,
#     not at the fixed tangent point)
PRE4 = PRE.replace(" int lkgN = 1;", " float lkCk = lkKb; if (lkCq != lq || lkCc != lab) { float lkMz0 = mz; float lkCa = lkArc(lkCc, lkCq); lkCk = depth(lkCc, lkCa, keyBin(lkCc, lkCa)) - uZt; mz = lkMz0; } int lkgN = 1;").replace("lkg2 = lkGap(lkKb, p, lkCq, lkCc);", "lkg2 = lkGap(lkCk, p, lkCq, lkCc);")
assert PRE4 != PRE
json.dump([[FIND, PRE4], [OCS, ""]], open(os.path.join(here, 'p_c4.json'), 'w'), indent=0)
print('p_c4.json')
# c5: c4 without c2's lift (the K1627 s3 other-arm test kept in the inherited loop)
json.dump([[FIND, PRE4]], open(os.path.join(here, 'p_c5.json'), 'w'), indent=0)
print('p_c5.json')

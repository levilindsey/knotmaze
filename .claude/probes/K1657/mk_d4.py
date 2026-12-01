# K1657 s2: corner-label readouts (kind C only; every other pixel paper). Decode with dcd4.py.
#   d4a: R = the cut applied now (lkg), G = the label arm's lkGap at the label q with the K1627 s3 other-arm rule off
#        (lkKib -1), B = the OTHER arm's lkGap at p's projection onto it (lkArmS, as lkCornerMix), key = its tangent z - zt
#   d4b: R = the other arm's corner-mix weight (lkCornerMix's w, from the other arm's side), G = flags: 1 label arm flagged
#        at the label q, 2 other arm flagged at its projection, 4 label is arm A, 8 the other arm is a named inherited over
#        of the label arm (iO after lkGap), B = mix(lkg, other-arm cut, weight)
import json, os
here = os.path.dirname(os.path.abspath(__file__))
SITE = "lkBs = 1.0; lkTw = 0.0; LKDK } float lkg = lkg2.x;"
CALC = (" float dbW = -1.0; float dbGL = -1.0; float dbGO = -1.0; int dbF = 0; bool dbC = lkKib >= 0 && lkJb < 0;"
        " if (dbC) { vec4 dK2 = F(uOK + 6 * lkKib + 2); vec4 dK3 = F(uOK + 6 * lkKib + 3); vec4 dK4 = F(uOK + 6 * lkKib + 4); vec4 dK5 = F(uOK + 6 * lkKib + 5);"
        " bool dlA = lab == int(dK3.x) && lkSb == dK3.z; int doc = dlA ? int(dK3.y) : int(dK3.x); float dos = dlA ? dK3.w : dK3.z; vec2 doT = dlA ? dK5.xy : dK4.zw; float doz = dlA ? dK4.y : dK4.x;"
        " float ddA = max(0.0, -dot(p - dK4.zw, dK2.xy)); float ddB = max(0.0, -dot(p - dK5.xy, dK2.zw)); float dw = ddA + ddB > 0.0 ? ddA / (ddA + ddB) : 0.5; dbW = dlA ? dw : 1.0 - dw;"
        " lkWinM(lab, lq); if (lkGF) dbF += 1; if (dlA) dbF += 4;"
        " int dCs = lkCs; int dKi = lkKib; vec2 doq = lookQs(doc, lkArmS(doc, dos, p, doT)); int dN = 2 + min(lkKib, 0) * 9;"
        " for (int t = 0; t < dN; t++) { int tc = t == 0 ? lab : doc; vec2 tq = t == 0 ? lq : doq; lkCs = t == 0 ? dCs : doc; lkKib = -1; if (t == 1) { lkWinM(doc, doq); if (lkGF) dbF += 2; } float tg = lkGap(t == 0 ? lkKb : doz - uZt, p, tq, tc).x; if (t == 0) { dbGL = tg; for (int i = 0; i < iN; i++) if (iO[i] == doc) dbF = dbF | 8; } else dbGO = tg; }"
        " lkCs = dCs; lkKib = dKi; }")
def out(c3):
    return ["    oInk = min(1.0, ink); oCov = min(1.0, cov);",
            "    oInk = min(1.0, ink); oCov = min(1.0, cov); if (dbC) { lkCo = vec4(clamp(" + c3 + ", 0.0, 1.0), 1.0); oInk = 0.0; oCov = 1.0; } else { lkCo = vec4(0.0); oInk = 0.0; oCov = 0.0; }"
            " lkE = 0.0; lkHi = 0.0; lkHiC = vec3(0.0); lkHiA = 0.0;"]
# dbC and friends must be visible at the output: declare them before the label block
DECL = ["    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n",
        "    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n    float dbW = -1.0; float dbGL = -1.0; float dbGO = -1.0; int dbF = 0; bool dbC = false; float dbG = 0.0;\n"]
CALC2 = CALC.replace(" float dbW = -1.0; float dbGL = -1.0; float dbGO = -1.0; int dbF = 0; bool dbC = lkKib >= 0 && lkJb < 0;", " dbC = lkKib >= 0 && lkJb < 0; dbG = lkg;")
P = [DECL, [SITE, SITE + CALC2]]
A = "vec3(dbG, max(dbGL, 0.0), max(dbGO, 0.0))"
B = "vec3(max(dbW, 0.0), float(dbF) / 255.0, mix(dbG, max(dbGO, 0.0), max(dbW, 0.0)))"
json.dump(P + [out(A)], open(os.path.join(here, 'p_d4a.json'), 'w'), indent=0)
json.dump(P + [out(B)], open(os.path.join(here, 'p_d4b.json'), 'w'), indent=0)
print('p_d4a.json p_d4b.json')

# K1733 s1 step 2: THROWAWAY debug colour of the shadow gap by which border code drew it (never commit the patched
# source). Tints the shadow (sw.x) and the border look's underlay (sb) by lkGap's code side for the pixel:
#   green  = both borders' codes equal          yellow  = equal, code with no fade (fs 0)
#   red    = codes differ, pixel took the LEFT  magenta = left, no fade
#   blue   = codes differ, pixel took the RIGHT cyan    = right, no fade
#   grey   = shadow with no lkGap record
#   python dbg_patch.py <gf_look.ts>
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    n = s.count(a)
    assert n == 1, (n, a[:80])
    s = s.replace(a, b)
rep("vec2 lkGap(float key, vec2 p, vec2 qU, int cU) {\n", "float lkDbgA = 0.0; float lkDbgC = 0.0;\nvec2 lkGap(float key, vec2 p, vec2 qU, int cU) {\n")
rep("vec2 sc = vec2(1.0); vec2 scA = sc; bool jf = false; bool fo = false;", "vec2 sc = vec2(1.0); vec2 scA = sc; bool jf = false; bool fo = false; float dS = 0.0;")
rep("if (pkR != pk) { vec2 fU = lkFoot(cU, qU); if ((tu.x * (p.y - fU.y) - tu.y * (p.x - fU.x)) < 0.0) pk = pkR; }",
    "dS = 0.1; if (pkR != pk) { dS = 0.2; vec2 fU = lkFoot(cU, qU); if ((tu.x * (p.y - fU.y) - tu.y * (p.x - fU.x)) < 0.0) { pk = pkR; dS = 0.3; } }")
rep("  return vec2(g, gA);\n}", "  if (gA > lkDbgA) { lkDbgA = gA; lkDbgC = dS + (dS > 0.0 && scA.y < 0.05 ? 0.4 : 0.0); }\n  return vec2(g, gA);\n}")
rep("oSh = vec4(lkSh, lkShB, lkShE, 0.0); // K1688", "oSh = vec4(lkSh, lkShB, lkShE, lkDbgC); // K1688")
rep("    if (sw.x > 0.0) o.rgb *= 1.0 - sw.x;\n    if (uLook == 1 && sb > 0.0) o += (1.0 - o.a) * vec4(0.0, 0.0, 0.0, sb * cov);",
    "    float dc = sw.w; vec3 tc = dc > 0.65 ? vec3(0.0, 0.9, 0.9) : dc > 0.55 ? vec3(1.0, 0.0, 1.0) : dc > 0.45 ? vec3(0.9, 0.9, 0.0) : dc > 0.25 ? vec3(0.1, 0.2, 1.0) : dc > 0.15 ? vec3(1.0, 0.1, 0.1) : dc > 0.05 ? vec3(0.0, 0.8, 0.0) : vec3(0.5);\n"
    "    if (sw.x > 0.0) { o.rgb *= 1.0 - sw.x; o.rgb = mix(o.rgb, tc * o.a, min(1.0, sw.x * 2.0)); }\n"
    "    if (uLook == 1 && sb > 0.0) o += (1.0 - o.a) * vec4(tc * sb * cov, sb * cov);")
open(p, "w", encoding="utf-8", newline="").write(s)
print("patched", p)

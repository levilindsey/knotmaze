# K1424 s7: the DEBUG read of who is on top where c5's neighbour-fan cover fires (never commit the result to src;
# restore with `git checkout -- src/render/gpu_field/gf_look.ts src/render/gpu_field/gf_app.ts`).
#   python dbg7_apply.py <worktree> [b]
# Mode b (identities): R = label chain, G = the band thread's over chain (lkGwSlot at the tube's nearest point) + 1
#   (0 = none), B = 0xA0 | dbg band & 15.
# At each pixel where the cover fires (first band to fire = the "dbg band"), the look's output is replaced by raw
# bytes (the composite passes them through unshaded):
#   R = dbg band & 63 | label is one of the band's own chains (cA or cB) <<6 | the fan's own band painted BEFORE it <<7
#   G = 128 + round(clamp((zB - zL) * 40, -127, 127)): zB the band thread's KEY depth (depth()) at the tube's nearest
#       point, zL the label's at the pixel's sample (lq)
#   B = 0xA0 | label under the band's thread (lkGwSlot(lab, lq).x is cA or cB) | label under another thread <<1
#       | band thread under some thread (lkGwSlot(band, qb).x >= 0; never the label, c5's test) <<2 | zL > 0.05 <<3
import sys, os, re
wt = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else ''
fl = os.path.join(wt, 'src/render/gpu_field/gf_look.ts')
fa = os.path.join(wt, 'src/render/gpu_field/gf_app.ts')
L = open(fl, encoding='utf-8').read()
A = open(fa, encoding='utf-8').read()

def rep(s, old, new, n=1):
    c = s.count(old)
    if c != n: raise SystemExit(f'anchor count {c} != {n}: {old[:80]!r}')
    return s.replace(old, new)

A = rep(A, '    stats,\n', '    stats,\n    get dbgRt() { return rtTab; }, // K1424 s7 DEBUG\n')
L = rep(L, '  bands: GfRouteBandInfo[] = [];\n', '  bands: GfRouteBandInfo[] = []; dbgJn: number[] = [];\n')
L = rep(L, '    const bands: GfRouteBandInfo[] = [];\n', '    const bands: GfRouteBandInfo[] = []; const dbgJn: number[] = [];\n')
L = re.sub(r'(      discs\.push\(\{ x: jx[^\n]*?\);)', r'\1 dbgJn.push(ji);', L, count=1)
L = rep(L, '    this.bands = bands;\n', '    this.bands = bands; this.dbgJn = dbgJn;\n')
L = rep(L, 'float lkRI = 0.0; float lkRT = 0.0; float lkRE = 0.0;\n',
        'float lkRI = 0.0; float lkRT = 0.0; float lkRE = 0.0;\n'
        'bool lkDbg = false; vec3 lkDbgC = vec3(0.0); int lkDbgBi = -1; bool lkDbgOB = false; bool lkDbgSame = false; bool lkDbgLB = false; bool lkDbgLO = false; bool lkDbgBU = false; float lkDbgZL = 0.0; float lkDbgZB = 0.0; int lkDbgLab = -1; int lkDbgX = -1; // K1424 s7 DEBUG\n')
L = rep(L, '  lkRI = 0.0; lkRT = 0.0; lkRE = 0.0;\n  vec4 hd = RT(0);',
        '  lkRI = 0.0; lkRT = 0.0; lkRE = 0.0;\n  lkDbgBi = -1; lkDbgOB = false;\n  vec4 hd = RT(0);')
L = rep(L, '      if (!(gw.x >= 0.0 && int(gw.x + 0.5) == lab)) inFan = true;\n',
        '      if (!(gw.x >= 0.0 && int(gw.x + 0.5) == lab)) { inFan = true; if (lkDbgBi < 0) {\n'
        '        lkDbgBi = bi; int cbD = zz <= 0.0 ? cA : cB; vec2 qbD = vec2(floor(bs), fract(bs));\n'
        '        float mzD = mz; float aLD = lkArc(lab, lq); lkDbgZL = depth(lab, aLD, keyBin(lab, aLD));\n'
        '        float aBD = lkArc(cbD, qbD); lkDbgZB = depth(cbD, aBD, keyBin(cbD, aBD)); mz = mzD;\n'
        '        vec3 glD = lkGwSlot(lab, lq); int goD = int(glD.x + 0.5);\n'
        '        lkDbgSame = lab == cA || lab == cB; lkDbgLB = glD.x >= 0.0 && (goD == cA || goD == cB);\n'
        '        lkDbgLO = glD.x >= 0.0 && !lkDbgLB; lkDbgBU = gw.x >= 0.0; lkDbgLab = lab; lkDbgX = gw.x >= 0.0 ? int(gw.x + 0.5) : -1;\n'
        '      } }\n')
L = rep(L, '        outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov);\n',
        '        if (bi != lkDbgBi && bDisc == fanD && lkDbgBi < 0) lkDbgOB = true;\n'
        '        outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov);\n')
L = rep(L, '    }\n  }\n  return outc;\n}',
        '    }\n  }\n'
        '  if (lkDbgBi >= 0 && !lkDbg) {\n'
        '    lkDbg = true;\n'
        '    int r8 = (lkDbgBi & 63) | (lkDbgSame ? 64 : 0) | (lkDbgOB ? 128 : 0);\n'
        '    int g8 = 128 + int(clamp((lkDbgZB - lkDbgZL) * 40.0, -127.0, 127.0) + (lkDbgZB >= lkDbgZL ? 0.5 : -0.5));\n'
        '    int b8 = 160 | (lkDbgLB ? 1 : 0) | (lkDbgLO ? 2 : 0) | (lkDbgBU ? 4 : 0) | (lkDbgZL > 0.05 ? 8 : 0);\n'
        + ('    r8 = lkDbgLab & 255; g8 = (lkDbgX + 1) & 255; b8 = 160 | (lkDbgBi & 15);\n' if MODE == 'b' else '') +
        '    lkDbgC = vec3(float(r8), float(g8), float(b8)) / 255.0;\n'
        '  }\n'
        '  return outc;\n}')
lines = L.split('\n')
hit = [i for i, s in enumerate(lines) if s.lstrip().startswith('["  o0 = vec4(oInk, oCov, 0.0, 1.0);')]
if len(hit) != 1: raise SystemExit(f'output site lines {hit}')
i = hit[0]
old = 'o1 = lkCo; o2 = vec4(lkHiC, lkHiA);'
if lines[i].count(old) != 1: raise SystemExit('output site anchor')
lines[i] = lines[i].replace(old, old + ' if (lkDbg) { o0.y = 1.0; o1 = vec4(lkDbgC, 1.0); o2 = vec4(1.0, 254.0, 3.0, 252.0) / 255.0; }')
L = '\n'.join(lines)
L = rep(L, '  vec4 hh = texelFetch(uHi, q, 0);\n',
        '  vec4 hh = texelFetch(uHi, q, 0);\n'
        '  if (all(lessThan(abs(hh - vec4(1.0, 254.0, 3.0, 252.0) / 255.0), vec4(0.4 / 255.0)))) { o = vec4(k.rgb, 1.0); return; } // K1424 s7 DEBUG\n')
open(fl, 'w', encoding='utf-8', newline='').write(L)
open(fa, 'w', encoding='utf-8', newline='').write(A)
print('dbg7 applied')

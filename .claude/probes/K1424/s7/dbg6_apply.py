# K1424 s6: apply the DEBUG read to the working tree's gf_look.ts / gf_app.ts (never commit the result to src;
# restore with `git checkout -- src/render/gpu_field/gf_look.ts src/render/gpu_field/gf_app.ts`).
#   python dbg6_apply.py <worktree>
# At each pixel where c5's neighbour-fan cover fires (first band to fire = the "dbg band"), the look's output is
# replaced by raw bytes (the composite passes them through unshaded):
#   R = dbg band & 63 | dbg band drew its border stroke there <<6 | the fan's own band painted BEFORE it <<7
#   G = q7(gp before the dbg band's mix) <<5 | q7(the dbg band's material gold bm.a) <<2 | own band painted AFTER <<1 | dbg cov > 0.99
#   B = 0xA0 | q7(gp at lkRoute's return) | the own band's material gold > 0.5 <<3
# q7(x) = round(clamp(x) * 7). B's high nibble 0xA0 marks a valid debug pixel.
import sys, os, re
wt = sys.argv[1]
fl = os.path.join(wt, 'src/render/gpu_field/gf_look.ts')
fa = os.path.join(wt, 'src/render/gpu_field/gf_app.ts')
L = open(fl, encoding='utf-8').read()
A = open(fa, encoding='utf-8').read()

def rep(s, old, new, n=1):
    c = s.count(old)
    if c != n: raise SystemExit(f'anchor count {c} != {n}: {old[:80]!r}')
    return s.replace(old, new)

A = rep(A, '    stats,\n', '    stats,\n    get dbgRt() { return rtTab; }, // K1424 s6 DEBUG\n')
L = rep(L, '  bands: GfRouteBandInfo[] = [];\n', '  bands: GfRouteBandInfo[] = []; dbgJn: number[] = [];\n')
L = rep(L, '    const bands: GfRouteBandInfo[] = [];\n', '    const bands: GfRouteBandInfo[] = []; const dbgJn: number[] = [];\n')
L = re.sub(r'(      discs\.push\(\{ x: jx[^\n]*?\);)', r'\1 dbgJn.push(ji);', L, count=1)
L = rep(L, '    this.bands = bands;\n', '    this.bands = bands; this.dbgJn = dbgJn;\n')
L = rep(L, 'float lkRI = 0.0; float lkRT = 0.0; float lkRE = 0.0;\n',
        'float lkRI = 0.0; float lkRT = 0.0; float lkRE = 0.0;\n'
        'bool lkDbg = false; vec3 lkDbgC = vec3(0.0); int lkDbgBi = -1; bool lkDbgOB = false; bool lkDbgOA = false; bool lkDbgSt = false; bool lkDbgOG = false; float lkDbgGB = 0.0; float lkDbgGM = 0.0; float lkDbgCv = 0.0; // K1424 s6 DEBUG\n'
        'int lkDbgQ(float x) { return int(clamp(x, 0.0, 1.0) * 7.0 + 0.5); }\n')
L = rep(L, '  lkRI = 0.0; lkRT = 0.0; lkRE = 0.0;\n  vec4 hd = RT(0);',
        '  lkRI = 0.0; lkRT = 0.0; lkRE = 0.0;\n  lkDbgBi = -1; lkDbgOB = false; lkDbgOA = false; lkDbgSt = false; lkDbgOG = false;\n  vec4 hd = RT(0);')
L = rep(L, '      if (!(gw.x >= 0.0 && int(gw.x + 0.5) == lab)) inFan = true;\n',
        '      if (!(gw.x >= 0.0 && int(gw.x + 0.5) == lab)) { inFan = true; if (lkDbgBi < 0) lkDbgBi = bi; }\n')
L = rep(L, '        outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov);\n',
        '        if (bi == lkDbgBi) { lkDbgGB = gp; lkDbgGM = bm.a / wsum; lkDbgCv = cov; }\n'
        '        else if (bDisc == fanD) { if (lkDbgBi < 0) lkDbgOB = true; else lkDbgOA = true; if (bm.a / wsum > 0.5) lkDbgOG = true; }\n'
        '        outc = mix(outc, bm.rgb / wsum, cov); gp = mix(gp, bm.a / wsum, cov);\n')
L = rep(L, '          if (t > lkRT) { lkRT = t; lkRE = 0.7 * ss(0.62, 0.85, clamp(bd / uH, 0.0, 1.0)); }\n        }\n',
        '          if (t > lkRT) { lkRT = t; lkRE = 0.7 * ss(0.62, 0.85, clamp(bd / uH, 0.0, 1.0)); }\n'
        '          if (bi == lkDbgBi && (1.0 - ss(uW - uAA, uW + uAA, x)) * ss(-uAA, uAA, x) > 0.02) lkDbgSt = true;\n        }\n')
L = rep(L, '    }\n  }\n  return outc;\n}',
        '    }\n  }\n'
        '  if (lkDbgBi >= 0 && !lkDbg) {\n'
        '    lkDbg = true;\n'
        '    int r8 = (lkDbgBi & 63) | (lkDbgSt ? 64 : 0) | (lkDbgOB ? 128 : 0);\n'
        '    int g8 = (lkDbgQ(lkDbgGB) << 5) | (lkDbgQ(lkDbgGM) << 2) | (lkDbgOA ? 2 : 0) | (lkDbgCv > 0.99 ? 1 : 0);\n'
        '    int b8 = 160 | lkDbgQ(gp) | (lkDbgOG ? 8 : 0);\n'
        '    lkDbgC = vec3(float(r8), float(g8), float(b8)) / 255.0;\n'
        '  }\n'
        '  return outc;\n}')
# the output site (the SITES entry that writes o0/o1/o2), and the composite's pass-through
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
        '  if (all(lessThan(abs(hh - vec4(1.0, 254.0, 3.0, 252.0) / 255.0), vec4(0.4 / 255.0)))) { o = vec4(k.rgb, 1.0); return; } // K1424 s6 DEBUG\n')
open(fl, 'w', encoding='utf-8', newline='').write(L)
open(fa, 'w', encoding='utf-8', newline='').write(A)
print('dbg6 applied')

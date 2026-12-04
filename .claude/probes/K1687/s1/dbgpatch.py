# K1687 s1: patch a COPY of tables.ts (out/dbgsrc) with logs for one junction's corner pairs (env GF_DBGJ=<junction id>).
#   python dbgpatch.py <copied tables.ts>
import re, sys
f = sys.argv[1]; L = open(f, encoding='utf8').read().split('\n')
i0 = next(i for i, t in enumerate(L) if 'for (let pass = 0; pass < 3; pass++) {' in t)
i1 = next(i for i, t in enumerate(L) if 'const c0 = got[0]; const c1 = got[1];' in t)
for i in range(i0 + 1, i1):
    if re.search(r'\bcontinue;', L[i]) and 'for (' not in L[i]:
        L[i] = L[i].replace('continue;', '{ if (DBG) console.log("DBG skip pass", pass, "line", %d); continue; }' % (i + 1), 1)
L[i0] = L[i0] + ' const DBG = (J as { id?: string }).id === (globalThis as any).process?.env?.GF_DBGJ; if (DBG) console.log("DBG pair", A0.c, A0.ei, B0.c, B0.ei, "th", (th * 180 / Math.PI).toFixed(1), "L", A0.L, A0.Lcut, A0.L0, B0.L, B0.Lcut, B0.L0, "pass", pass, "kxHit", kxHit);'
L[i1] = L[i1] + ' if ((J as { id?: string }).id === (globalThis as any).process?.env?.GF_DBGJ) console.log("DBG got", JSON.stringify(c0 && { r: c0.r, th: c0.theta }), JSON.stringify(c1 && { r: c1.r, th: c1.theta, sag: c1.r * (1 / Math.sin(c1.theta / 2) - 1) }));'
# log r after the growth
for i in range(i0 + 1, i1):
    if 'if (!(r > 1e-9)) {' in L[i]:
        L[i] = '      if (DBG) console.log("DBG r", pass, r, "V", V.x, V.y);\n' + L[i]; break
open(f, 'w', encoding='utf8').write('\n'.join(L))
print('patched', i0 + 1, i1 + 1)

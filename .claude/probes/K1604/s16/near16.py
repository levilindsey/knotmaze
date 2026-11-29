# K1604 s16: for each of version 1's added-cut pixels, the pixel distance to the nearest pixel master cuts by the same over O
# (any label; cut0 > TH with e > 0), within the diag window. Per group: 5th / 50th / 95th percentile and max.
import json, os, sys
import numpy as np
exec(open('places16.py').read())
TH = float(sys.argv[1]) if len(sys.argv) > 1 else 0.05
for cls, nm, m, x, y in P:
    D = json.load(open('out/dg16_%s.json' % nm)); M = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' in f and f['e'] > 0 and f['cut0'] > TH: M.setdefault((r['lab'], f['o']), []).append((r['x'], r['y']))
    G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f: continue
            ad = f['cut'] - (f['cut0'] if f['e'] > 0 else 0.0)
            if ad <= 0.03: continue
            Mo = np.array(M.get((r['lab'], f['o']), [(1e4, 1e4)]), float); dmin = np.sqrt(((Mo - [r['x'], r['y']]) ** 2).sum(1)).min()
            G.setdefault((r['lab'], f['o'], f['x']), []).append((ad, dmin))
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        A = np.array(v)
        if len(A) < 3: continue
        print('%-6s %-8s E%-3d O%-3d x%-4d %4d | px to master cut: %5.1f %5.1f %5.1f max %5.1f | ad-weighted mean %5.1f' % (cls, nm, k[0], k[1], k[2], len(A), *np.percentile(A[:, 1], [5, 50, 95]), A[:, 1].max(), (A[:, 0] * A[:, 1]).sum() / A[:, 0].sum()))

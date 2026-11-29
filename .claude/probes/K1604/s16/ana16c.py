# K1604 s16: for each of version 1's added-cut pixels, master's far cut by the same over O at the pixel under the probe p'
# (O moved along itself to its rise above this pixel's key). mP = that cut (0 = master cuts nothing there).
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
exec(open(os.path.join(here, 'places16.py')).read())
for cls, nm, m, x, y in P:
    D = json.load(open(os.path.join(O, 'dg16_%s.json' % nm))); R = D['rows']
    idx = {(r['x'], r['y']): r for r in R}
    G = {}
    for r in R:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f or not f.get('g16'): continue
            mc = f['cut0'] if f['e'] > 0 else 0.0; ad = f['cut'] - mc
            if ad <= 0.03: continue
            qx, qy = f['g16']['qx'], f['g16']['qy']
            rq = idx.get((qx, qy)); mP = np.nan; i0 = np.nan
            if rq is not None:
                i0 = rq['ink0']; mP = 0.0
                for f2 in rq['farI'] or []:
                    if f2.get('o') == f['o'] and 'cut0' in f2 and f2['e'] > 0: mP = max(mP, f2['cut0'])
            G.setdefault((r['lab'], f['o'], f['x']), []).append((ad, mP, i0, rq['lab'] if rq else -9))
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        if len(v) < 3: continue
        A = np.array([(a, b, c) for a, b, c, d in v], float); labs = sorted(set(d for a, b, c, d in v))
        kept = np.minimum(A[:, 0], np.nan_to_num(A[:, 1]))
        print('%-6s %-8s E%-3d O%-3d x%-4d %4d | mP %5.2f..%5.2f  mP>0.03 %3d  ink0(p\') %4.2f..%4.2f  lab(p\') %s | kept %3.0f%%' % (cls, nm, k[0], k[1], k[2], len(v), np.nanmin(A[:, 1]), np.nanmax(A[:, 1]), (A[:, 1] > 0.03).sum(), np.nanmin(A[:, 2]), np.nanmax(A[:, 2]), labs, 100 * kept.sum() / A[:, 0].sum()))

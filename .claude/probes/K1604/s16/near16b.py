# K1604 s16: per (E, O, x) group, version 1's added pixels against master's cut of the same (E, O, x): pixel distance and
# E-arc distance (labArc) to the nearest master-cut pixel; also master's cut arc interval on E.
import json, sys
import numpy as np
exec(open('places16.py').read())
TH = float(sys.argv[1]) if len(sys.argv) > 1 else 0.05
for cls, nm, m, x, y in P:
    D = json.load(open('out/dg16_%s.json' % nm)); M = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' in f and f['e'] > 0 and f['cut0'] > TH: M.setdefault((r['lab'], f['o'], f['x']), []).append((r['x'], r['y'], r.get('labArc', np.nan)))
    G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f: continue
            ad = f['cut'] - (f['cut0'] if f['e'] > 0 else 0.0)
            if ad <= 0.03: continue
            k = (r['lab'], f['o'], f['x']); Mo = np.array(M.get(k, [(1e4, 1e4, 1e4)]), float)
            G.setdefault(k, []).append((ad, np.sqrt(((Mo[:, :2] - [r['x'], r['y']]) ** 2).sum(1)).min(), np.nanmin(np.abs(Mo[:, 2] - r.get('labArc', np.nan))), r.get('labArc', np.nan)))
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        A = np.array(v)
        if len(A) < 3: continue
        Mo = np.array(M.get(k, [(0, 0, np.nan)]))
        print('%-6s %-8s E%-3d O%-3d x%-4d %4d | px max %7.1f | arc max %7.2f | added arc %6.2f..%6.2f | master arc %6.2f..%6.2f' % (cls, nm, k[0], k[1], k[2], len(A), A[:, 1].max(), np.nanmax(A[:, 2]), np.nanmin(A[:, 3]), np.nanmax(A[:, 3]), np.nanmin(Mo[:, 2]), np.nanmax(Mo[:, 2])))

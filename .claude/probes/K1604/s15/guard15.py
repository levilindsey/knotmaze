# K1604 s15: try a guard on version 1's added cut in the mirror's records: factor = ss(lo, hi, dEO) (dEO = E's centreline
# to O's, the ribbons overlap below 2H) and optionally a master-cut-nearby requirement. Per group: v1's added cut, the
# residual after the guard (max, px over 0.03), and the share of added cut kept.  python guard15.py lo hi
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
lo, hi = float(sys.argv[1]), float(sys.argv[2])
# --proxy: the shader-cheap stand-in d + dE (pixel to O's centreline plus pixel to E's) instead of dEO from E's foot
PX = '--proxy' in sys.argv
ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
R = json.load(open(os.path.join(O, 'ana15.json')))
for o in R:
    D = json.load(open(os.path.join(O, 'dg_%s.json' % o['nm'])))
    G = {}
    for r in D['rows']:
        for f in r['farI'] or []:
            if 'cut0' not in f: continue
            k = (r['lab'], f['o'], f['x']); m = f['cut0'] if f['e'] > 0 else 0.0; ad = f['cut'] - m
            if ad <= 0.01: continue
            q = f['d'] + f['dE'] if PX else f['dEO']
            G.setdefault(k, []).append((ad, ad * ss(lo, hi, q), r['ink0']))
    line = []
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        a = np.array(v); vis = a[:, 2] > 0.5
        if vis.sum() < 5: continue
        line.append('E%d O%d: add %d px (sum %.1f) -> left %d px >0.03, max %.2f, kept %.0f%%' % (k[0], k[1], (a[vis, 0] > 0.03).sum(), a[vis, 0].sum(), (a[vis, 1] > 0.03).sum(), a[vis, 1].max(), 100 * a[vis, 1].sum() / max(a[vis, 0].sum(), 1e-9)))
    print('%-6s %-8s %s' % (o['cls'], o['nm'], ' | '.join(line)))

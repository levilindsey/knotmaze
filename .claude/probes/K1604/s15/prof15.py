# K1604 s15: profile along E's arc t for each place's main groups: per t bin, E-O centreline distance (dEO), O's depth
# margin e, master's far cut and version 1's, on pixels with cut0 > 0.05.  python prof15.py nm[,nm...] [--bin 0.05]
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; BIN = float(a[a.index('--bin') + 1]) if '--bin' in a else 0.05
for nm in a[0].split(','):
    D = json.load(open(os.path.join(O, 'dg_%s.json' % nm))); G = {}
    for r in D['rows']:
        for f in r['farI'] or []:
            if 'cut0' not in f or f['cut0'] < 0.05 or r['lab'] < 0: continue
            G.setdefault((r['lab'], f['o'], f['x']), []).append((f['t'], f['dEO'], f['e'], f['cut0'] if f['e'] > 0 else 0, f['cut'], f['sT']))
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1]))[:2]:
        A = np.array(v)
        if len(A) < 10: continue
        print('%s E%d O%d x%d' % (nm, *k))
        for b in np.arange(np.floor(A[:, 0].min() / BIN) * BIN, A[:, 0].max() + BIN, BIN):
            s = A[(A[:, 0] >= b) & (A[:, 0] < b + BIN)]
            if not len(s): continue
            print('   t %5.2f n %3d dEO %.3f..%.3f e %+.3f..%+.3f  master %.2f  v1 %.2f  sT %.2f' % (b, len(s), s[:, 1].min(), s[:, 1].max(), s[:, 2].min(), s[:, 2].max(), s[:, 3].max(), s[:, 4].max(), np.median(s[:, 5])))

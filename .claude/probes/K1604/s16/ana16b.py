# K1604 s16: per place and (E, O, x) group, the probe record's ranges (5th-95th pct) over version 1's added-cut pixels.
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
sys.argv += []
exec(open(os.path.join(here, 'places16.py')).read())
F = sys.argv[1].split(',') if len(sys.argv) > 1 else ['kP-key', 'kX-kP', 'eX', 'eK', 'dOx-dOp', 'dEx', 'e', 'best']
def val(f, g, n):
    if n == 'kP-key': return g['kP'] - f['key']
    if n == 'kX-kP': return g['kX'] - g['kP']
    if n == 'dOx-dOp': return g['dOx'] - g['dOp']
    if n in g: return g[n]
    return f[n]
print('%-6s %-8s %-15s %4s | ' % ('cls', 'place', 'group', 'n') + ' | '.join('%-15s' % n for n in F))
for cls, nm, m, x, y in P:
    D = json.load(open(os.path.join(O, 'dg16_%s.json' % nm)))
    G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f or not f.get('g16'): continue
            mc = f['cut0'] if f['e'] > 0 else 0.0; ad = f['cut'] - mc
            if ad <= 0.03: continue
            G.setdefault((r['lab'], f['o'], f['x']), []).append([val(f, f['g16'], n) for n in F])
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        if len(v) < 3: continue
        A = np.array(v, dtype=float)
        print('%-6s %-8s E%-3d O%-3d x%-4d %4d | ' % (cls, nm, k[0], k[1], k[2], len(v)) + ' | '.join('%6.3f..%6.3f' % (np.nanpercentile(A[:, i], 5), np.nanpercentile(A[:, i], 95)) for i in range(len(F))))

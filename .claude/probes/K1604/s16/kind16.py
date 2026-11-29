# K1604 s16 step 2: the arm fields of each place's version-1-added (E, O, x) groups (the bake's kind features), by class.
import json, os
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
exec(open(os.path.join(here, 'places16.py')).read())
B = {m: json.load(open(os.path.join(O, 'bake16_%s.json' % m))) for m in ['A_3', 'A_4', 'A_6']}
K = ['side', 'mc', 'mcBest', 'sinX', 'sinE', 'dJ', 'cJ', 'aJ', 'parallel', 'tE0', 'endS', 'endDir', 'ds', 'tLast', 'tEnd', 'jn', 'U']
for cls, nm, m, x, y in P:
    if cls not in ('touch', 'join', 'good'): continue
    D = json.load(open(os.path.join(O, 'dg16_%s.json' % nm))); G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f: continue
            ad = f['cut'] - (f['cut0'] if f['e'] > 0 else 0.0)
            if ad > 0.03: G[(r['lab'], f['o'], f['x'])] = G.get((r['lab'], f['o'], f['x']), 0) + 1
    for (E, o, xi), n in sorted(G.items(), key=lambda kv: -kv[1]):
        if n < 3: continue
        for q in [q for q in B[m]['items'] if q['E'] == E and q['O'] == o and q['x'] == xi]:
            print('%-5s %-8s E%d O%d x%d n%-4d %s' % (cls, nm, E, o, xi, n, ' '.join('%s=%s' % (k, q.get(k)) for k in K)))

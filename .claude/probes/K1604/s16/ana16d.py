# K1604 s16: the "master cut past the rise" probe: q = p moved along O to (rise + dl); master would cut q if its depth gate
# passes there with q's own key (eq > 0) and q is on E's ink (dq < H). Guard candidates: gv = max over dl of
# clamp(eq / EW, 0, 1) * (1 - ss(H - aa, H + aa, dq)), for dl sets. Table: % of version 1's added cut kept per group.
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
exec(open(os.path.join(here, 'places16.py')).read())
ss = lambda lo, hi, x: np.clip((x - lo) / (hi - lo), 0, 1) ** 2 * (3 - 2 * np.clip((x - lo) / (hi - lo), 0, 1))
EW = float(sys.argv[1]) if len(sys.argv) > 1 else 0.02; MI = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0; DLS = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
SETS = [(0.05,), (0.1,), (0.2,), (0.05, 0.1), (0.05, 0.1, 0.2), (0.05, 0.1, 0.2, 0.3)] if DLS is None else [tuple(DLS)]
print('EW', EW, 'MI', MI, 'sets', SETS)
for cls, nm, m, x, y in P:
    D = json.load(open(os.path.join(O, 'dg16_%s.json' % nm))); H, AA = D['uH'], D['uAA']
    G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f or not f.get('g16'): continue
            mc = f['cut0'] if f['e'] > 0 else 0.0; ad = f['cut'] - mc
            if ad <= 0.01: continue
            pr = {d: (dq, eq) for d, dq, eq in f['g16']['pr']}
            gvs = [max(np.clip(pr[d][1] / EW, 0, 1) * (1 - ss(H + MI - AA, H + MI + AA, pr[d][0])) for d in S) for S in SETS]
            G.setdefault((r['lab'], f['o'], f['x']), []).append([ad] + gvs)
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        A = np.array(v)
        if (A[:, 0] > 0.03).sum() < 3: continue
        cells = ['%3.0f%%/%-3d' % (100 * (A[:, 0] * A[:, i]).sum() / A[:, 0].sum(), (A[:, 0] * A[:, i] > 0.03).sum()) for i in range(1, A.shape[1])]
        print('%-6s %-8s E%-3d O%-3d x%-4d %4d | %s' % (cls, nm, k[0], k[1], k[2], (A[:, 0] > 0.03).sum(), ' '.join(cells)))

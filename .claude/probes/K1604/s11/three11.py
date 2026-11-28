# K1604 s11: the inherited vertices with more than two distinct over threads (three-over points), per end chain, with
# where they sit on the capture.   python three11.py <S> <maze> [--out out]
import json, sys, collections
S, M = sys.argv[1], sys.argv[2]; OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else 'out'
d = json.load(open('%s/out/dump_%s.json' % (S, M))); A = d['toDevA']
g = collections.defaultdict(list)
for E, k, o, r, wm, nk, scan, sx in d['ent']: g[(E, k)].append((o, r, wm))
multi = [(key, v) for key, v in g.items() if len(set(o for o, _, _ in v)) > 2]
print(M, 'vertices with >2 distinct overs:', len(multi))
side = collections.Counter()
for key, v in multi:
    for rr in (0, 1): side[len([1 for o, r, _ in v if r == rr])] += 1
print('entries per border at those vertices (count of vertices by entries):', dict(side))
def dev(E, k):
    for (e, k0), pl in zip(d['arcE'], d['arcs']):
        if e == E and k0 <= k < k0 + len(pl): x, y = pl[k - k0]; return (round(x * A[0] + A[4], 1), round(y * A[3] + A[5], 1))
by = collections.defaultdict(list)
for (E, k), v in multi: by[E].append((k, sorted(set((o, r) for o, r, _ in v))))
for E, L in by.items():
    ks = sorted(k for k, _ in L); km = ks[len(ks) // 2]
    print('E', E, 'k', ks[0], '..', ks[-1], '(%d)' % len(ks), 'overs (o, right)', dict(L)[km], 'at', dev(E, km))
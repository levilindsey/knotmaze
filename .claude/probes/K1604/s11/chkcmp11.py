# K1604 s11: per-crossing checker deltas, port against the mirror's inh and master. python chkcmp11.py <S>
import json, sys, os
O = os.path.join(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'out'); F = ('r2', 'r2f', 'r3', 'r4l', 'r4s')
ld = lambda t: {(q['m'], q['x']): q for q in json.load(open(os.path.join(O, 'chk_%s.json' % t)))}
M, I, P = ld('master'), ld('mir_inh'), ld('port')
fail = lambda q: q.get('fail', bool(q['r2'] or q['r3'] or q['r4l'] or q['r4s']))
for f in ('r4s', 'r4l', 'r2'):
    d = sorted(((P[k][f] - I[k][f], k) for k in P if P[k][f] != I[k][f]), reverse=True)
    print(f, 'port-mirror: +%d over %d crossings, -%d over %d' % (sum(x for x, _ in d if x > 0), sum(1 for x, _ in d if x > 0), -sum(x for x, _ in d if x < 0), sum(1 for x, _ in d if x < 0)), [(k[0], k[1], x, M[k][f], I[k][f], P[k][f]) for x, k in d[:6]])
nf = [k for k in P if fail(P[k]) and not fail(M[k])]; ni = [k for k in I if fail(I[k]) and not fail(M[k])]
print('new fails vs master: port', len(nf), 'mirror', len(ni))
for k in sorted(set(nf) | set(ni)): print('  ', k, 'master', [M[k][f] for f in F], 'mirror', [I[k][f] for f in F], 'port', [P[k][f] for f in F], 'cx,cy', round(P[k]['cx']), round(P[k]['cy']))
print('fail keys sample', list(P[next(iter(P))].keys())[:20])
# K1626 s6: what lets each crowded place (s6_census.ts) rest under one width.
#   python .claude/probes/K1626/s6_places.py <A_3.json> [m0|m1] [list N]
# Classes, in the order the step applies them: 'steep' (sin > 0.8: the 2D floor's angle ramp gives
# nothing), 'pcov' (pass cover >= jcov and > 0: one crossing's two passes, incl. through a joint),
# 'jcov' (junction cover), 'partial' (a floor applies but under one width), 'floor' (the full floor
# applies and still loses). Each with dz (the depth the capsule lets them overlap by).
import json, sys
from collections import Counter

D = json.load(open(sys.argv[1]))
key = sys.argv[2] if len(sys.argv) > 2 else 'm0'
N = int(sys.argv[3]) if len(sys.argv) > 3 else 0
pl = D[key]['places']
def cls(p):
    if p['par'] <= 0: return 'steep'
    cov = max(p['pcov'], p['jcov'])
    if cov >= 0.999: return 'pcov' if p['pcov'] >= p['jcov'] else 'jcov'
    if p['floor2dW'] < 1.0: return 'partial-' + ('pcov' if p['pcov'] >= p['jcov'] and p['pcov'] > 0 else ('jcov' if p['jcov'] > 0 else 'angle'))
    return 'floor'
c = Counter(cls(p) for p in pl)
print(f"{D['name']} {key} places {len(pl)} (<0.75w {sum(1 for p in pl if p['dW'] < 0.75)}): " + ' '.join(f'{k}:{v}' for k, v in c.most_common()))
big = [p for p in pl if abs(p['dzW']) >= 0.5]
print(f"  |dz| >= 0.5w: {len(big)}; same-chain places: {sum(1 for p in pl if p['ci'] == p['cj'])}")
# Joint corners: both segments on arms of the place's own junction, each within CORNER widths of arc of
# a member slot (two arms of one joint meeting at it, which the joinery draws), against the rest.
import math
CORNER = 2.0
tw = D['tw']; P = D['positions']; chains = D['chains']
JJ = {j['id']: j for j in D['juncs']}
def _pt(c, f):
    ch = chains[c]; n = len(ch); i = math.floor(f) % n; t = f - math.floor(f)
    a = ch[i]; b = ch[(i + 1) % n]
    return (P[a*2]*(1-t) + P[b*2]*t, P[a*2+1]*(1-t) + P[b*2+1]*t)
def _arc(c, f0, f1):
    n = len(chains[c]); lo, hi = min(f0, f1), max(f0, f1)
    if hi - lo > n / 2: lo, hi = hi, lo + n
    tot = 0; prev = _pt(c, lo); k = lo
    while k < hi - 1e-9:
        k = min(hi, k + 0.25); q = _pt(c, k % n); tot += math.hypot(q[0]-prev[0], q[1]-prev[1]); prev = q
    return tot / tw
def _ja(p, c, s):
    best = None
    for (mc, ms) in JJ[p['j']]['members']:
        if mc == c:
            for f in s:
                v = _arc(c, ms, f); best = v if best is None else min(best, v)
    return best
def corner(p):
    a = _ja(p, p['ci'], p['si']); b = _ja(p, p['cj'], p['sj'])
    return a is not None and b is not None and max(a, b) < CORNER
nc = [p for p in pl if not corner(p)]
print(f"  joint corners (both on its arms within {CORNER}w): {len(pl) - len(nc)}; other places {len(nc)} (<0.75w {sum(1 for p in nc if p['dW'] < 0.75)}, min {min((p['dW'] for p in nc), default=None)}): " + ' '.join(f'{k}:{v}' for k, v in Counter(cls(p) for p in nc).most_common()))
for p in pl[:N]:
    print(f"  J{p['j']} c{p['ci']}{p['si']} c{p['cj']}{p['sj']} d {p['dW']}w dz {p['dzW']}w sin {p['sin']} pcov {p['pcov']} jcov {p['jcov']} floor {p['floor2dW']}w -> {cls(p)}")

# K1626 s6: classify the short junction arms of an s6_census.ts JSON (m0 or m1).
#   python .claude/probes/K1626/s6_arms.py <A_3.json> [m0|m1] [clearW=1.5]
# For each arm whose first crossing pass lies under clearW widths of arc from the joint, say what
# lies beyond the pass on that chain: another joint (a J-X-J corridor: span in ctrl and world arc,
# and the midpoint's arc in widths, the best the corridor can give both ends), another pass (J-X-X:
# the pass gap in ctrl), or nothing near. Prints counts per class and the room-limited share.
import json, math, sys
from collections import Counter

path = sys.argv[1]
key = sys.argv[2] if len(sys.argv) > 2 else 'm0'
clear = float(sys.argv[3]) if len(sys.argv) > 3 else 1.5
D = json.load(open(path))
tw = D['tw']; P = D['positions']; chains = D['chains']; brk = D['brk']
M = D[key]
xs = D['xs']
passes = {}
for x in xs:
    for side in ('over', 'under'):
        p = x[side]; passes.setdefault(p['chain'], []).append((p['ctrl'], x['id'], side))
joints = {}
for J in D['juncs']:
    for c, s in J['members']:
        joints.setdefault(c, []).append((s, J['id']))

def pt(c, f):
    ch = chains[c]; n = len(ch); i = math.floor(f); t = f - i
    a = ch[i % n]; b = ch[(i + 1) % n]
    return (P[a*2]*(1-t) + P[b*2]*t, P[a*2+1]*(1-t) + P[b*2+1]*t)

def arc(c, f0, f1, d):
    # world arc along chain c from ctrl f0 to f1 going direction d (f1 reached by stepping d)
    n = len(chains[c]); tot = 0.0; f = f0; steps = 0
    dist = ((f1 - f0) * d) % n
    k = 0.0
    prev = pt(c, f0)
    while k < dist - 1e-9:
        stepk = min(0.25, dist - k); k += stepk
        q = pt(c, (f0 + d * k) % n)
        tot += math.hypot(q[0]-prev[0], q[1]-prev[1]); prev = q
    return tot

rows = []
for a in M['arms']:
    if a.get('x') is None or a['arcW'] >= clear: continue
    c, s, d = a['chain'], a['slot'], a['dir']; n = len(chains[c]); b = brk[c]
    f0 = s + d * a['ctrlDist']
    # beyond the pass: nearest pass or joint further along d
    best = None
    for (f, xid, side) in passes.get(c, []):
        dd = ((f - f0) * d) % n
        if 0.01 < dd < 12: best = min(best or (99, ''), (dd, f'X{xid}'))
    bj = None
    for (sj, jid) in joints.get(c, []):
        dd = ((sj - f0) * d) % n
        if 0.01 < dd < 12 and jid != a['j']: bj = min(bj or (99, 0), (dd, jid))
    # seam
    if b >= 0:
        dd = ((b + 0.5 - f0) * d) % n
        if best and dd < best[0]: best = None
        if bj and dd < bj[0]: bj = None
    kind = 'J-X-free'
    span = None; mid = None
    if bj and (not best or bj[0] < best[0]):
        kind = 'J-X-J'
        f1 = s + d * (a['ctrlDist'] + bj[0])
        span = a['ctrlDist'] + bj[0]
        A = arc(c, s, f1 % n, d)
        mid = A / 2 / tw
    elif best:
        kind = 'J-X-X'
        span = best[0]
    selfx = a['otherChain'] == c
    rows.append((a['arcW'], kind, span, mid, a, selfx))

cnt = Counter(r[1] for r in rows)
print(f"{D['name']} {key} arms<{clear}w: {len(rows)}  " + ' '.join(f'{k}:{v}' for k, v in sorted(cnt.items())))
jxj = [r for r in rows if r[1] == 'J-X-J']
if jxj:
    nr = sum(1 for r in jxj if r[3] < clear)
    print(f"  J-X-J: midpoint arc < {clear}w (no room for both ends): {nr}/{len(jxj)}; spans ctrl {Counter(round(r[2],1) for r in jxj).most_common(6)}")
jxx = [r for r in rows if r[1] == 'J-X-X']
if jxx:
    print(f"  J-X-X: pass gap ctrl {Counter(round(r[2],1) for r in jxx).most_common(8)}; ctrlDist {Counter(round(r[4]['ctrlDist'],1) for r in jxx).most_common(8)}")
free = [r for r in rows if r[1] == 'J-X-free']
if free:
    print(f"  J-X-free: ctrlDist {Counter(round(r[4]['ctrlDist'],1) for r in free).most_common(8)}")
print(f"  self-crossings: {sum(1 for r in rows if r[5])}")
if len(sys.argv) > 4:
    for r in sorted(rows, key=lambda r: r[0])[:int(sys.argv[4])]:
        a = r[4]
        print(f"  J{a['j']} c{a['chain']}@{a['slot']} d{a['dir']:+d} X{a['x']} {a['side']} ctrl {a['ctrlDist']} arc {a['arcW']}w {r[1]} span {r[2]} mid {r[3] and round(r[3],2)}")

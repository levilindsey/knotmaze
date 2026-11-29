"""K1626 s5: one joint eye's geometry from a census.ts state.

  python s5_eye.py <state.json> J28 X64 [extra slots beyond the arm, default 3]

Prints, per arm (the joint's member on the crossing pass's chain), every slot from the joint to
the pass and a few beyond: position (widths, relative to the joint), turn (deg), and the nearest
distance (widths) to the other arm's polyline. Then the paper width inside the eye at small
distances from each end. Uses s4_meas.py's eye law (MAXC 8).
"""
import json, math, sys

S = json.load(open(sys.argv[1]))
jid = int(sys.argv[2].lstrip('J')); xid = int(sys.argv[3].lstrip('X'))
EXTRA = int(sys.argv[4]) if len(sys.argv) > 4 else 3
pos = S['positions']; chains = S['chains']; tw = S['tw']
J = [j for j in S['juncs'] if j['id'] == jid][0]
X = [x for x in S['xs'] if x['id'] == xid][0]
P = lambda i: (pos[2*i], pos[2*i+1])


def at(c, f):
    ch = chains[c]; n = len(ch); i0 = math.floor(f); t = f - i0
    a = ch[i0 % n]; b = ch[(i0 + 1) % n]
    return (pos[2*a]*(1-t) + pos[2*b]*t, pos[2*a+1]*(1-t) + pos[2*b+1]*t)


arms = []
for side in ('over', 'under'):
    Pp = X[side]; best = None
    for c, s in J['members']:
        if c == Pp['chain'] and abs(Pp['ctrl'] - s) <= 8 and (best is None or abs(Pp['ctrl'] - s) < abs(Pp['ctrl'] - best)):
            best = s
    arms.append((Pp['chain'], best, Pp['ctrl']))
print('joint', J['id'], (round(J['x'], 3), round(J['y'], 3)), 'members', J['members'])
print('crossing', X['id'], 'over', X['over'], 'under', X['under'])
jx, jy = J['x'], J['y']


def poly(c, s, f):
    return [at(c, s + (f - s) * k / 48) for k in range(49)]


def dist_to(p, Q):
    m = 1e18
    for i in range(len(Q) - 1):
        ux, uy = Q[i]; dx = Q[i+1][0] - ux; dy = Q[i+1][1] - uy; L = dx*dx + dy*dy
        t = 0 if L == 0 else max(0, min(1, ((p[0]-ux)*dx + (p[1]-uy)*dy) / L))
        m = min(m, math.hypot(p[0] - ux - t*dx, p[1] - uy - t*dy))
    return m


polys = [poly(*a) for a in arms]
for k, (c, s, f) in enumerate(arms):
    d = 1 if f > s else -1
    n = len(chains[c])
    print(f'arm {"AB"[k]}: chain {c} joint slot {s} pass {f:.3f} (dir {d})')
    other = polys[1 - k]
    kk = s
    while (kk - f) * d <= EXTRA:
        p = P(chains[c][kk % n])
        p0 = P(chains[c][(kk - 1) % n]); p2 = P(chains[c][(kk + 1) % n])
        v1 = (p[0]-p0[0], p[1]-p0[1]); v2 = (p2[0]-p[0], p2[1]-p[1])
        n1, n2 = math.hypot(*v1), math.hypot(*v2)
        cr = v1[0]*v2[1] - v1[1]*v2[0]
        ang = math.degrees(math.atan2(cr, v1[0]*v2[0] + v1[1]*v2[1]))
        rest = S['rests'][c][kk % n] if 'rests' in S and isinstance(S['rests'], list) and len(S['rests']) > c else None
        print(f'  slot {kk % n:4d} p=({(p[0]-jx)/tw:6.2f},{(p[1]-jy)/tw:6.2f})w turn {ang:7.1f} leg {n2/tw:5.2f}w '
              f'dOther {dist_to(p, other)/tw:5.2f}w {"" if rest is None else rest}')
        kk += d

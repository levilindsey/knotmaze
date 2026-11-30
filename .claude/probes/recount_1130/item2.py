# recount 1130 item 2 (K1587): junction arms with a crossing within 1.5 thread widths (arc from the arm's root, along the arm),
# and the border ink that lies between the junction and the crossing.
#   python item2.py <root> <tag> <mazes comma> [--reach 1.5] [--json out.json]
# Arm = one (chain, s, dir) of a junction. Crossing = any crossing whose pass on that chain lies at 0 < (s_x - s_arm)*dir <= reach*w.
# Border ink: centreline samples every 0.25 px between the root and the crossing, both sides at +-h; per sample the darkest gray over
# normal offsets h*S-3 .. h*S+3 px, ink if < 128. ink_px = ink samples * 0.25 px (summed over both sides), cov = ink / total samples.
import sys, json, os, math
import numpy as np
from lib import Cap
a = sys.argv[1:]
opt = lambda n, d: a[a.index(n) + 1] if n in a else d
root, tag, mazes = a[0], a[1], a[2].split(',')
REACH = float(opt('--reach', 1.5))
res = []
for m in mazes:
    C = Cap(os.path.join(root, tag, m)); G = C.gray
    n_arms = 0
    for J in C.sc['junctions']:
        for ai, A in enumerate(J['arms']):
            n_arms += 1
            cid, s0, dr = A['chain'], A['s'], A.get('dir', 1)
            best = None
            for k, X in enumerate(C.sc['crossings']):
                for me, other in (('a', 'b'), ('b', 'a')):
                    if X[me]['chain'] != cid: continue
                    ds = (X[me]['s'] - s0) * dr
                    if 0 < ds <= REACH * C.w and (best is None or ds < best[1]): best = (k, ds, X[other]['chain'], X['over'] == me)
            if best is None: continue
            k, ds, oc, isover = best
            ss = s0 + dr * np.arange(0, ds, 0.0125)
            if len(ss) < 4: continue
            poly = np.array([C.at(cid, v) for v in ss])
            tg = np.gradient(poly, axis=0); tg /= np.maximum(np.hypot(tg[:, 0], tg[:, 1]), 1e-12)[:, None]; nm = np.stack([-tg[:, 1], tg[:, 0]], 1)
            stride = max(int(0.25 / (C.S * 0.0125)), 1); ink = 0; tot = 0
            for side in (1, -1):
                for i in range(0, len(ss), stride):
                    bp = poly[i] + side * nm[i] * C.h; dx, dy = C.dev(bp); dmin = 255.0
                    for off in np.arange(-3, 3.01, 1.0):
                        xi = int(round(dx + side * nm[i][0] * off - 0.5)); yi = int(round(dy + side * nm[i][1] * off - 0.5))
                        if 0 <= yi < G.shape[0] and 0 <= xi < G.shape[1]: dmin = min(dmin, G[yi, xi])
                    tot += 1; ink += dmin < 128
            mid = poly[len(poly) // 2]; mx, my = C.dev(mid); cx, cy = C.dev(C.at(cid, C.sc['crossings'][k]['a' if C.sc['crossings'][k]['a']['chain'] == cid else 'b']['s']))
            res.append(dict(m=m, j=J['id'], arm=ai, x=k, over_this=bool(isover), other=oc, ds_w=round(ds / C.w, 2), ink_px=round(ink * 0.25, 1), cov=round(ink / max(tot, 1), 2),
                            px=[round(mx), round(my)], xpx=[round(cx), round(cy)]))
    print(m, 'arms', n_arms)
res.sort(key=lambda r: (r['ink_px'], r['cov']))
print('arms with a crossing within %.1f w: %d' % (REACH, len(res)))
for m in mazes:
    r = [q for q in res if q['m'] == m]; print(m, 'n', len(r), 'ink_px < 8:', sum(q['ink_px'] < 8 for q in r), 'cov < 0.5:', sum(q['cov'] < 0.5 for q in r))
for q in res[:20]: print(q)
if '--json' in a: json.dump(res, open(opt('--json', ''), 'w'))

# recount 1130 item 1 (K1586): small eye loops (a chain crossing itself) and the longest stretch of missing border
# around each that is not a crossing gap.
#   python item1.py <root> <tag> <mazes comma> [--maxd 2.0] [--json out.json]
# Eye = crossing with both passes on one chain, loop = the arc between the two passes (the shorter way on a closed chain).
# Size d = diameter of the circle with the loop polygon's area, in thread widths w (2h). Ball ~ 1.2 w, so eyes up to d 2.4 w (default --maxd 2.4); loop arc <= 16 world.
# Border test: for each centreline sample (every 0.25 px of arc) and each side, the darkest gray over normal offsets
# h*S-3 .. h*S+3 px; ink when < 128. A sample is EXCLUDED (crossing gap or hidden) when its border point lies within
# h+margin+fade+0.05 (= 0.66 world) of any strand piece other than this chain's own arc within 2.0 world of it.
# Missing stretch = longest run of non-excluded, ink-less samples on one side (px, and in w); the run is cut by excluded samples.
import sys, json, os, math
import numpy as np
from lib import Cap, near_strand, OUT
a = sys.argv[1:]
opt = lambda n, d: a[a.index(n) + 1] if n in a else d
root, tag, mazes = a[0], a[1], a[2].split(',')
MAXD = float(opt('--maxd', 2.4)); EX = 0.66
res = []
for m in mazes:
    C = Cap(os.path.join(root, tag, m)); St = C.strands(); G = C.gray
    for k, x in enumerate(C.sc['crossings']):
        if x['a']['chain'] != x['b']['chain']: continue
        cid = x['a']['chain']; s1, s2 = sorted((x['a']['s'], x['b']['s'])); L = C.arc[cid][-1]
        closed = bool(C.chains[cid].get('closed'))
        if closed and (s2 - s1) > L / 2: s1, s2 = s2, s1 + L
        if closed and s2 > L:  # wrap: sample modulo L
            ss = np.arange(s1, s2, 0.0125); ptsw = np.array([C.at(cid, v % L) for v in ss])
        else:
            ss = np.arange(s1, s2, 0.0125); ptsw = np.array([C.at(cid, v) for v in ss])
        if len(ss) < 8: continue
        poly = ptsw; xs, ys = poly[:, 0], poly[:, 1]
        area = abs(0.5 * np.sum(xs * np.roll(ys, -1) - np.roll(xs, -1) * ys)); deq = 2 * math.sqrt(area / math.pi) / C.w
        if deq > MAXD or (s2 - s1) > 16: continue
        # normals
        tg = np.gradient(poly, axis=0); tg /= np.maximum(np.hypot(tg[:, 0], tg[:, 1]), 1e-12)[:, None]; nm = np.stack([-tg[:, 1], tg[:, 0]], 1)
        stride = max(int(0.25 / (C.S * 0.0125)), 1)
        best = (0.0, None, 0); tot_ex = 0; nsamp = 0; nink = 0
        for side in (1, -1):
            run = 0.0; run_start = None; prev = None; run_pts = []
            for i in range(0, len(ss), stride):
                bp = poly[i] + side * nm[i] * C.h  # border point, world
                nsamp += 1
                if near_strand(St, bp, EX, own=cid, own_s=ss[i] % L, own_gap=2.0) < EX:
                    tot_ex += 1; run = 0.0; run_pts = []; continue
                dx, dy = C.dev(bp)
                dmin = 255.0
                for off in np.arange(-3, 3.01, 1.0):
                    px = dx + side * nm[i][0] * off; py = dy + side * nm[i][1] * off
                    xi, yi = int(round(px - 0.5)), int(round(py - 0.5))
                    if 0 <= yi < G.shape[0] and 0 <= xi < G.shape[1]: dmin = min(dmin, G[yi, xi])
                if dmin < 128: nink += 1; run = 0.0; run_pts = []
                else:
                    run += stride * 0.0125 * C.S; run_pts.append((dx, dy))
                    if run > best[0]: best = (run, run_pts[len(run_pts) // 2], side)
        cx, cy = C.dev(poly.mean(0))
        res.append(dict(m=m, x=k, chain=cid, d=round(deq, 2), loop=round(float(s2 - s1), 2), miss=round(best[0], 1), missw=round(best[0] / (C.S * C.w), 2),
                        px=[round(best[1][0]), round(best[1][1])] if best[1] else [round(cx), round(cy)], cx=round(cx), cy=round(cy), excl=tot_ex, n=nsamp, ink=nink))
res.sort(key=lambda r: -r['miss'])
print('eyes up to %.1f w: %d' % (MAXD, len(res)))
for m in mazes:
    r = [q for q in res if q['m'] == m]; print(m, 'eyes', len(r), 'with a gap > 0.25 w', sum(q['missw'] > 0.25 for q in r), 'longest', max([q['missw'] for q in r], default=0))
for q in res[:30]: print(q)
if '--json' in a: json.dump(res, open(opt('--json', ''), 'w'))


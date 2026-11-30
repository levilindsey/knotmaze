# recount 1130 item 4 (K1641): places like K1604 s7's rows 12 and 17: a crossing within 2.5 world of a junction whose UNDER pass is
# an arm of that junction (K1604's omem/umem 'under is an arm'), where the under thread's border runs beside another border into the junction.
#   python item4.py <root> <tag> <mazes comma> [--json out.json] [--at m:x ...]
# Measure: sliver px = paper px (min channel > 195) with ink (gray < 100) within 2 px on both sides (gap <= 4 px) along one of 4 axes, counted in a disc of
# 1.0 world around the midpoint of crossing and junction centre. Alike places = the highest sliver px (a pale thread of paper squeezed
# between two borders), listed with the under arm's gap to the junction.
import sys, json, os, math
import numpy as np
from lib import Cap
a = sys.argv[1:]
opt = lambda n, d: a[a.index(n) + 1] if n in a else d
root, tag, mazes = a[0], a[1], a[2].split(',')
res = []
for m in mazes:
    C = Cap(os.path.join(root, tag, m)); g = C.gray; H, W = g.shape
    ink = g < 100; paper = g > 195
    def sh(M, dy, dx):
        o = np.zeros_like(M)
        ys = slice(max(dy, 0), H + min(dy, 0)); yd = slice(max(-dy, 0), H + min(-dy, 0))
        xs = slice(max(dx, 0), W + min(dx, 0)); xd = slice(max(-dx, 0), W + min(-dx, 0))
        o[ys, xs] = M[yd, xd]; return o
    sl = np.zeros_like(paper)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        l = np.zeros_like(paper); r = np.zeros_like(paper)
        for k in (1, 2):
            l |= sh(ink, k * dy, k * dx); r |= sh(ink, -k * dy, -k * dx)
        sl |= paper & l & r
    junc = {j['id']: j for j in C.sc['junctions']}
    for k, X in enumerate(C.sc['crossings']):
        under = X['b'] if X['over'] == 'a' else X['a']; over = X['a'] if X['over'] == 'a' else X['b']
        w0 = C.at(under['chain'], under['s'])
        for j in C.sc['junctions']:
            dj = math.hypot(w0[0] - j['c'][0], w0[1] - j['c'][1])
            if dj > 2.5: continue
            if not any(A['chain'] == under['chain'] and abs(A['s'] - under['s']) < 2.5 for A in j['arms']): continue
            cx, cy = C.dev(w0); jx, jy = C.dev(j['c']); mx, my = (cx + jx) / 2, (cy + jy) / 2
            R = 1.0 * C.S; y0, y1, x0, x1 = int(my - R), int(my + R) + 1, int(mx - R), int(mx + R) + 1
            yy, xx = np.mgrid[y0:y1, x0:x1]; disc = (yy - my) ** 2 + (xx - mx) ** 2 <= R * R
            n = int((sl[y0:y1, x0:x1] & disc).sum())
            res.append(dict(m=m, x=k, j=j['id'], dj=round(dj, 2), sliver=n, px=[round(mx), round(my)], xpx=[round(cx), round(cy)]))
res.sort(key=lambda r: -r['sliver'])
print('places (crossing <= 2.5 world from a junction, under pass an arm):', len(res))
for r in res[:16]: print(r)
if '--at' in a:
    for t in a[a.index('--at') + 1:]:
        mm, xx = t.split(':'); print('AT', [r for r in res if r['m'] == mm and r['x'] == int(xx)])
if '--json' in a: json.dump(res, open(opt('--json', ''), 'w'))

# K1604 s17: before (out/<b>) against after (out/<a>) per maze: same hash and view, changed px (> 0 and > 8 levels,
# max channel), the > 8 px clustered (40 px) into places, each place attributed to the nearest arm inh17.mts says the
# rule changed (out/inh17_<b>.json: xi, O, U, self, E, dropped px). A place no SELF arm explains is a MISS. Also the
# same-build repeat (out/<r>, after build again) against out/<a>. Writes out/diff17.json and out/places17.json (the
# sheet's rows: A_3 (1042,1527) first).
#   python diff17.py [--b b17] [--a a17] [--r a17r]
import json, os, re, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
av = sys.argv[1:]; opt = lambda n, d: av[av.index(n) + 1] if n in av else d
TB, TA, TR = opt('--b', 'b17'), opt('--a', 'a17'), opt('--r', 'a17r')
LEAVE = [('A_3', 870, 704), ('A_4', 1950, 1287)]  # Levi: "leave them"
HOOK = ('A_3', 1042, 1527)
def rd(t, m, f):
    p = os.path.join(O, t, m, f)
    return open(p, encoding='utf-8', errors='replace').read() if os.path.exists(p) else ''
def hsh(t, m):
    r = re.findall(r'done ([0-9a-f]{8})', rd(t, m, 'cap.log')); return r[-1] if r else None
def img(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(np.int16)
inh = json.load(open(os.path.join(O, 'inh17_%s.json' % TB))) if os.path.exists(os.path.join(O, 'inh17_%s.json' % TB)) else []
def arms(m): return [a for a in inh if a['cap'].replace('\\', '/').rstrip('/').split('/')[-1] == m]
res = {'mazes': {}, 'repeat': {}}; places = []
mz = sorted(d for d in os.listdir(os.path.join(O, TB)) if os.path.exists(os.path.join(O, TB, d, 'gf_b2.png')))
for m in mz:
    if not os.path.exists(os.path.join(O, TA, m, 'gf_b2.png')): res['mazes'][m] = {'missing': TA}; continue
    hb, ha = hsh(TB, m), hsh(TA, m); vb, va = rd(TB, m, 'gf_b2view.txt').split('\n')[0], rd(TA, m, 'gf_b2view.txt').split('\n')[0]
    B, A = img(TB, m), img(TA, m); d = np.abs(A - B).max(2)
    lum = lambda X: X.astype(float) @ np.array([0.299, 0.587, 0.114])
    dl = lum(A) - lum(B)
    ys, xs = np.nonzero(d > 8); cl = []
    for x, y in zip(xs, ys):
        for c in cl:
            if abs(c['cx'] - x) < 40 and abs(c['cy'] - y) < 40: c['p'].append((x, y)); break
        else: cl.append({'cx': x, 'cy': y, 'p': [(x, y)]})
    # merge clusters whose boxes come within 40 px (the seed-pixel clustering splits one place in two)
    mg = True
    while mg:
        mg = False
        for i in range(len(cl)):
            for j in range(i + 1, len(cl)):
                P, Qq = np.array(cl[i]['p']), np.array(cl[j]['p'])
                gx = max(0, max(P[:, 0].min(), Qq[:, 0].min()) - min(P[:, 0].max(), Qq[:, 0].max()))
                gy = max(0, max(P[:, 1].min(), Qq[:, 1].min()) - min(P[:, 1].max(), Qq[:, 1].max()))
                if gx < 40 and gy < 40: cl[i]['p'] += cl[j]['p']; del cl[j]; mg = True; break
            if mg: break
    AR = arms(m); used = set(); out = []
    for c in cl:
        Q = np.array(c['p']); cx, cy = int(Q[:, 0].mean()), int(Q[:, 1].mean())
        best = None
        for i, a in enumerate(AR):
            if not a['px'] or a['px'][0] is None: continue
            dd = ((a['px'][0] - cx) ** 2 + (a['px'][1] - cy) ** 2) ** 0.5
            if best is None or dd < best[0]: best = (dd, i)
        e = {'m': m, 'x': cx, 'y': cy, 'n': int(len(Q)), 'n0': int((d[max(0, cy - 40):cy + 41, max(0, cx - 40):cx + 41] > 0).sum()),
             'max': int(d[Q[:, 1], Q[:, 0]].max()), 'lighter': int((dl[Q[:, 1], Q[:, 0]] > 2).sum()), 'darker': int((dl[Q[:, 1], Q[:, 0]] < -2).sum()),
             'bbox': [int(Q[:, 0].min()), int(Q[:, 1].min()), int(Q[:, 0].max()), int(Q[:, 1].max())]}
        if best and best[0] < 60:
            a = AR[best[1]]; used.add(best[1])
            e['arm'] = 'x%d c%d%s over c%d, E c%d %s, rows %d -> %d, mc %s -> %s (dropped rows at %s, %d px away)' % (a['xi'], a['O'], ' SELF' if a['self'] else '', a['U'], a['E'], 'R' if a['right'] else 'L', a['nA'], a['nB'], a['mcA'], a['mcB'], tuple(a['px']), best[0])
            e['self'] = bool(a['self'])
        else: e['arm'] = 'MISS: no changed arm within 60 px'; e['self'] = False
        e['leave'] = any(m == lm and abs(cx - lx) < 60 and abs(cy - ly) < 60 for lm, lx, ly in LEAVE)
        e['hook'] = m == HOOK[0] and abs(cx - HOOK[1]) < 60 and abs(cy - HOOK[2]) < 60
        out.append(e)
    quiet = ['x%d c%d E c%d at %s (rows %d -> %d, mc %s)' % (a['xi'], a['O'], a['E'], tuple(a['px']), a['nA'], a['nB'], a['mcA']) for i, a in enumerate(AR) if i not in used]
    res['mazes'][m] = {'hash': [hb, ha], 'view_same': vb == va and vb != '', 'px>0': int((d > 0).sum()), 'px>8': int((d > 8).sum()), 'places': out, 'arms_changed': len(AR), 'arms_no_px': quiet}
    for e in out:
        head = '%s place (%d, %d): %d px > 8 levels (%d lighter, %d darker), max %d' % (m, e['x'], e['y'], e['n'], e['lighter'], e['darker'], e['max'])
        if e['hook']: head = 'A_3 (1042,1527), Levi\'s hook: ' + head
        if e['leave']: head += '   [Levi: "leave them" place]'
        places.append({'m': m, 'x': HOOK[1] if e['hook'] else e['x'], 'y': HOOK[2] if e['hook'] else e['y'], 'head': head, 'read': e['arm'], 'hook': e['hook']})
for m in mz:
    if os.path.exists(os.path.join(O, TR, m, 'gf_b2.png')):
        d = np.abs(img(TR, m) - img(TA, m)).max(2)
        res['repeat'][m] = {'hash': [hsh(TA, m), hsh(TR, m)], 'view_same': rd(TA, m, 'gf_b2view.txt').split('\n')[0] == rd(TR, m, 'gf_b2view.txt').split('\n')[0], 'px>0': int((d > 0).sum())}
places.sort(key=lambda p: (not p['hook'], p['m'], p['y'], p['x']))
json.dump(res, open(os.path.join(O, 'diff17.json'), 'w'), indent=1)
json.dump(places, open(os.path.join(O, 'places17.json'), 'w'), indent=1)
for m, r in res['mazes'].items():
    if 'missing' in r: print(m, 'MISSING', r['missing']); continue
    print('%s hash %s view %s px>0 %d px>8 %d places %d arms %d' % (m, '='.join(r['hash']) if r['hash'][0] == r['hash'][1] else 'DIFF %s' % r['hash'], 'same' if r['view_same'] else 'DIFF', r['px>0'], r['px>8'], len(r['places']), r['arms_changed']))
    for e in r['places']: print('   (%d,%d) n %d lt %d dk %d max %d%s%s | %s' % (e['x'], e['y'], e['n'], e['lighter'], e['darker'], e['max'], ' HOOK' if e['hook'] else '', ' LEAVE' if e['leave'] else '', e['arm']))
    for q in r['arms_no_px']: print('   no px > 8:', q)
for m, r in res['repeat'].items(): print('repeat', m, r)
print('places', len(places), 'misses', sum(1 for p in places if p['read'].startswith('MISS')))

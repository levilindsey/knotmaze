# K1688 s2: run2's checks, from out/<tag>/<maze>/gf_b2.png + cap.log + gf_b2view.txt. Writes out/chk2.json, prints a summary.
#   bg vs b   this stage with &gsh=background against master: must be 0 px (A_3, A_4, D_1, L, K)
#   cr vs c   the same-build pair: must be 0 px
#   c vs s1c  the fix's footprint: px moved, and how many lie outside a 3 px band along the shadow region's border
#             (G = px where s1c differs from b: the gap's shadow; the band = within 3 px of G's border, which holds the
#             over thread's edges beside every gap); also whether moved px got darker or lighter
#   specks    the dotted line's pattern, scanned on b, s1c and c inside G dilated 2 px: an edge px (4-adjacent to a px master
#             draws as a stroke, gray < 70; itself >= 70) at least 12 levels lighter than the edge px on BOTH sides of it
#             along one of 4 axes (a local maximum along the edge). Saved per tag as specks_<tag>_<maze>.npy.
#   python chk2.py
import json, os, re
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
MZ = ['A_3', 'A_4', 'D_1', 'L', 'K']
def rd(t, m, f):
    p = os.path.join(O, t, m, f)
    return open(p, encoding='utf-8', errors='replace').read() if os.path.exists(p) else ''
def hsh(t, m):
    r = re.findall(r'done ([0-9a-f]{8})', rd(t, m, 'cap.log')); return r[-1] if r else None
def has(t, m): return os.path.exists(os.path.join(O, t, m, 'gf_b2.png'))
def img(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(np.int16)
def view(t, m): return rd(t, m, 'gf_b2view.txt').split('\n')[0]
def gray(A): A = A.astype(np.int32); return ((A[..., 0] * 299 + A[..., 1] * 587 + A[..., 2] * 114) // 1000).astype(np.int16)
def shift(M, dx, dy, fill):
    H, W = M.shape; R = np.full_like(M, fill)
    R[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = M[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
    return R
def dil(M, r):
    R = M.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: R |= shift(M, dx, dy, False)
    return R
def ero(M, r): return ~dil(~M, r)
def cmp(t1, t2, m):
    if not (has(t1, m) and has(t2, m)): return {'missing': [t for t in (t1, t2) if not has(t, m)]}, None
    d = np.abs(img(t1, m) - img(t2, m)).max(2)
    return {'hash': [hsh(t1, m), hsh(t2, m)], 'view_same': view(t1, m) == view(t2, m) and view(t1, m) != '',
            'px>0': int((d > 0).sum()), 'px>8': int((d > 8).sum()), 'max': int(d.max())}, d
def specks(A, zone, gb):
    # the dotted line, as a pattern ALONG the over thread's edge: an edge px (4-adjacent to a px master draws as a stroke,
    # gray < 70, and not one itself) that is 12+ gray levels LIGHTER than the edge px on BOTH sides of it along some line
    # (p+e and p-e, e one of 4 axes). A shadow that fades along the edge (its end) is monotonic there and never trips it;
    # a dotted line is a run of such local maxima. All three px must be non-stroke (>= 70) in the image tested.
    g = gray(A); sb = gb < 70
    E = (shift(sb, 1, 0, False) | shift(sb, -1, 0, False) | shift(sb, 0, 1, False) | shift(sb, 0, -1, False)) & ~sb & (g >= 70)
    S = np.zeros(g.shape, bool)
    for ex, ey in ((1, 0), (0, 1), (1, 1), (1, -1)):
        ga, gc_ = shift(g, -ex, -ey, 32767), shift(g, ex, ey, 32767)  # g[p+e], g[p-e]
        Ea, Ec = shift(E, -ex, -ey, False), shift(E, ex, ey, False)
        S |= E & Ea & Ec & (g >= ga + 12) & (g >= gc_ + 12)
    return S & zone, S & zone
res = {}
for m in MZ:
    r = {}
    r['bg_vs_b'] = cmp('b', 'bg', m)[0]
    r['cr_vs_c'] = cmp('c', 'cr', m)[0] if has('cr', m) else 'not captured'
    r['c_vs_b'] = cmp('b', 'c', m)[0]
    info, d = cmp('s1c', 'c', m)
    if d is not None:
        G = np.abs(img('s1c', m) - img('b', m)).max(2) > 0
        band = dil(G, 3) & ~ero(G, 3)
        mv = d > 0; out_ = mv & ~band
        sbm = gray(img('b', m)) < 70; eb = dil(sbm & ~ero(sbm, 1), 3); oe = mv & ~eb  # band 2: within 3 px of master's stroke edges
        info['moved_outside_edge_band'] = int(oe.sum()); info['moved_outside_edge_band_max'] = int(d[oe].max()) if oe.any() else 0
        ob = out_ & oe; info['moved_outside_both'] = int(ob.sum())
        if oe.any(): ys, xs = np.nonzero(oe); info['edge_sample'] = [[int(x), int(y), int(d[y, x])] for x, y in list(zip(xs, ys))[:6]]
        gs, gc = gray(img('s1c', m)), gray(img('c', m))
        info.update({'G_px': int(G.sum()), 'moved_outside_band': int(out_.sum()), 'moved_outside_band_max': int(d[out_].max()) if out_.any() else 0,
                     'moved_darker': int((mv & (gc < gs)).sum()), 'moved_lighter': int((mv & (gc > gs)).sum())})
        if out_.any():
            ys, xs = np.nonzero(out_); info['outside_sample'] = [[int(x), int(y), int(d[y, x])] for x, y in list(zip(xs, ys))[:8]]
        zone = dil(G, 2); sp = {}; spo = {}; gb = gray(img('b', m)); SS = {}
        for t in ('b', 's1c', 'c'):
            S, SO = specks(img(t, m), zone, gb); sp[t] = int(S.sum()); spo[t] = int(SO.sum()); SS[t] = (S, SO)
            if t != 'b':
                ys, xs = np.nonzero(SO); np.save(os.path.join(O, 'specks_%s_%s.npy' % (t, m)), np.stack([xs, ys], 1))
        info['specks'] = sp; info['specks_over'] = spo
        newc = SS['c'][1] & ~dil(SS['s1c'][1], 1); info['specks_over_new_in_c'] = int(newc.sum())
        if newc.any(): ys, xs = np.nonzero(newc); info['new_sample'] = [[int(a), int(b_)] for a, b_ in list(zip(xs, ys))[:10]]
    r['c_vs_s1c'] = info
    res[m] = r
json.dump(res, open(os.path.join(O, 'chk2.json'), 'w'), indent=1)
for m, r in res.items():
    cs = r['c_vs_s1c']
    print(m, 'bg_vs_b', {k: r['bg_vs_b'].get(k) for k in ('px>0', 'max', 'view_same', 'hash', 'missing') if k in r['bg_vs_b']},
          '| cr_vs_c', r['cr_vs_c'] if isinstance(r['cr_vs_c'], str) else {k: r['cr_vs_c'].get(k) for k in ('px>0', 'max', 'view_same') if k in r['cr_vs_c']})
    print('   c_vs_s1c', {k: cs.get(k) for k in ('px>0', 'px>8', 'max', 'G_px', 'moved_outside_band', 'moved_outside_band_max', 'moved_outside_edge_band', 'moved_outside_edge_band_max', 'moved_outside_both', 'moved_darker', 'moved_lighter', 'specks', 'specks_over', 'specks_over_new_in_c', 'missing') if k in cs})
    if cs.get('outside_sample'): print('   outside_sample', cs['outside_sample'])
    if cs.get('edge_sample'): print('   edge_sample', cs['edge_sample'])
    if cs.get('new_sample'): print('   new_sample', cs['new_sample'])

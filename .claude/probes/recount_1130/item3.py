# recount 1130 item 3 (K1642): pinholes of paper inside ink, grey smudges beside junctions, small closed loops of border.
#   python item3.py <root> <tag> <mazes comma> [--json out.json]
# paper px: min channel > 195 and spread < 30 (K1627 specks.py's rule). Paper components are 4-connected.
#  pinhole: paper component of <= 6 px, not on the image edge, whose 4-neighbour ring has mean gray < 140 (ink all round).
#  loop:    paper component of 7 px .. area of a 0.6 w circle, same enclosure test: a closed ring of border under 0.6 w across.
#  smudge:  grey px (60 <= gray <= 190) that survive one 4-neighbour erosion (a blob at least 3 px thick; an anti-aliased edge is 1-2),
#           component >= 12 px with its centre within 2.0 world of a junction.
import sys, json, os, math
import numpy as np
from PIL import Image
from lib import Cap, label
a = sys.argv[1:]
opt = lambda n, d: a[a.index(n) + 1] if n in a else d
root, tag, mazes = a[0], a[1], a[2].split(',')

def label4(mask):
    H, W = mask.shape
    # 4-connectivity by labelling 8-connected after splitting diagonals: use two-pass on runs with strict overlap
    m2 = np.zeros((H, W + 2), np.int8); m2[:, 1:-1] = mask
    d = np.diff(m2, axis=1); sr, sc = np.nonzero(d == 1); er, ec = np.nonzero(d == -1)
    n = len(sr); par = list(range(n))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    rs = np.searchsorted(sr, np.arange(H + 1))
    for r in range(1, H):
        i, i1, j, j1 = rs[r - 1], rs[r], rs[r], rs[r + 1]
        while i < i1 and j < j1:
            if sc[i] < ec[j] and sc[j] < ec[i]:
                ri, rj = find(i), find(j)
                if ri != rj: par[ri] = rj
            if ec[i] < ec[j]: i += 1
            else: j += 1
    root_ = np.array([find(i) for i in range(n)], np.int64)
    uniq, lab_r = np.unique(root_, return_inverse=True)
    lab = np.zeros(mask.shape, np.int32)
    for k in range(n): lab[sr[k], sc[k]:ec[k]] = lab_r[k] + 1
    sizes = np.zeros(len(uniq) + 1, np.int64); np.add.at(sizes, lab_r + 1, ec - sc)
    return lab, sizes

out = []; table = {}
for m in mazes:
    C = Cap(os.path.join(root, tag, m))
    rgb = np.asarray(Image.open(os.path.join(C.d, 'gf_b2.png')).convert('RGB')).astype(int); g = rgb.mean(2)
    paper = (rgb.min(2) > 195) & ((rgb.max(2) - rgb.min(2)) < 30)
    H, W = paper.shape
    lab, sizes = label4(paper)
    loopmax = math.pi * (0.3 * C.w * C.S) ** 2
    cand = np.nonzero((sizes[1:] <= loopmax))[0] + 1
    candset = np.zeros(len(sizes), bool); candset[cand] = True
    ys, xs = np.nonzero(candset[lab] & paper)
    L = lab[ys, xs]; order = np.argsort(L); ys, xs, L = ys[order], xs[order], L[order]
    cuts = np.nonzero(np.diff(L))[0] + 1; groups = np.split(np.arange(len(L)), cuts)
    npin = nloop = 0
    for gi in groups:
        if len(gi) == 0: continue
        yy, xx = ys[gi], xs[gi]; l0 = L[gi[0]]
        if yy.min() < 2 or xx.min() < 2 or yy.max() > H - 3 or xx.max() > W - 3: continue
        ring = []
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = yy + dy, xx + dx; ok = lab[ny, nx] != l0; ring.append(g[ny[ok], nx[ok]])
        ring = np.concatenate(ring)
        if len(ring) == 0 or ring.mean() >= 140: continue
        rec = dict(m=m, x=int(round(xx.mean())), y=int(round(yy.mean())), px=int(len(gi)), ring=round(float(ring.mean())), box=[int(xx.max() - xx.min() + 1), int(yy.max() - yy.min() + 1)])
        if len(gi) <= 6: rec['kind'] = 'pinhole'; npin += 1
        else: rec['kind'] = 'loop'; rec['across_w'] = round(2 * math.sqrt(len(gi) / math.pi) / (C.w * C.S), 2); nloop += 1
        out.append(rec)
    # smudges
    grey = (g >= 60) & (g <= 190)
    e = grey.copy(); e[1:] &= grey[:-1]; e[:-1] &= grey[1:]; e[:, 1:] &= grey[:, :-1]; e[:, :-1] &= grey[:, 1:]
    sl, ss = label(e); nsm = 0
    J = [C.dev(j['c']) for j in C.sc['junctions']]; Jid = [j['id'] for j in C.sc['junctions']]
    big = np.nonzero(ss[1:] >= 12)[0] + 1
    if len(big):
        sy, sx = np.nonzero(np.isin(sl, big)); sL = sl[sy, sx]
        for l in big:
            sel = sL == l; cx, cy = sx[sel].mean(), sy[sel].mean()
            dj, jid = min((math.hypot(cx - jx, cy - jy), i) for (jx, jy), i in zip(J, Jid))
            if dj / C.S <= 2.0:
                out.append(dict(m=m, kind='smudge', x=int(round(cx)), y=int(round(cy)), px=int(sel.sum()), j=jid, dj_w=round(dj / C.S, 2))); nsm += 1
    table[m] = (npin, nloop, nsm); print(m, 'pinholes', npin, 'loops<0.6w', nloop, 'smudges', nsm, flush=True)
print('total pinholes', sum(t[0] for t in table.values()), 'loops', sum(t[1] for t in table.values()), 'smudges', sum(t[2] for t in table.values()))
if '--json' in a: json.dump(out, open(opt('--json', ''), 'w'))

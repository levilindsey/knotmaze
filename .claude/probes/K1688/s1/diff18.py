# K1688 s1: the run18 checks per maze, from out/<tag>/<maze>/gf_b2.png + cap.log + gf_b2view.txt:
#   a vs b (this branch's background against master: must be 0 px), ar vs a (the same-build pair: must be 0 px),
#   va / vb / vc vs b (the shadow variants: how many px moved, and where: the 40 px blocks with the most change).
# Also writes out/over_<maze>.png: master at half size with variant a's changed pixels in red (to choose the page's places).
#   python diff18.py
import json, os, re
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
def rd(t, m, f):
    p = os.path.join(O, t, m, f)
    return open(p, encoding='utf-8', errors='replace').read() if os.path.exists(p) else ''
def hsh(t, m):
    r = re.findall(r'done ([0-9a-f]{8})', rd(t, m, 'cap.log')); return r[-1] if r else None
def has(t, m): return os.path.exists(os.path.join(O, t, m, 'gf_b2.png'))
def img(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(np.int16)
def view(t, m): return rd(t, m, 'gf_b2view.txt').split('\n')[0]
def cmp(t1, t2, m):
    if not (has(t1, m) and has(t2, m)): return {'missing': [t for t in (t1, t2) if not has(t, m)]}
    d = np.abs(img(t1, m) - img(t2, m)).max(2)
    return {'hash': [hsh(t1, m), hsh(t2, m)], 'view_same': view(t1, m) == view(t2, m) and view(t1, m) != '',
            'px>0': int((d > 0).sum()), 'px>8': int((d > 8).sum()), 'max': int(d.max())}, d
res = {}
mz = sorted(d for d in os.listdir(os.path.join(O, 'b')) if has('b', d))
for m in mz:
    r = {}
    for k, (t1, t2) in {'a_vs_b': ('b', 'a'), 'ar_vs_a': ('a', 'ar')}.items():
        c = cmp(t1, t2, m); r[k] = c[0] if isinstance(c, tuple) else c
    for v in ('va', 'vb', 'vc'):
        c = cmp('b', v, m)
        if not isinstance(c, tuple): r[v] = c; continue
        info, d = c; H, W = d.shape; bs = 40
        blk = (d[:H // bs * bs, :W // bs * bs] > 8).reshape(H // bs, bs, W // bs, bs).sum((1, 3))
        top = np.argsort(blk.ravel())[::-1][:12]
        info['top_blocks'] = [[int(i % blk.shape[1]) * bs + bs // 2, int(i // blk.shape[1]) * bs + bs // 2, int(blk.ravel()[i])] for i in top if blk.ravel()[i] > 0]
        r[v] = info
        if v == 'va':
            B = img('b', m).astype(np.uint8).copy(); B[d > 8] = [255, 0, 0]
            Image.fromarray(B).resize((W // 2, H // 2), Image.BILINEAR).save(os.path.join(O, 'over_%s.png' % m))
    res[m] = r
json.dump(res, open(os.path.join(O, 'diff18.json'), 'w'), indent=1)
for m, r in res.items():
    print(m)
    for k, v in r.items():
        print('  %-8s %s' % (k, {kk: vv for kk, vv in v.items() if kk != 'top_blocks'}))

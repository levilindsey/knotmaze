# diag1206 E, cause 5: does the pulse band's strength v dip past a crossing? Reads today's debug view 5 captures
# (strips.mjs with PD_DEBUG=5: G = v where a band is, R = gold p) along the crossing stands' arms (fork3 e61,
# x4 e174) and lists every crossing on them. Run from this folder after run_phase.ps1:
#   python dbgband.py [fork3dbg_today:61,x4dbg_today:174]
import json, sys
import numpy as np
from PIL import Image

SPEC = (sys.argv[1] if len(sys.argv) > 1 else 'fork3dbg_today:61,x4dbg_today:174').split(',')


def segx(p1, p2, q1, q2):
    d = (p2[0] - p1[0]) * (q2[1] - q1[1]) - (p2[1] - p1[1]) * (q2[0] - q1[0])
    if abs(d) < 1e-9: return None
    t = ((q1[0] - p1[0]) * (q2[1] - q1[1]) - (q1[1] - p1[1]) * (q2[0] - q1[0])) / d
    u = ((q1[0] - p1[0]) * (p2[1] - p1[1]) - (q1[1] - p1[1]) * (p2[0] - p1[0])) / d
    return t if 0 <= t <= 1 and 0 <= u <= 1 else None


for sp in SPEC:
    d, e = sp.split(':'); e = int(e); d = f'out/{d}'
    m = json.load(open(f'{d}/meta.json')); ppw = m['scene']['pxPerWorld']
    P = {p['eid']: np.array(p['pts'], float) for p in m['polys']}
    a = P[e]; seg = np.r_[0, np.cumsum(np.hypot(*np.diff(a, axis=0).T))] / ppw
    hits = set()
    for o, b in P.items():
        if o == e: continue
        for i in range(len(a) - 1):
            for j in range(len(b) - 1):
                t = segx(a[i], a[i + 1], b[j], b[j + 1])
                if t is not None and 0.05 < seg[i] + t * (seg[i + 1] - seg[i]) < seg[-1] - 0.05:
                    hits.add((round(float(seg[i] + t * (seg[i + 1] - seg[i])), 2), o))
    s = np.arange(0, seg[-1], 0.1)
    x = np.interp(s, seg, a[:, 0]) * 2; y = np.interp(s, seg, a[:, 1]) * 2
    print(f'{d} e{e} len {seg[-1]:.2f} paintDebug {m.get("paintDebug")} crossings {sorted(hits)}')
    for k in (0, 1):
        img = np.asarray(Image.open(f'{d}/f{k}.png').convert('RGB')).astype(int)
        px = img[np.clip(y.astype(int), 0, img.shape[0] - 1), np.clip(x.astype(int), 0, img.shape[1] - 1)]
        print(f'  f{k} G (v x255) every 0.1 world:', ' '.join(str(g) for g in px[:, 1]))
        print(f'  f{k} R (p x255)             :', ' '.join(str(r) for r in px[:, 0]))

# K1604 s11: the port-vs-mirror pixels above 6 levels, by kind: both changed (levels differ), port only, mirror only;
# with their largest clusters (centre, size). python done1b.py <S> <maze...>
import sys, os, json
import numpy as np
from PIL import Image
S = sys.argv[1]; O = os.path.join(S, 'out')
ld = lambda t, m: np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(int)
for m in sys.argv[2:]:
    P, M, I, Z = ld('port', m), ld('master', m), ld('mir_inh', m), ld('m0', m)
    d = lambda a, b: np.abs(a - b).max(-1)
    pi, pm, iz = d(P, I), d(P, M), d(I, Z)
    sel = pi > 6
    both = sel & (pm > 6) & (iz > 6); po = sel & (pm > 6) & ~(iz > 6); mo = sel & ~(pm > 6) & (iz > 6); rest = sel & ~both & ~po & ~mo
    out = {'maze': m, 'gt6': int(sel.sum()), 'both': int(both.sum()), 'portOnly': int(po.sum()), 'mirrorOnly': int(mo.sum()), 'small': int(rest.sum()),
           'maxBoth': int(pi[both].max()) if both.any() else 0, 'p95Both': int(np.percentile(pi[both], 95)) if both.any() else 0}
    for k, msk in (('portOnly', po), ('mirrorOnly', mo), ('both', both)):
        ys, xs = np.nonzero(msk); cells = {}
        for x, y in zip(xs, ys): cells.setdefault((x // 40, y // 40), []).append((x, y))
        cl = sorted(((len(v), int(np.mean([a for a, _ in v])), int(np.mean([b for _, b in v])), int(max(pi[b, a] for a, b in v))) for v in cells.values()), reverse=True)
        out[k + 'Cells40'] = [len(cl)] + cl[:4]
    print(json.dumps(out))
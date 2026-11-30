# K1635 s1: a run's captures against a base run's, at the base's finder hits. Per maze: the finder counts of both, the
# pixels changed (> 6 levels) in all and within 20 px of each base hit, and whether each base hit survives (a hit of the
# same kind within 8 px in the run's find.json).
#   python cmp.py <base tag> <run tag> [A_3 A_4 A_5 A_6]   (tags = dirs under out/; each maze dir needs find.json)
import json, os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
B, R = sys.argv[1], sys.argv[2]; MZ = sys.argv[3:] or ['A_3', 'A_4', 'A_5', 'A_6']
def img(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('L')).astype(np.int16)
def fj(t, m): return json.load(open(os.path.join(O, t, m, 'find.json')))
for m in MZ:
    a, b = img(B, m), img(R, m); d = np.abs(a - b) > 6; fa, fb = fj(B, m), fj(R, m)
    print('%s  %s a %d b %d | %s a %d b %d | changed %d px' % (m, B, len(fa['a']), len(fa['b']), R, len(fb['a']), len(fb['b']), int(d.sum())))
    for k in ('a', 'b'):
        for h in fa[k]:
            x, y = int(h['x']), int(h['y']); n = int(d[max(0, y - 20):y + 21, max(0, x - 20):x + 21].sum())
            keep = any(abs(g['x'] - h['x']) < 8 and abs(g['y'] - h['y']) < 8 for g in fb[k])
            print('   %s (%4d,%4d) changed %4d  %s' % (k, x, y, n, 'KEPT' if keep else 'gone'))
        for g in fb[k]:
            if not any(abs(g['x'] - h['x']) < 8 and abs(g['y'] - h['y']) < 8 for h in fa[k]):
                print('   %s (%4d,%4d) NEW in %s' % (k, int(g['x']), int(g['y']), R))

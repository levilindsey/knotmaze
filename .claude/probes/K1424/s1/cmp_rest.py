# K1424 s1 step 4: gf at rest (no move), master against after, pixel-exact.
#   python cmp_rest.py <outRoot> <buildM> <buildA> <maze>[,<maze>...] [shot=on]
# Prints per maze: px differing (any channel), max level, each census's walk length, gf passes, errs.
import sys, json, os
import numpy as np
from PIL import Image

root, bM, bA, mazes = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
shot = sys.argv[5] if len(sys.argv) > 5 else 'on'
for mz in mazes:
    a = np.asarray(Image.open(os.path.join(root, bM, mz, shot + '.png')).convert('RGB')).astype(int)
    b = np.asarray(Image.open(os.path.join(root, bA, mz, shot + '.png')).convert('RGB')).astype(int)
    d = np.abs(a - b).max(axis=2)
    cs = [json.load(open(os.path.join(root, x, mz, 'census.json'))) for x in (bM, bA)]
    info = ' | '.join(f"walk {len(c['walk'])} gf {c.get('gf')} errs {len(c['errs'])} stamp {c.get('stamp')}" for c in cs)
    print(f"{mz} {shot}: {int((d > 0).sum())} px differ, max {int(d.max())} | {info}")

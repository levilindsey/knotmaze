# K1424 s3: px differing between two builds' captures of the same maze/mode (on, off, nogold, on2).
#   python pxdiff.py <outRoot> <buildA> <buildB> <maze>[,<maze>...] [mode=gf]
# The header's build text (y 100-125, x > 2200 on a BIG shot; y 50-63, x > 1100 otherwise) is masked out.
import sys, os
import numpy as np
from PIL import Image

root, ba, bb, mazes = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
mode = sys.argv[5] if len(sys.argv) > 5 else 'gf'
for mz in mazes:
    out = []
    for shot in ('on', 'on2', 'off', 'nogold'):
        pa = os.path.join(root, ba, mz, mode, shot + '.png'); pb = os.path.join(root, bb, mz, mode, shot + '.png')
        if not (os.path.exists(pa) and os.path.exists(pb)):
            out.append(f'{shot} -'); continue
        a = np.asarray(Image.open(pa).convert('RGB')).astype(np.int16)
        b = np.asarray(Image.open(pb).convert('RGB')).astype(np.int16)
        if a.shape != b.shape:
            out.append(f'{shot} shape {a.shape} {b.shape}'); continue
        d = np.abs(a - b).max(axis=2)
        big = a.shape[1] > 2000
        if big: d[100:126, 2200:] = 0
        else: d[50:64, 1100:] = 0
        n = int((d > 0).sum())
        out.append(f'{shot} {n}px max {int(d.max())}')
    print(mz, ' | '.join(out))

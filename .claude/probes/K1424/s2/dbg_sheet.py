# K1424 s1 (copied to s2): debug sheets: per junction (worst first by an analyze run's last gf IoU),
# today | gf | debug gf (dbg_patch colours) | mask diff (white both, red today only, blue gf only), x4.
#   python dbg_sheet.py <outRoot> <an_dir> <maze> <gfBuild> <dbgBuild> [CH]
import sys, json, os
import numpy as np
from PIL import Image

root, an, mz, gb, db = sys.argv[1:6]
CH = int(sys.argv[6]) if len(sys.argv) > 6 else 32
Z = 4
L = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.int16)
T = os.path.join(root, '%s', mz, '%s', '%s.png')
onT = L(T % (gb if os.path.exists(T % (gb, 'today', 'on')) else 'master', 'today', 'on'))
ngT = L(T % (gb if os.path.exists(T % (gb, 'today', 'on')) else 'master', 'today', 'nogold'))
onG, ngG, dbg = L(T % (gb, 'gf', 'on')), L(T % (gb, 'gf', 'nogold')), L(T % (db, 'gf', 'on'))
MT = np.abs(onT - ngT).max(axis=2) > 16
MG = np.abs(onG - ngG).max(axis=2) > 16
rows = [r for r in json.load(open(os.path.join(an, 'rows.json'))) if r['maze'] == mz]
rows.sort(key=lambda r: r['gf'][-1][1])
H, W = MT.shape
strips = []
for r in rows:
    cx, cy = r['pt']
    X0 = min(max(cx - CH, 0), W - 2 * CH); Y0 = min(max(cy - CH, 0), H - 2 * CH)
    sl = (slice(Y0, Y0 + 2 * CH), slice(X0, X0 + 2 * CH))
    ma, mb = MT[sl], MG[sl]
    dm = np.zeros(ma.shape + (3,), np.int16)
    dm[ma & mb] = (235, 235, 235); dm[ma & ~mb] = (255, 60, 60); dm[~ma & mb] = (40, 200, 255)
    tiles = [onT[sl], onG[sl], dbg[sl], dm]
    s = np.concatenate([np.kron(t, np.ones((Z, Z, 1), np.int16)) for t in tiles], axis=1)
    tw = 2 * CH * Z
    for k in range(1, 4):
        s[:, k * tw - 2:k * tw + 2] = (255, 0, 255)
    strips.append((r, s))
for i in range(0, len(strips), 5):
    part = strips[i:i + 5]
    h = sum(s.shape[0] + 6 for _, s in part)
    sh = np.full((h, part[0][1].shape[1], 3), 20, np.int16); y = 0
    for _, s in part:
        sh[y:y + s.shape[0]] = s; y += s.shape[0] + 6
    p = os.path.join(an, f'dbg_{mz}_{i // 5}.png')
    Image.fromarray(sh.clip(0, 255).astype(np.uint8)).save(p)
    print(p, ' '.join(f'ji{r["ji"]}' for r, _ in part))

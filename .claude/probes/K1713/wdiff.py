# K1713 s1: whole-scene diff of two capture tags. For each maze and each shot (gf, gf_fill, gf_b2) prints the px that
# differ (any channel) and the changed regions (64 px tiles merged into boxes); writes one sheet per maze+shot with
# changes: per region A | B | mask, x4 (regions over 120 px are cropped to their centre).
#   python wdiff.py <tagA> <tagB> <maze1,maze2,...>
import os, sys
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
ta, tb, mazes = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
T, S, MAXC = 32, 4, 120
for mz in mazes:
    for f in ('gf', 'gf_fill', 'gf_b2'):
        pa, pb = os.path.join(O, ta, mz, f + '.png'), os.path.join(O, tb, mz, f + '.png')
        if not (os.path.exists(pa) and os.path.exists(pb)): print(mz, f, 'missing'); continue
        A = np.asarray(Image.open(pa).convert('RGB')).astype(np.int16); B = np.asarray(Image.open(pb).convert('RGB')).astype(np.int16)
        D = np.abs(A - B).max(axis=2); M = D > 0
        n = int(M.sum())
        if n == 0: print(mz, f, '0 px'); continue
        gh, gw = (M.shape[0] + T - 1) // T, (M.shape[1] + T - 1) // T
        G = np.zeros((gh, gw), bool)
        ys, xs = np.nonzero(M); G[ys // T, xs // T] = True
        lab = np.zeros((gh, gw), int); k = 0; boxes = []
        for y in range(gh):
            for x in range(gw):
                if G[y, x] and not lab[y, x]:
                    k += 1; st = [(y, x)]; lab[y, x] = k; bb = [y, x, y, x]
                    while st:
                        cy, cx = st.pop()
                        bb = [min(bb[0], cy), min(bb[1], cx), max(bb[2], cy), max(bb[3], cx)]
                        for dy in (-1, 0, 1):
                            for dx in (-1, 0, 1):
                                ny, nx = cy + dy, cx + dx
                                if 0 <= ny < gh and 0 <= nx < gw and G[ny, nx] and not lab[ny, nx]: lab[ny, nx] = k; st.append((ny, nx))
                    y0, x0, y1, x1 = bb[0] * T, bb[1] * T, (bb[2] + 1) * T, (bb[3] + 1) * T
                    sub = M[y0:y1, x0:x1]; yy, xx = np.nonzero(sub)
                    boxes.append((int(sub.sum()), x0 + int(xx.min()), y0 + int(yy.min()), x0 + int(xx.max()), y0 + int(yy.max()), int(D[y0:y1, x0:x1].max())))
        boxes.sort(reverse=True)
        print(mz, f, n, 'px in', len(boxes), 'regions; max diff', int(D.max()))
        for b in boxes[:12]: print('   ', b[0], 'px box', b[1:5], 'maxd', b[5])
        rows = []
        for b in boxes[:6]:
            cx, cy = (b[1] + b[3]) // 2, (b[2] + b[4]) // 2
            w = min(MAXC, max(40, b[3] - b[1] + 24)); h = min(MAXC, max(40, b[4] - b[2] + 24))
            x0, y0 = max(0, cx - w // 2), max(0, cy - h // 2)
            ca = A[y0:y0 + h, x0:x0 + w].astype(np.uint8); cb = B[y0:y0 + h, x0:x0 + w].astype(np.uint8)
            cm = np.where(M[y0:y0 + h, x0:x0 + w, None], np.array([255, 0, 255], np.uint8), (ca // 2 + 127).astype(np.uint8))
            cells = [np.repeat(np.repeat(c, S, 0), S, 1) for c in (ca, cb, cm)]
            row = np.concatenate([np.pad(c, ((0, 0), (0, 6), (0, 0)), constant_values=0) for c in cells], axis=1)
            im = Image.fromarray(row); dr = ImageDraw.Draw(im); dr.rectangle([0, 0, 460, 18], fill=(255, 255, 255))
            dr.text((3, 3), f'{mz} {f} box {b[1:5]} {b[0]}px maxd {b[5]} | {ta} | {tb} | mask', fill=(0, 0, 0))
            rows.append(np.asarray(im)); rows.append(np.full((6, row.shape[1], 3), [0, 200, 0], np.uint8))
        wmax = max(r.shape[1] for r in rows)
        rows = [np.pad(r, ((0, 0), (0, wmax - r.shape[1]), (0, 0)), constant_values=255) for r in rows]
        Image.fromarray(np.concatenate(rows, axis=0)).save(os.path.join(O, 'sheets', f'wd_{ta}_{tb}_{mz}_{f}.png'))

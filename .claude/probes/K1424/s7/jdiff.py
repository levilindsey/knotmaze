# K1424 s4: which routed junctions' pictures change between two builds' captures of one maze (same view).
#   python jdiff.py <outRoot> <buildA> <buildB> <maze> <sheet.png> [mode=gf] [--shot on] [--z 4] [--ch 40] [--R 151.9]
# Each differing px (any channel, the header SHA text masked) goes to its nearest junction of A's census
# (data.jn[].pt), or to 'outside' when it is farther than R from every one. Prints per junction the px count
# and box; the sheet stacks, per changed junction (most px first), A | B | diff (white) at x z, ch half-size.
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw

av = [a for a in sys.argv[1:]]
opts = {}
pos = []
i = 0
while i < len(av):
    if av[i].startswith('--'):
        opts[av[i][2:]] = av[i + 1]; i += 2
    else:
        pos.append(av[i]); i += 1
root, ba, bb, mz, sheet = pos[:5]
mode = pos[5] if len(pos) > 5 else 'gf'
shot = opts.get('shot', 'on'); Z = int(opts.get('z', 4)); CH = int(opts.get('ch', 40)); R = float(opts.get('R', 151.9))
da = os.path.join(root, ba, mz, mode); db = os.path.join(root, bb, mz, mode)
Ca = json.load(open(os.path.join(da, 'census.json'))); Cb = json.load(open(os.path.join(db, 'census.json')))
va, vb = Ca.get('view'), Cb.get('view')
if not (va and vb and all(va.get(q) == vb.get(q) for q in ('x', 'y', 's'))):
    print('REFUSED (view gate):', va, vb); sys.exit(1)
A = np.asarray(Image.open(os.path.join(da, shot + '.png')).convert('RGB'))
B = np.asarray(Image.open(os.path.join(db, shot + '.png')).convert('RGB'))
d = np.abs(A.astype(np.int16) - B.astype(np.int16)).max(axis=2)
if A.shape[1] > 2000: d[100:126, 2200:] = 0
else: d[50:64, 1100:] = 0; d[100:126, 1050:] = 0  # K1424 s6: the HUD text at x1120-1169 y110-116 too
J = [(j['ji'], j['pt'][0], j['pt'][1]) for j in Ca['data']['jn'] if j.get('pt')]
ys, xs = np.nonzero(d)
print(f'{mz} {shot}: {len(xs)} px differ, {len(J)} junctions')
cnt = {}; box = {}
out = 0
for x, y in zip(xs, ys):
    best, bd = None, 1e18
    for ji, cx, cy in J:
        q = (x - cx) ** 2 + (y - cy) ** 2
        if q < bd: bd, best = q, ji
    if best is None or bd > R * R:
        out += 1; continue
    cnt[best] = cnt.get(best, 0) + 1
    b = box.get(best, [x, x, y, y])
    box[best] = [min(b[0], x), max(b[1], x), min(b[2], y), max(b[3], y)]
print(f'outside every junction disc: {out} px')
rows = sorted(cnt.items(), key=lambda t: -t[1])
for ji, n in rows:
    b = box[ji]
    print(f'ji{ji}: {n} px, max {int(d[b[2]:b[3]+1, b[0]:b[1]+1].max())}, box x{b[0]}-{b[1]} y{b[2]}-{b[3]}')
if rows:
    pt = {ji: (cx, cy) for ji, cx, cy in J}
    W = 2 * CH * Z; tiles = []
    for ji, n in rows:
        b = box[ji]
        cx, cy = (b[0] + b[1]) // 2, (b[2] + b[3]) // 2
        x0, y0 = int(cx - CH), int(cy - CH)
        def crop(img):
            c = np.zeros((2 * CH, 2 * CH, 3), np.uint8)
            sx0, sy0 = max(0, x0), max(0, y0); sx1, sy1 = min(img.shape[1], x0 + 2 * CH), min(img.shape[0], y0 + 2 * CH)
            c[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = img[sy0:sy1, sx0:sx1]
            return Image.fromarray(c).resize((W, W), Image.NEAREST)
        dm = np.stack([(d > 0).astype(np.uint8) * 255] * 3, axis=2)
        row = Image.new('RGB', (3 * W + 20, W + 18), (40, 40, 40))
        for k, im in enumerate((A, B, dm)): row.paste(crop(im), (k * (W + 10), 18))
        ImageDraw.Draw(row).text((4, 3), f'{mz} ji{ji} {n}px  {ba} | {bb} | diff  centre {cx},{cy}', fill=(255, 255, 255))
        tiles.append(row)
    S = Image.new('RGB', (tiles[0].width, sum(t.height for t in tiles)), (0, 0, 0))
    y = 0
    for t in tiles: S.paste(t, (0, y)); y += t.height
    S.save(sheet)
    print('sheet', sheet)

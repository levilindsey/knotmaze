# K1604 s15: per place, master | version 1 (real captures) | a map of the far term (mirror dg_<nm>.json): red = master's
# far cut (cut0, e > 0), blue = what version 1 adds (cut0 * rz - master), green dots = gate-blocked pixels with cut0 >= 0.25,
# over master's grey. python vis15.py <out.png> <nm,...> [--h 24] [--sc 6]
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); S14 = os.path.join(here, '..', 's14', 'out'); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
H, SC = int(opt('--h', '24')), int(opt('--sc', '6')); TB = opt('--b', 's14')
R = {o['nm']: o for o in json.load(open(os.path.join(O, 'ana15.json')))}
rows = []
for nm in a[1].split(','):
    o = R[nm]; m, x, y = o['m'], o['x'], o['y']
    D = json.load(open(os.path.join(O, 'dg_%s.json' % nm))); hf = D['hf']
    A = Image.open(os.path.join(S14, 'mnow', m, 'gf_b2.png')).convert('RGB'); B = Image.open(os.path.join(S14, TB, m, 'gf_b2.png')).convert('RGB')
    box = (x - H, y - H, x + H, y + H)
    tA = A.crop(box).resize((2 * H * SC, 2 * H * SC), Image.NEAREST); tB = B.crop(box).resize((2 * H * SC, 2 * H * SC), Image.NEAREST)
    g = np.asarray(A.crop(box).convert('L')).astype(np.float32)
    mp = np.stack([g * 0.5 + 127] * 3, -1)
    for r in D['rows']:
        i, j = r['y'] - (y - H), r['x'] - (x - H)
        if not (0 <= i < 2 * H and 0 <= j < 2 * H) or not r['farI']: continue
        for f in r['farI']:
            if 'cut0' not in f: continue
            mc = f['cut0'] if f['e'] > 0 else 0; ad = f['cut'] - mc
            if mc > 0.05: mp[i, j] = [255, 255 * (1 - mc), 255 * (1 - mc)]
            elif ad > 0.05: mp[i, j] = [255 * (1 - ad), 255 * (1 - ad), 255]
            elif f['e'] <= 0 and f['cut0'] >= 0.25: mp[i, j] = [120, 220, 120]
    tM = Image.fromarray(np.clip(mp, 0, 255).astype(np.uint8)).resize((2 * H * SC, 2 * H * SC), Image.NEAREST)
    # the label map: the main group's E (blue), O (orange), U (green), other chains grey, over master's ink
    gs = sorted(o['groups'], key=lambda q: -q['addOnReal']); g0 = gs[0] if gs else None
    lm = np.stack([g * 0.35 + 165] * 3, -1)
    for r in D['rows']:
        i, j = r['y'] - (y - H), r['x'] - (x - H)
        if not (0 <= i < 2 * H and 0 <= j < 2 * H) or r['lab'] < 0 or g0 is None: continue
        c = {g0['E']: (90, 140, 255), g0['O']: (255, 160, 60), g0['U']: (80, 200, 100)}.get(r['lab'], (150, 150, 150))
        lm[i, j] = np.array(c) * (0.45 + 0.55 * (1 - g[i, j] / 255))
    tL = Image.fromarray(np.clip(lm, 0, 255).astype(np.uint8)).resize((2 * H * SC, 2 * H * SC), Image.NEAREST)
    if '--plain' in a:  # master | version 1 only, for a picture for Levi
        R1 = Image.new('RGB', (2 * tA.width + 8, tA.height + 18), (255, 255, 255)); d = ImageDraw.Draw(R1)
        d.text((2, 2), '%s %s (%d,%d): master | version 1' % (o['cls'], m, x, y), fill=(0, 0, 0))
        R1.paste(tA, (0, 18)); R1.paste(tB, (tA.width + 8, 18)); rows.append(R1); continue
    W = 4 * tA.width + 24; R1 = Image.new('RGB', (W, tA.height + 18), (255, 255, 255)); d = ImageDraw.Draw(R1)
    d.text((2, 2), '%s %s %s (%d,%d): master | %s | far term (red master cut, blue v1 adds, green gate-blocked) | labels E%s blue O%s orange U%s green' % (
        o['cls'], nm, m, x, y, TB, g0 and g0['E'], g0 and g0['O'], g0 and g0['U']), fill=(0, 0, 0))
    for k, t in enumerate((tA, tB, tM, tL)): R1.paste(t, (k * (tA.width + 8), 18))
    rows.append(R1)
NC = int(opt('--cols', '1')); NR = -(-len(rows) // NC); cw = max(r.width for r in rows) + 16; rh = max(r.height for r in rows) + 6
S = Image.new('RGB', (NC * cw, NR * rh), (255, 255, 255))
for k, r in enumerate(rows): S.paste(r, ((k // NR) * cw, (k % NR) * rh))
S.save(a[0]); print(a[0], S.size)

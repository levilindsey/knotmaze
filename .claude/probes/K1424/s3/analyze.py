# K1424 s1 (copied to s2): the gold route band per routed junction, today vs gf (one or two gf builds).
#   python analyze.py <outRoot> <todayBuild> <gfBuild>[,<gfBuild2>] <maze>[,<maze>...] [--tag name] [--thr 16] [--half 40]
# Gold mask = max |on - nogold| over RGB > thr (same state, same page: nogold is the paint with
# spans, caps, routes and traveled emptied, so the mask is exactly where the gold draws).
# Per junction (today's census screen centre), a (2*half)^2 box: today px, gf px, IoU.
# Writes <outRoot>/an_<tag>/table.tsv, crops (x4) and sheets (5 rows each, worst first).
import sys, json, os
import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opts = {}
av = sys.argv[1:]
for i, a in enumerate(av):
    if a.startswith('--'):
        opts[a[2:]] = av[i + 1]
root, tb, gbs, mazes = args[0], args[1], args[2].split(','), args[3].split(',')
thr = int(opts.get('thr', 16)); half = int(opts.get('half', 40)); tag = opts.get('tag', 'a')
Z = 4; CH = 32  # crop half-size in screen px (64 px -> 256 px tiles)
od = os.path.join(root, f'an_{tag}'); os.makedirs(od, exist_ok=True)

def load(p):
    return np.asarray(Image.open(p).convert('RGB')).astype(np.int16)

def gold(d):
    on, ng = load(os.path.join(d, 'on.png')), load(os.path.join(d, 'nogold.png'))
    return (np.abs(on - ng).max(axis=2) > thr), on

rows = []
for mz in mazes:
    td = os.path.join(root, tb, mz, 'today')
    C = json.load(open(os.path.join(td, 'census.json')))
    MT, onT = gold(td)
    G = []
    for gb in gbs:
        gd = os.path.join(root, gb, mz, 'gf')
        Cg = json.load(open(os.path.join(gd, 'census.json')))
        if Cg.get('walk') != C.get('walk'):
            print(f'WARN {mz} {gb}: walk differs {Cg.get("walk")} vs {C.get("walk")}')
        G.append(gold(gd))
    H, W = MT.shape
    union = np.zeros_like(MT)
    # the junction's band region: a disc of the band's reach (GfRouteTable's bandEndBase) + a half-width
    st = None
    for cand in [C] + [json.load(open(os.path.join(root, b, mz, m, 'census.json'))) for b in gbs + ['dbg'] for m in ['gf', 'today'] if os.path.exists(os.path.join(root, b, mz, m, 'census.json'))]:
        if cand.get('style'):
            st = cand['style']; break
    if 'rad' in opts:
        R = float(opts['rad'])
    elif st:
        fh = st['tw'] / 2; L = fh * 1.25 * st['cusp']
        R = C['view']['s'] * (max(L, 2 * fh) + 2 * fh)
    else:
        R = half
    print(f'{mz}: region disc R {R:.1f} px')
    yy, xx = np.mgrid[0:H, 0:W]
    for j in C['data']['jn']:
        if not j.get('pt'):
            continue
        cx, cy = j['pt']
        x0, x1, y0, y1 = max(0, cx - half), min(W, cx + half), max(0, cy - half), min(H, cy + half)
        reg = ((xx[y0:y1, x0:x1] - cx) ** 2 + (yy[y0:y1, x0:x1] - cy) ** 2) <= R * R
        union[y0:y1, x0:x1] |= reg
        a = MT[y0:y1, x0:x1] & reg
        r = {'maze': mz, 'ji': j['ji'], 'pt': (cx, cy), 'today': int(a.sum()), 'gf': []}
        for (MG, onG) in G:
            b = MG[y0:y1, x0:x1] & reg
            it = int((a & b).sum()); un = int((a | b).sum())
            r['gf'].append((int(b.sum()), it / max(1, un)))
        # crops: today | gf... | mask diff of the last gf
        X0 = min(max(cx - CH, 0), W - 2 * CH); Y0 = min(max(cy - CH, 0), H - 2 * CH)
        tiles = [onT[Y0:Y0 + 2 * CH, X0:X0 + 2 * CH]] + [onG[Y0:Y0 + 2 * CH, X0:X0 + 2 * CH] for (_, onG) in G]
        ma = MT[Y0:Y0 + 2 * CH, X0:X0 + 2 * CH]; mb = G[-1][0][Y0:Y0 + 2 * CH, X0:X0 + 2 * CH]
        dm = np.zeros(ma.shape + (3,), np.int16)
        dm[ma & mb] = (235, 235, 235); dm[ma & ~mb] = (255, 60, 60); dm[~ma & mb] = (40, 200, 255)
        rc = ((xx[Y0:Y0 + 2 * CH, X0:X0 + 2 * CH] - cx) ** 2 + (yy[Y0:Y0 + 2 * CH, X0:X0 + 2 * CH] - cy) ** 2) <= R * R
        dm[~rc] = dm[~rc] // 3 + 30
        tiles.append(dm)
        strip = np.concatenate([np.kron(t, np.ones((Z, Z, 1), np.int16)) for t in tiles], axis=1)
        # separators
        tw = 2 * CH * Z
        for k in range(1, len(tiles)):
            strip[:, k * tw - 2:k * tw + 2] = (255, 0, 255)
        cp = os.path.join(od, f'crop_{mz}_ji{j["ji"]}.png')
        Image.fromarray(strip.clip(0, 255).astype(np.uint8)).save(cp)
        r['crop'] = cp
        rows.append(r)
    tot = {'maze': mz, 'today': int((MT & union).sum()), 'gf': [int((MG & union).sum()) for (MG, _) in G]}
    ious = [[r['gf'][k][1] for r in rows if r['maze'] == mz] for k in range(len(G))]
    s = f'TOTAL {mz} today {tot["today"]}'
    for k, gb in enumerate(gbs):
        v = sorted(ious[k])
        med = v[len(v) // 2] if v else 0
        s += f' | {gb} {tot["gf"][k]} ({tot["gf"][k] / max(1, tot["today"]):.3f}) IoU min {min(v) if v else 0:.3f} med {med:.3f} under0.7 {sum(1 for x in v if x < 0.7)}/{len(v)}'
    print(s)

with open(os.path.join(od, 'table.tsv'), 'w') as f:
    f.write('maze\tji\tx\ty\ttoday\t' + '\t'.join(f'{g}_px\t{g}_iou' for g in gbs) + '\n')
    for r in rows:
        f.write(f'{r["maze"]}\t{r["ji"]}\t{r["pt"][0]}\t{r["pt"][1]}\t{r["today"]}\t' + '\t'.join(f'{p}\t{i:.3f}' for (p, i) in r['gf']) + '\n')
rows.sort(key=lambda r: r['gf'][-1][1])
for r in rows[:12]:
    print(f'{r["maze"]} ji{r["ji"]} today {r["today"]} ' + ' '.join(f'{gb} {p} {i:.3f}' for gb, (p, i) in zip(gbs, r['gf'])))
# sheets: 5 rows each, worst first by the last gf's IoU
n = int(opts.get('sheets', 2))
for s in range(n):
    part = rows[5 * s:5 * s + 5]
    if not part:
        break
    ims = [Image.open(r['crop']) for r in part]
    w = max(i.width for i in ims); h = sum(i.height + 6 for i in ims)
    sh = Image.new('RGB', (w, h), (20, 20, 20)); y = 0
    for i in ims:
        sh.paste(i, (0, y)); y += i.height + 6
    sh.save(os.path.join(od, f'sheet{s}.png'))
json.dump(rows, open(os.path.join(od, 'rows.json'), 'w'))

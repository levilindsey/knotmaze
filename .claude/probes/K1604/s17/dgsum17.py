# K1604 s17: summarise a gapmir --diag map: per border pixel cut (ink0 > 0.5, g > TH), which term cut it
# (near piece of chain c / slot far term / inherited far term of over o), grouped by (label chain, kind, term).
#   python dgsum17.py <dg.json> [TH=0.05] [map.png scale]
import json, sys
from collections import defaultdict
D = json.load(open(sys.argv[1])); TH = float(sys.argv[2]) if len(sys.argv) > 2 else 0.05
G = defaultdict(list)
for r in D['rows']:
    if r['ink0'] <= 0.5 or r['g'][0] <= TH: continue
    terms = []
    for c in r['cuts'] or []:
        if c[2] >= r['g'][0] - 1e-3: terms.append('near c%d %s' % (c[0], c[3][:24]))
    f = r.get('far')
    if isinstance(f, dict) and f.get('cut', 0) >= r['g'][0] - 1e-3: terms.append('slotfar c%d' % f['cO'])
    for f in r.get('farI') or []:
        if isinstance(f, dict) and f.get('cut', 0) >= r['g'][0] - 1e-3: terms.append('inhfar o%d %s' % (f['o'], 'above' if f.get('e', 0) > 0 else 'below'))
    kind = (r['kind'] or '').split(' ')[0]
    key = (r['lab'], kind, ' | '.join(terms) or '?', 'inh:' + ','.join('%s' % k for k in (r['inh'] or {})), 'cS%s' % r['cS'])
    G[key].append((r['x'], r['y'], r['labArc'], r['g'][0], r['ink0'] - r['ink']))
for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
    xs = [p[0] for p in v]; ys = [p[1] for p in v]; ar = [p[2] for p in v if p[2] is not None]
    print('%4d px  lab c%s %-7s %-40s %-14s %-5s x %d..%d y %d..%d arc %s  lost ink %.1f' % (len(v), k[0], k[1], k[2][:40], k[3], k[4], min(xs), max(xs), min(ys), max(ys), ('%.2f..%.2f' % (min(ar), max(ar))) if ar else '-', sum(p[4] for p in v)))
if len(sys.argv) > 3:
    from PIL import Image, ImageDraw
    sc = int(sys.argv[4]) if len(sys.argv) > 4 else 10
    cx, cy, hf = D['cx'], D['cy'], D['hf']; W = 2 * hf + 1
    im = Image.new('RGB', (W * sc, W * sc), (240, 240, 240)); dr = ImageDraw.Draw(im)
    pal = [(230, 25, 75), (60, 180, 75), (0, 130, 200), (245, 130, 48), (145, 30, 180), (70, 240, 240), (240, 50, 230), (128, 128, 0)]
    ks = sorted(G.keys(), key=lambda k: -len(G[k])); col = {k: pal[i % len(pal)] for i, k in enumerate(ks)}
    for r in D['rows']:
        x, y = r['x'] - cx + hf, r['y'] - cy + hf
        v = int(255 - 200 * r['ink'])
        dr.rectangle((x * sc, y * sc, x * sc + sc - 1, y * sc + sc - 1), fill=(v, v, v))
    for k in ks:
        for p in G[k]:
            x, y = p[0] - cx + hf, p[1] - cy + hf
            dr.rectangle((x * sc + 2, y * sc + 2, x * sc + sc - 3, y * sc + sc - 3), outline=col[k], width=2)
    for i, k in enumerate(ks[:8]): dr.text((4, 4 + 12 * i), '%d px c%s %s %s' % (len(G[k]), k[0], k[1], k[2][:40]), fill=col[k])
    im.save(sys.argv[3])

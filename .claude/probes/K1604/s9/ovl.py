# K1604 s9: a reading aid for me (never for Levi's pages): a capture crop with every chain's centre line, its id and
# arc marks, junction centres and crossings (over id / under id) drawn on top.
#   python ovl.py <capture root (has <m>/gf_b2.png)> <scene root (has <m>/scene_gf.json, sites_gf.json)> <maze> <cx> <cy> <half> <zoom> <out.png> [x,y ...]
import sys, json, colorsys
from PIL import Image, ImageDraw
cr, sr, m, cx, cy, hf, z, out = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), int(sys.argv[7]), sys.argv[8]
marks = [tuple(map(int, s.split(','))) for s in sys.argv[9:]]
S = json.load(open('%s/%s/scene_gf.json' % (sr, m))); A = json.load(open('%s/%s/sites_gf.json' % (sr, m)))['toDevA']
im = Image.open('%s/%s/gf_b2.png' % (cr, m)).convert('L').crop((cx - hf, cy - hf, cx + hf + 1, cy + hf + 1))
im = im.point(lambda v: 150 + v * 105 // 255).convert('RGB').resize(((2 * hf + 1) * z,) * 2, Image.NEAREST)
d = ImageDraw.Draw(im)
def dev(x, y): return ((A[0] * x + A[2] * y + A[4] - cx + hf + 0.5) * z - z / 2 + z / 2, (A[1] * x + A[3] * y + A[5] - cy + hf + 0.5) * z - z / 2 + z / 2)
def col(c): r, g, b = colorsys.hsv_to_rgb((c * 0.618) % 1, 0.9, 0.75); return (int(r * 255), int(g * 255), int(b * 255))
inb = lambda u, v: -20 <= u <= im.size[0] + 20 and -20 <= v <= im.size[1] + 20
for ch in S['chains']:
    P = ch['pts']; Q = [dev(P[2 * i], P[2 * i + 1]) for i in range(len(P) // 2)]
    if not any(inb(*q) for q in Q): continue
    c = col(ch['id']); d.line(Q, fill=c, width=2)
    sacc = 0; nxt = 0
    for i in range(len(Q)):
        if i: sacc += ((P[2 * i] - P[2 * i - 2]) ** 2 + (P[2 * i + 1] - P[2 * i - 1]) ** 2) ** 0.5
        if sacc >= nxt and inb(*Q[i]) and 0 <= Q[i][0] < im.size[0] and 0 <= Q[i][1] < im.size[1]:
            d.text((Q[i][0] + 3, Q[i][1] - 10), '%d@%.1f' % (ch['id'], sacc), fill=c); d.ellipse((Q[i][0] - 2, Q[i][1] - 2, Q[i][0] + 2, Q[i][1] + 2), fill=c)
            nxt = sacc + 0.5
for j in S['junctions']:
    u, v = dev(*j['c'])
    if inb(u, v): d.ellipse((u - 5, v - 5, u + 5, v + 5), outline=(0, 0, 0), width=2); d.text((u + 6, v + 4), j['id'], fill=(0, 0, 0))
for i, x in enumerate(S['crossings']):
    a, b = x['a'], x['b']; o, u = (a, b) if x['over'] == 'a' else (b, a)
    ch = S['chains'][o['chain']]['pts']
    # place: o's polyline at s
    P = ch; acc = 0; at = None
    for k in range(1, len(P) // 2):
        l = ((P[2 * k] - P[2 * k - 2]) ** 2 + (P[2 * k + 1] - P[2 * k - 1]) ** 2) ** 0.5
        if acc + l >= o['s']: t = (o['s'] - acc) / max(l, 1e-9); at = (P[2 * k - 2] + t * (P[2 * k] - P[2 * k - 2]), P[2 * k - 1] + t * (P[2 * k + 1] - P[2 * k - 1])); break
        acc += l
    if at is None: continue
    u_, v_ = dev(*at)
    if inb(u_, v_): d.rectangle((u_ - 4, v_ - 4, u_ + 4, v_ + 4), outline=(255, 0, 0), width=2); d.text((u_ + 6, v_ - 14), 'x%d o%d u%d' % (i, o['chain'], u['chain']), fill=(200, 0, 0))
for (mx, my) in marks:
    u, v = (mx - cx + hf) * z + z / 2, (my - cy + hf) * z + z / 2
    d.line((u - 3 * z, v, u + 3 * z, v), fill=(255, 0, 255), width=2); d.line((u, v - 3 * z, u, v + 3 * z), fill=(255, 0, 255), width=2)
im.save(out); print('ok', out, im.size)

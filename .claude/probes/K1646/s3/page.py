# K1687 s1: the review page and my viewing sheets from places.py's json.
#   python page.py <tagBefore> <tagAfter> <maze,...>   (reads out/places_<b>_<a>.json, out/classes.json if present)
# Writes out/page/index.html + out/page/img/*.png (one row per place: before x3 | after x3 | before x8 | after x8),
# out/page/sheets/s<NN>.png (8 rows a sheet, for viewing). Extra rows (the jag under gsh=background, K1694) come from
# out/page_extra.json: [{"title", "imgs": [[label, capDir, x, y, w, h, scale], ...]}], shown first.
import json, os, sys, html
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out'); pg = os.path.join(out, 'page')
tb, ta, mz = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
os.makedirs(os.path.join(pg, 'img'), exist_ok=True); os.makedirs(os.path.join(pg, 'sheets'), exist_ok=True)
P = json.load(open(os.path.join(out, 'places_%s_%s.json' % (tb, ta))))
import re
kp = os.path.join(out, 'kc_far.json'); KC = json.load(open(kp)) if os.path.exists(kp) else {}
def near(m, p, pad=10):
    r = []
    for s in KC.get(m, []):
        g = re.search(r'(j\d+)\S* \((-?\d+),(-?\d+)\) r ([0-9.]+) mid \((-?\d+),(-?\d+)\)', s)
        if g and p['x0'] - pad <= int(g.group(5)) <= p['x1'] + pad and p['y0'] - pad <= int(g.group(6)) <= p['y1'] + pad: r.append('%s r%s' % (g.group(1), g.group(4)))
    return r
cpath = os.path.join(out, 'classes.json'); C = json.load(open(cpath)) if os.path.exists(cpath) else {}
IM = {}
def img(tag, m):
    k = (tag, m)
    if k not in IM: IM[k] = Image.open(os.path.join(out, tag, m, 'gf_b2.png')).convert('RGB')
    return IM[k]
def crop(im, cx, cy, w, h, s):
    x0, y0 = cx - w // 2, cy - h // 2
    return im.crop((x0, y0, x0 + w, y0 + h)).resize((w * s, h * s), Image.NEAREST)
rows = []
for m in mz:
    if m not in P: continue
    for i, p in enumerate(P[m]['places']):
        w3 = min(96, max(48, p['x1'] - p['x0'] + 24, p['y1'] - p['y0'] + 24)); w8 = min(40, max(28, (p['x1'] - p['x0']) + 10, (p['y1'] - p['y0']) + 10))
        names = []
        for tag, lab in ((tb, 'b'), (ta, 'a')):
            for s, w in ((3, w3), (8, w8)):
                f = 'img/%s_%02d_%s%d.png' % (m, i, lab, s); crop(img(tag, m), p['x'], p['y'], w, w, s).save(os.path.join(pg, f)); names.append(f)
        p['k'] = near(m, p); rows.append((m, i, p, names))
# page
# K1646 s2: Levi's named places first (maze, x, y, name), then the rest by changed px, largest first
NAMED = [('A_3', 875, 614, 'SPECKS (named)'), ('A_6', 2124, 670, 'NICK (named)'), ('A_6', 2153, 676, 'RING (named)'), ('A_4', 1838, 661, 'SPIKE (named)')]
def nm(r):
    for m, x, y, t in NAMED:
        if r[0] == m and r[2]['x0'] - 14 <= x <= r[2]['x1'] + 14 and r[2]['y0'] - 14 <= y <= r[2]['y1'] + 14: return t
    return ''
jag = [r for n in NAMED for r in rows if nm(r) == n[3]]
rest = sorted([r for r in rows if r not in jag], key=lambda r: -r[2]['px'])
rows = jag + rest
ex = json.load(open(os.path.join(out, 'page_extra.json'))) if os.path.exists(os.path.join(out, 'page_extra.json')) else []
H = ['<!doctype html><meta charset="utf-8"><title>K1646 s2 places</title><style>body{font:13px system-ui;background:#ddd;margin:16px}'
     'td{vertical-align:top;padding:4px}img{display:block;image-rendering:pixelated}tr{background:#fff}h2{margin:18px 0 6px}</style>',
     '<h1>K1646 s2: every place the candidate changes (%s = master 183c455cd, %s = candidate), GPU captures, rp=gf border look</h1>' % (tb, ta),
     '<p>Columns: before x3 | before x8 | after x3 | after x8. Changed px at a step &gt; 8 levels. Named places first, then the rest by changed px. Class: named place / same kind / miss (a border disappearing or getting shorter).</p>',
     '<p>' + ' '.join('%s: %d px, %d places%s;' % (m, P[m]['px'], len(P[m]['places']), '' if P[m]['view'] else ' (VIEW DIFFERS)') for m in mz if m in P) + '</p>']
for e in ex:
    H.append('<h2>%s</h2><table><tr>' % html.escape(e['title']))
    for j, (lab, d, x, y, w, h, s) in enumerate(e['imgs']):
        f = 'img/x_%s_%d.png' % (abs(hash(e['title'])) % 10**6, j)
        crop(Image.open(os.path.join(out, d, 'gf_b2.png')).convert('RGB'), x, y, w, h, s).save(os.path.join(pg, f))
        H.append('<td>%s<img src="%s"></td>' % (html.escape(lab), f))
    H.append('</tr></table>')
H.append('<h2>Changed places</h2><table>')
for m, i, p, names in rows:
    c = C.get('%s#%d' % (m, i), {}); tag = nm((m, i, p, names)); tag = tag + '. ' if tag else ''
    H.append('<tr><td><b>%s #%d</b><br>(%d,%d)<br>%d px<br><i>%s</i><br>%s%s</td>%s</tr>' % (m, i, p['x'], p['y'], p['px'], html.escape(c.get('class', 'unclassified')), tag, html.escape(c.get('note', '')),
             ''.join('<td><img src="%s"></td>' % n for n in names)))
H.append('</table>')
open(os.path.join(pg, 'index.html'), 'w', encoding='utf8').write('\n'.join(H))
# sheets: 8 rows a sheet, x3 before/after and x8 before/after, a label strip
for k in range(0, len(rows), 5):
    blk = rows[k:k + 5]; ims = [[Image.open(os.path.join(pg, n)) for n in r[3]] for r in blk]
    W = 120 + sum(max(im[j].width for im in ims) + 6 for j in range(4)); Hh = sum(max(i.height for i in im) + 6 for im in ims)
    S = Image.new('RGB', (W, Hh), (255, 0, 255)); d = ImageDraw.Draw(S); y = 0
    for r, im in zip(blk, ims):
        d.rectangle((0, y, 118, y + 70), fill=(255, 255, 255)); d.text((4, y + 4), '%s #%d\n(%d,%d) %d\n%s' % (r[0], r[1], r[2]['x'], r[2]['y'], r[2]['px'], nm(r)), fill=(0, 0, 0))
        x = 120
        for j in range(4):
            S.paste(im[j], (x, y)); x += max(q[j].width for q in ims) + 6
        y += max(i.height for i in im) + 6
    S.save(os.path.join(pg, 'sheets', 's%02d.png' % (k // 5)))
print('rows', len(rows), 'sheets', (len(rows) + 4) // 5)

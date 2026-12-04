# K1687 s2: s1's page.py with s2's wording and classes (notch fixed / not a notch on master / worse than master);
# the "new corner" column reads out/notch4.json (notch.mts after the gate). Reads and writes this dir's out/.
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
kp = os.path.join(out, 'notch4.json'); KC = json.load(open(kp)) if os.path.exists(kp) else []
def near(m, p, pad=10):
    return ['j%d k%d r%.1fpx' % (q['j'], q['k'], q['rpx']) for q in KC if q['mz'] == m and p['x0'] - pad <= q['mid'][0] <= p['x1'] + pad and p['y0'] - pad <= q['mid'][1] <= p['y1'] + pad]
ppath = os.path.join(out, 'page_pairs.json'); PP = json.load(open(ppath)) if os.path.exists(ppath) else []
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
jag = [r for r in rows if r[0] == 'A_5' and abs(r[2]['x'] - 1199) < 14 and abs(r[2]['y'] - 468) < 14]
rest = [r for r in rows if r not in jag]
ex = json.load(open(os.path.join(out, 'page_extra.json'))) if os.path.exists(os.path.join(out, 'page_extra.json')) else []
H = ['<!doctype html><meta charset="utf-8"><title>K1687 s2 places</title><style>body{font:13px system-ui;background:#ddd;margin:16px}'
     'td{vertical-align:top;padding:4px}img{display:block;image-rendering:pixelated}tr{background:#fff}h2{margin:18px 0 6px}</style>',
     '<h1>K1687 s2: every place the fix changes (%s = master, %s = fix)</h1>' % (tb, ta),
     '<p>Columns: before x3 | before x8 | after x3 | after x8. Changed px at a step &gt; 8 levels. Class: notch fixed (master drew a notch; the border now rounds the corner, continuous at one width), not a notch on master (a miss) or worse than master (a miss).</p>',
     '<p>' + ' '.join('%s: %d px, %d places%s;' % (m, P[m]['px'], len(P[m]['places']), '' if P[m]['view'] else ' (VIEW DIFFERS)') for m in mz if m in P) + '</p>']
H += ['<p>%s</p>' % html.escape(t) for t in PP]
for e in ex:
    H.append('<h2>%s</h2><table><tr>' % html.escape(e['title']))
    for j, (lab, d, x, y, w, h, s) in enumerate(e['imgs']):
        f = 'img/x_%s_%d.png' % (abs(hash(e['title'])) % 10**6, j)
        crop(Image.open(os.path.join(out, d, 'gf_b2.png')).convert('RGB'), x, y, w, h, s).save(os.path.join(pg, f))
        H.append('<td>%s<img src="%s"></td>' % (html.escape(lab), f))
    H.append('</tr></table>')
H.append('<h2>Changed places</h2><table>')
for m, i, p, names in jag + rest:
    c = C.get('%s#%d' % (m, i), {}); tag = ('JAG (A_5, named by Levi). ' if (m, i, p, names) in jag else '')
    H.append('<tr><td><b>%s #%d</b><br>(%d,%d)<br>%d px<br>new corner: %s<br><i>%s</i><br>%s%s</td>%s</tr>' % (m, i, p['x'], p['y'], p['px'], html.escape(', '.join(p['k']) or 'NONE'), html.escape(c.get('class', 'unclassified')), tag, html.escape(c.get('note', '')),
             ''.join('<td><img src="%s"></td>' % n for n in names)))
H.append('</table>')
open(os.path.join(pg, 'index.html'), 'w', encoding='utf8').write('\n'.join(H))
# sheets: 8 rows a sheet, x3 before/after and x8 before/after, a label strip
for k in range(0, len(rows), 6):
    blk = rows[k:k + 6]; ims = [[Image.open(os.path.join(pg, n)) for n in r[3]] for r in blk]
    W = 120 + sum(max(im[j].width for im in ims) + 6 for j in range(4)); Hh = sum(max(i.height for i in im) + 6 for im in ims)
    S = Image.new('RGB', (W, Hh), (255, 0, 255)); d = ImageDraw.Draw(S); y = 0
    for r, im in zip(blk, ims):
        d.rectangle((0, y, 118, y + 70), fill=(255, 255, 255)); d.text((4, y + 4), '%s #%d\n(%d,%d) %d\n%s' % (r[0], r[1], r[2]['x'], r[2]['y'], r[2]['px'], '\n'.join(r[2]['k'][:3]) or 'NO CORNER'), fill=(0, 0, 0))
        x = 120
        for j in range(4):
            S.paste(im[j], (x, y)); x += max(q[j].width for q in ims) + 6
        y += max(i.height for i in im) + 6
    S.save(os.path.join(pg, 'sheets', 's%02d.png' % (k // 6)))
print('rows', len(rows), 'sheets', (len(rows) + 5) // 6)

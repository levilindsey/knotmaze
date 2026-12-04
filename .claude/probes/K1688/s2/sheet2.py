# K1688 s2: the page (out/page/index.html + one PNG per row and zoom), from s1's sheet18.py. Each place gets a row: master's gaps
# (out/b), stage 1's c (out/s1c), this stage's shadow (out/c), same frozen state (pinned to b), at x3 (+-60 px) and x8 (+-20 px),
# nearest-neighbour, the x8 window framed in red on the x3 tiles. Then the dotted line: an x8 crop of each place it showed,
# stage 1's c against this stage's.
#   python sheet2.py <places.json> <dots.json>     places: [{m, x, y, head[, read][, cx, cy]}]; dots: [{m, x, y, head}]
import sys, os, json, html
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out'); P = os.path.join(O, 'page')
os.makedirs(P, exist_ok=True)
PL = json.load(open(sys.argv[1], encoding='utf-8-sig')); DT = json.load(open(sys.argv[2], encoding='utf-8-sig'))
COLS = [('b', 'master'), ('s1c', 'stage 1 c'), ('c', 'shadow (this stage)')]
MH, MZ, CH, CZ, GAP = 60, 3, 20, 8, 12
try: FS = ImageFont.truetype('arial.ttf', 16)
except Exception: FS = ImageFont.load_default()
IM = {}
def img(t, m):
    if (t, m) not in IM: IM[(t, m)] = np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB'))
    return IM[(t, m)]
def crop(A, cx, cy, h, z):
    H, W = A.shape[:2]; out = np.full((2 * h, 2 * h, 3), 255, np.uint8)
    x0, y0 = cx - h, cy - h; sx0, sy0 = max(x0, 0), max(y0, 0); sx1, sy1 = min(cx + h, W), min(cy + h, H)
    out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = A[sy0:sy1, sx0:sx1]
    return Image.fromarray(out).resize((2 * h * z, 2 * h * z), Image.NEAREST)
def strip(tiles, labels):
    wid = sum(t.width for t in tiles) + GAP * (len(tiles) - 1); hh = max(t.height for t in tiles)
    R = Image.new('RGB', (wid, hh + 24), (255, 255, 255)); dr = ImageDraw.Draw(R); xx = 0
    for t, l in zip(tiles, labels):
        R.paste(t, (xx, 24)); dr.text((xx + 2, 3), l, fill=(0, 0, 0), font=FS); xx += t.width + GAP
    return R
H = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
     '<title>Shadow crossing gaps</title><style>:root{--bg:#fff;--fg:#111;--mu:#555}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#fff;--fg:#111;--mu:#555}}',
     'body{background:var(--bg);color:var(--fg);margin:16px;font:15px/1.45 system-ui,sans-serif}img{max-width:100%;height:auto;display:block;margin:4px 0 18px;image-rendering:pixelated}',
     'h2{margin:28px 0 4px;font-size:18px}p.r{color:var(--mu);margin:0 0 6px}</style></head><body>',
     '<h1>K1688 stage 2: the shadow gap (look c), now the default</h1>',
     '<p>Where a thread passes under another, the under thread now stays drawn in the gap under a soft dark shadow '
     '(look c, the one picked on stage 1\'s page). Each place shows master\'s gap (the under thread fades to the background), '
     'stage 1\'s c, and this stage\'s shadow, all from one frozen state per maze (rp=gf), at x3 (the red square is the x8 window) '
     'and then at x8. This stage\'s shadow should match stage 1\'s c except for the dotted light line along the over thread\'s edge, '
     'which is gone (last section).</p>']
for i, Pp in enumerate(PL):
    m, x, y = Pp['m'], int(Pp['x']), int(Pp['y']); cx, cy = int(Pp.get('cx', x)), int(Pp.get('cy', y))
    t3, t8 = [], []
    for t, _ in COLS:
        A = img(t, m); a3 = crop(A, x, y, MH, MZ); dr = ImageDraw.Draw(a3)
        fx, fy = (cx - CH - x + MH) * MZ, (cy - CH - y + MH) * MZ; dr.rectangle((fx, fy, fx + 2 * CH * MZ - 1, fy + 2 * CH * MZ - 1), outline=(230, 0, 0), width=2)
        t3.append(a3); t8.append(crop(A, cx, cy, CH, CZ))
    labs = [l for _, l in COLS]
    f3, f8 = 'row%d_x3.png' % (i + 1), 'row%d_x8.png' % (i + 1)
    strip(t3, [l + ' (x3)' for l in labs]).save(os.path.join(P, f3)); strip(t8, [l + ' (x8)' for l in labs]).save(os.path.join(P, f8))
    H.append('<h2>%d. %s</h2>' % (i + 1, html.escape(Pp['head'])))
    if Pp.get('read'): H.append('<p class="r">%s</p>' % html.escape(Pp['read']))
    H.append('<img src="%s" alt="%s at x3: master, stage 1 c, shadow"><img src="%s" alt="%s at x8: master, stage 1 c, shadow">' % (f3, html.escape(Pp['head']), f8, html.escape(Pp['head'])))
    print(f3, f8)
H.append('<h2>The dotted line, fixed</h2><p class="r">Stage 1\'s c left a dotted light line (every other pixel) along the over '
         'thread\'s edge where the shadow meets it. An x8 crop of each place it showed: stage 1\'s c, then this stage\'s shadow.</p>')
for j, D in enumerate(DT):
    m, x, y = D['m'], int(D['x']), int(D['y'])
    fd = 'dot%d_x8.png' % (j + 1)
    strip([crop(img('s1c', m), x, y, CH, CZ), crop(img('c', m), x, y, CH, CZ)], ['stage 1 c (x8)', 'shadow (x8)']).save(os.path.join(P, fd))
    H.append('<h2>%s</h2><img src="%s" alt="%s at x8: stage 1 c, then shadow">' % (html.escape(D['head']), fd, html.escape(D['head'])))
    print(fd)
open(os.path.join(P, 'index.html'), 'w', encoding='utf-8').write('\n'.join(H) + '\n</body></html>\n')
print(os.path.join(P, 'index.html'))

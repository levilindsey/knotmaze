# K1604 s11: copy of s10/crop10.py, reading s11's out/.
# K1604 s10: quick side-by-side crops for diagnosis. python crop10.py <out.png> <maze> <cx> <cy> <half> <tags,comma> [--dump tag m:x] [--z 4]
# each tag's capture cropped at (cx, cy) +- half, upscaled z; with --dump, that checker dump's r2 pixels ringed red, r4s blue.
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
out, M, cx, cy, h, tags = a[0], a[1], int(a[2]), int(a[3]), int(a[4]), a[5].split(',')
z = int(opt('--z', '4')); dump = None
if '--dump' in a:
    i = a.index('--dump'); dump = json.load(open(os.path.join(O, 'chk_%s_dump.json' % a[i + 1]))).get(a[i + 2])
tiles = []
for t in tags:
    im = Image.open(os.path.join(O, t, M, 'gf_b2.png')).convert('RGB').crop((cx - h, cy - h, cx + h, cy + h)).resize((2 * h * z, 2 * h * z), Image.NEAREST)
    d = ImageDraw.Draw(im)
    if dump:
        for k, col in (('r2', (255, 0, 0)), ('r4s', (0, 90, 255))):
            for x, y in dump.get(k, []):
                X, Y = (x - cx + h) * z, (y - cy + h) * z
                if 0 <= X < 2 * h * z and 0 <= Y < 2 * h * z: d.rectangle((X, Y, X + z - 1, Y + z - 1), outline=col)
    d.text((4, 4), '%s %s' % (t, M), fill=(255, 0, 0)); tiles.append(im)
W = sum(t.width for t in tiles) + 6 * (len(tiles) - 1); S = Image.new('RGB', (W, tiles[0].height), (255, 255, 255)); x = 0
for t in tiles: S.paste(t, (x, 0)); x += t.width + 6
S.save(out)

# K1635 s1: the same crop of several runs side by side, labelled.   python pair.py <maze> <x> <y> <out.png> <tag> [tag...] [--h 40] [--z 6]
import os, sys
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
H, Z = int(opt('--h', '40')), int(opt('--z', '6'))
pos = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] not in ('--h', '--z'))]
m, X, Y, out, tags = pos[0], int(float(pos[1])), int(float(pos[2])), pos[3], pos[4:]
W = 2 * H * Z; im = Image.new('RGB', (len(tags) * (W + 8), W + 22), 'white'); dr = ImageDraw.Draw(im)
for i, t in enumerate(tags):
    c = Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB').crop((X - H, Y - H, X + H, Y + H)).resize((W, W), Image.NEAREST)
    im.paste(c, (i * (W + 8), 22)); dr.text((i * (W + 8) + 4, 4), '%s %s (%d,%d)' % (t, m, X, Y), fill='black')
im.save(out)

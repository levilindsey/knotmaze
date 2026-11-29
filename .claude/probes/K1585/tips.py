# K1585 s1: close crops of the census's longest stubs, centred on the stub tip, from one or more captures.
#   python tips.py <out.png> <tag> <maze:census.json> [...] [--n 10] [--half 24] [--scale 6] [--png gf_b2.png] [--min 0.1]
import json, argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('tag'); ap.add_argument('items', nargs='+')
ap.add_argument('--n', type=int, default=10); ap.add_argument('--half', type=int, default=24); ap.add_argument('--scale', type=int, default=6)
ap.add_argument('--png', default='gf_b2.png'); ap.add_argument('--min', type=float, default=0.1); ap.add_argument('--cols', type=int, default=5); ap.add_argument('--stretch', action='store_true')
a = ap.parse_args()
here = Path(__file__).parent
rows = []
for it in a.items:
    mz, cj = it.split(':')
    C = json.loads(Path(cj).read_text())
    for r in C['junctions']:
        for s in r['stubs']:
            if s['len_w'] >= a.min: rows.append((s['len_w'], mz, r['j'], s['tip'], r['dev']))
rows.sort(key=lambda t: -t[0]); rows = rows[:a.n]
try: font = ImageFont.truetype('arial.ttf', 16)
except OSError: font = ImageFont.load_default()
t = 2 * a.half * a.scale; cols = a.cols; nr = (len(rows) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (t + 6), max(1, nr) * (t + 24)), (250, 250, 250)); d = ImageDraw.Draw(sheet)
imgs = {}
for i, (L, mz, j, tip, dev) in enumerate(rows):
    if mz not in imgs: imgs[mz] = Image.open(here / 'out' / a.tag / mz / a.png).convert('RGB')
    X, Y = tip
    cr = imgs[mz].crop((X - a.half, Y - a.half, X + a.half, Y + a.half))
    if a.stretch:  # dark-paper builds: stretch the crop's 1st..99th percentile to full range
        import numpy as np
        v = np.asarray(cr).astype(float); lo_, hi_ = np.percentile(v, 1), np.percentile(v, 99)
        cr = Image.fromarray(((v - lo_) / max(1.0, hi_ - lo_) * 255).clip(0, 255).astype('uint8'))
    cr = cr.resize((t, t), Image.NEAREST)
    cx = (i % cols) * (t + 6); cy = (i // cols) * (t + 24)
    sheet.paste(cr, (cx, cy + 22))
    d.text((cx + 2, cy + 2), f"{mz} {j} tip {X},{Y} {L:.2f}w", fill=(0, 0, 0), font=font)
    m = t // 2; d.ellipse((cx + m - 4, cy + 22 + m - 4, cx + m + 4, cy + 22 + m + 4), outline=(255, 0, 0), width=2)
sheet.save(a.out); print(a.out, len(rows))
for r_ in rows: print(f"  {r_[1]} {r_[2]} tip {r_[3]} {r_[0]:.3f}w")

# K1585 s1: a contact sheet of 3-way junction crops from one capture (census json order or all), for eyeballing.
#   python sheet.py <census.json> <capDir> <out.png> [--png gf_b2.png] [--half 56] [--scale 3] [--cols 6] [--ids j1,j2] [--n 36] [--from 0]
import sys, json, argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ap = argparse.ArgumentParser()
ap.add_argument('census'); ap.add_argument('cap'); ap.add_argument('out')
ap.add_argument('--png', default='gf_b2.png'); ap.add_argument('--half', type=int, default=56); ap.add_argument('--scale', type=int, default=3)
ap.add_argument('--cols', type=int, default=6); ap.add_argument('--ids', default=None); ap.add_argument('--n', type=int, default=36); ap.add_argument('--from_', type=int, default=0)
ap.add_argument('--sort', default='longest')
a = ap.parse_args()
C = json.loads(Path(a.census).read_text())
J = C['junctions']
if a.ids: want = a.ids.split(','); J = [j for j in J if j['j'] in want]
elif a.sort == 'longest': J = sorted(J, key=lambda r: -r['longest_w'])
J = J[a.from_:a.from_ + a.n]
img = Image.open(Path(a.cap) / a.png).convert('RGB')
try: font = ImageFont.truetype('arial.ttf', 18)
except OSError: font = ImageFont.load_default()
t = 2 * a.half * a.scale; cols = a.cols; rows = (len(J) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (t + 6), rows * (t + 28)), (250, 250, 250)); d = ImageDraw.Draw(sheet)
for i, r in enumerate(J):
    X, Y = r['dev']; cr = img.crop((int(X - a.half), int(Y - a.half), int(X + a.half), int(Y + a.half))).resize((t, t), Image.LANCZOS)
    cx = (i % cols) * (t + 6); cy = (i // cols) * (t + 28)
    sheet.paste(cr, (cx, cy + 24))
    d.text((cx + 2, cy + 2), f"{r['j']} ({int(X)},{int(Y)}) {r['longest_w']:.2f}w", fill=(0, 0, 0), font=font)
    m = t // 2; d.ellipse((cx + m - 3, cy + 24 + m - 3, cx + m + 3, cy + 24 + m + 3), outline=(255, 0, 0))
sheet.save(a.out); print(a.out, sheet.size, len(J))

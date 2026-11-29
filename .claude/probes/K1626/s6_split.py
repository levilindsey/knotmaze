# K1626 s6: cut a tall sheet into pieces for viewing (each piece H px tall, scaled to width W).
#   python -I .claude/probes/K1626/s6_split.py <sheet.png> <outPrefix> [H=1100] [W=1400]
import sys
from PIL import Image
src, pre = sys.argv[1], sys.argv[2]
H = int(sys.argv[3]) if len(sys.argv) > 3 else 1100
W = int(sys.argv[4]) if len(sys.argv) > 4 else 1400
im = Image.open(src).convert('RGB')
n = 0
for y in range(0, im.height, H):
    p = im.crop((0, y, im.width, min(im.height, y + H)))
    if p.width > W: p = p.resize((W, round(p.height * W / p.width)), Image.LANCZOS)
    p.save(f'{pre}_{n}.png'); n += 1
print(n, 'pieces', im.size)

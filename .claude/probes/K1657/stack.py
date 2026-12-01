# K1657 s1: stack images vertically.   python stack.py <out.png> <in.png>...
import sys
from PIL import Image
ims = [Image.open(p) for p in sys.argv[2:]]
o = Image.new('RGB', (max(i.width for i in ims), sum(i.height for i in ims)), 'white'); y = 0
for i in ims: o.paste(i, (0, y)); y += i.height
o.save(sys.argv[1]); print(o.size)

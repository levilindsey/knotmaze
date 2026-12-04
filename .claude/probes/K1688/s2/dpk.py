# K1688 s2: decode dbg.mjs's peek.json (packed gf target words) next to the screenshot's gray, per pixel.
#   python dpk.py <capDir> [refPng]
import json, sys
from PIL import Image
d = sys.argv[1]
pk = json.load(open(d + "/peek.json"))
im = Image.open(d + "/gf_b2.png").convert("RGB")
ref = Image.open(sys.argv[2]).convert("RGB") if len(sys.argv) > 2 else None
x0, y0, w, h, v = pk["x0"], pk["y0"], pk["w"], pk["h"], pk["v"]
def word(x, y, lane):  # screenshot (x, y) top-down -> GL row
    r = (y0 + h - 1 - y)  # rows were read from th-(y0+h): row 0 = screenshot y0+h-1
    i = ((r) * w + (x - x0)) * 4 + lane
    return v[i]
def b(u, k): return (u >> (8 * k)) & 255
def grid(title, f):
    print(title)
    print("     " + " ".join(f"{x:>3}" for x in range(x0, x0 + w)))
    for y in range(y0, y0 + h):
        print(f"{y:>4} " + " ".join(f"{f(x, y):>3}" for x in range(x0, x0 + w)))
g = lambda x, y: sum(im.getpixel((x, y))) // 3
grid("shot gray", g)
if ref: grid("ref gray - shot gray", lambda x, y: sum(ref.getpixel((x, y))) // 3 - g(x, y))
grid("lane w.x = lkSh", lambda x, y: b(word(x, y, 3), 0))
grid("lane w.y = lkShB", lambda x, y: b(word(x, y, 3), 1))
grid("lane w.z = lkShE", lambda x, y: b(word(x, y, 3), 2))
grid("lane x.g = oCov", lambda x, y: b(word(x, y, 0), 1))
grid("lane x.r = oInk", lambda x, y: b(word(x, y, 0), 0))
grid("lane y.a = lkCo.a", lambda x, y: b(word(x, y, 1), 3))

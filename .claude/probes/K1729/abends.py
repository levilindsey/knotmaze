# K1729 s1: two free-end censuses (ends.py) of one link side by side, e.g. the still without and with gfh=1.
# Drops tips within EDGE px of the census box and the junctions named in SKIP (markers), groups the rest by
# junction, prints each junction's ends in A and in B, and writes a sheet: per junction of A or B, crops of
# image A | image B around its longest tip.
#   python abends.py <out.png> <endsA.json> <endsB.json> <imgA.png> <imgB.png> x0 y0 x1 y1 [skip=124,163] [half=60]
import sys, json
from PIL import Image, ImageDraw

out, ja, jb, ia, ib = sys.argv[1:6]
x0, y0, x1, y1 = map(int, sys.argv[6:10])
skip = {int(s) for s in (sys.argv[10] if len(sys.argv) > 10 else "").split(",") if s}
half = int(sys.argv[11]) if len(sys.argv) > 11 else 60
EDGE = 8


def load(p):
    g = {}
    for e in json.load(open(p)):
        x, y = e["tip"]
        if e["ji"] in skip or x < x0 + EDGE or x > x1 - EDGE or y < y0 + EDGE or y > y1 - EDGE:
            continue
        g.setdefault(e["ji"], []).append(e)
    return g


A, B = load(ja), load(jb)
js = sorted(set(A) | set(B), key=lambda j: -max(e["len"] for e in A.get(j, []) + B.get(j, [])))
print(f"A: {sum(len(v) for v in A.values())} ends at {len(A)} junctions; B: {sum(len(v) for v in B.values())} ends at {len(B)} junctions")
for j in js:
    fa = " ".join(f"{e['tip'][0]},{e['tip'][1]}/{e['len']}" for e in A.get(j, []))
    fb = " ".join(f"{e['tip'][0]},{e['tip'][1]}/{e['len']}" for e in B.get(j, []))
    print(f"  j{j}: A [{fa}]  B [{fb}]")
ims = [Image.open(ia).convert("RGB"), Image.open(ib).convert("RGB")]
T = 2 * half * 2; G = 6; LH = 16; NC = 3; CW = 2 * (T + G) + 10
NR = (len(js) + NC - 1) // NC
S = Image.new("RGB", (NC * CW, max(1, NR) * (T + LH + G)), (255, 0, 255)); d = ImageDraw.Draw(S)
for r, j in enumerate(js):
    e = max(A.get(j, []) + B.get(j, []), key=lambda e: e["len"]); x, y = e["tip"]
    ox = (r % NC) * CW; oy = (r // NC) * (T + LH + G)
    d.rectangle((ox, oy, ox + CW - 11, oy + LH - 1), fill=(255, 255, 255))
    d.text((ox + 3, oy + 2), f"j{j} @{x},{y}  A {len(A.get(j, []))} | B {len(B.get(j, []))}", fill=(200, 0, 0))
    for c, im in enumerate(ims):
        S.paste(im.crop((x - half, y - half, x + half, y + half)).resize((T, T), Image.NEAREST), (ox + c * (T + G), oy + LH))
S.save(out); print(out, S.size)

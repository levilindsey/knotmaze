# K1729 s1: sheets of junction crops from a cap.mjs still (census pt = device px), labelled by junction index.
#   python sheet.py <still.png> <still.json> <outPrefix> [half=16] [zoom=8] [cols=4] [rows=4] [ids=1,2,3] [png2=<other.png>]
# With png2 each tile is A | B | diff (diff = |A-B| x4, magenta where any channel differs), for master | fix sheets.
import sys, json
from PIL import Image, ImageDraw, ImageChops

png, js, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
kw = dict(a.split("=", 1) for a in sys.argv[4:])
half, z = int(kw.get("half", 16)), int(kw.get("zoom", 8))
cols, rows = int(kw.get("cols", 4)), int(kw.get("rows", 4))
im = Image.open(png).convert("RGB")
im2 = Image.open(kw["png2"]).convert("RGB") if "png2" in kw else None
cen = json.load(open(js))["census"]
if "ids" in kw:
    want = [int(x) for x in kw["ids"].split(",") if x]
    byj = {j["ji"]: j for j in cen}
    cen = [byj[i] for i in want if i in byj]
T = 2 * half * z
nt = 3 if im2 else 1
tw = T * nt + 4 * (nt - 1)
per = cols * rows
for si in range(0, len(cen), per):
    chunk = cen[si:si + per]
    sheet = Image.new("RGB", (cols * (tw + 8), rows * (T + 8)), (255, 0, 255))
    for k, j in enumerate(chunk):
        x, y = j["pt"]
        box = (x - half, y - half, x + half, y + half)
        a = im.crop(box)
        tiles = [a]
        if im2:
            b = im2.crop(box)
            d = ImageChops.difference(a, b)
            dm = d.point(lambda v: min(255, v * 4))
            mask = d.convert("L").point(lambda v: 255 if v > 0 else 0)
            dd = Image.new("RGB", a.size, (255, 255, 255))
            dd.paste(Image.new("RGB", a.size, (255, 0, 255)), (0, 0), mask)
            tiles = [a, b, Image.blend(dd, dm, 0.5) if False else dd]
        cx, cy = (k % cols) * (tw + 8), (k // cols) * (T + 8)
        for ti, t in enumerate(tiles):
            sheet.paste(t.resize((T, T), Image.NEAREST), (cx + ti * (T + 4), cy))
        dr = ImageDraw.Draw(sheet)
        dr.rectangle((cx, cy, cx + 34, cy + 13), fill=(255, 255, 255))
        dr.text((cx + 2, cy + 1), f"j{j['ji']}", fill=(200, 0, 0))
    out = f"{prefix}_{si // per:02d}.png"
    sheet.save(out)
    print(out, ",".join(str(j["ji"]) for j in chunk))

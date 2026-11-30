# K1538 s1: the review page, master | stage 1 at x4, one row per plucked thread, a one-line reading each.
#   python make_page.py <rows.json> <outDir>
# rows.json: [{"label": "...", "ref": "<master run c-dir>", "run": "<stage 1 run c-dir>", "phase": "0.08",
#              "reading": "..."}]. Each row: the same crop (around the unit's middle, at most 240 x 150 device px)
# of master's and stage 1's p<phase>.png, x4 nearest. Writes <outDir>/page.html (+ its PNGs) and page.png.
import json, sys, os
import numpy as np
from PIL import Image, ImageDraw

rows = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
Z = 4
MW, MH = 240, 150


def crop_box(run):
    meta = json.load(open(os.path.join(run, "meta.json")))
    v = meta["view"]
    st = meta["states"][0]["active"][0]
    # The crop centres on the vibrating unit's middle; samples are uniform along arc (see analyze.py).
    u0, u1 = st["unit"]
    P = v["pts"]
    segs_n = len(P) if v.get("closed") else len(P) - 1
    if v.get("total"):
        step = v["total"] / segs_n
    else:
        sc = float(np.hypot(v["A"][0], v["A"][1]))
        sp = np.hypot(*(np.diff(np.array([p[:2] for p in P]), axis=0)).T) / sc
        step = float(np.median(sp[sp > 1e-6]))
    i = int(round(0.5 * (u0 + u1) / step)) % len(P)
    cx, cy = P[i][0], P[i][1]
    return int(cx - MW / 2), int(cy - MH / 2), int(cx + MW / 2), int(cy + MH / 2)


panels = []
html = ["<!doctype html><meta charset=utf-8><title>K1538 s1 page</title>",
        "<style>body{background:#222;color:#eee;font:14px sans-serif;margin:16px}img{image-rendering:pixelated;"
        "display:block}td{padding:4px;vertical-align:top}</style>",
        "<h3>K1538 stage 1: a plucked thread's outline under rp=gf (border look). Columns: master | stage 1, x4.</h3>",
        "<table>"]
for i, r in enumerate(rows):
    box = crop_box(r["ref"])
    ims = []
    for k in ("ref", "run"):
        im = Image.open(os.path.join(r[k], f"p{r['phase']}.png")).convert("RGB").crop(box)
        im = im.resize((im.width * Z, im.height * Z), Image.NEAREST)
        name = f"row{i}_{'master' if k == 'ref' else 's1'}.png"
        im.save(os.path.join(out, name))
        ims.append((name, im))
    html.append(f"<tr><td colspan=2><b>{r['label']}</b> (p{r['phase']}, crop {box}): {r['reading']}</td></tr>")
    html.append(f"<tr><td><img src='{ims[0][0]}'></td><td><img src='{ims[1][0]}'></td></tr>")
    panels.append((r, ims[0][1], ims[1][1]))
html.append("</table>")
open(os.path.join(out, "page.html"), "w", encoding="utf-8").write("\n".join(html))
# One PNG of the same page, for viewing.
W = MW * Z * 2 + 30
H = sum(MH * Z + 40 for _ in panels) + 30
pg = Image.new("RGB", (W, H), (34, 34, 34))
d = ImageDraw.Draw(pg)
d.text((10, 8), "K1538 s1: master | stage 1, x4 (rp=gf, border look)", fill=(238, 238, 238))
y = 30
for r, a, b in panels:
    d.text((10, y), f"{r['label']} p{r['phase']}: {r['reading']}"[:230], fill=(238, 238, 238))
    pg.paste(a, (10, y + 18))
    pg.paste(b, (20 + MW * Z, y + 18))
    y += MH * Z + 40
pg.save(os.path.join(out, "page.png"))
print("wrote", os.path.join(out, "page.html"), os.path.join(out, "page.png"))

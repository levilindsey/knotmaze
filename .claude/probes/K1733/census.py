# K1733 s1 census: which crossings' shadow the fix changes (m vs f), each matched to the nearest crossing of the
# still's census, with the debug build's tint classes there (d: which border code drew the shadow), and crop sheets.
#   python census.py <dir> <link> <outPrefix> [thr=6] [half=28] [zoom=4] [ids=ci,ci]
# reads <dir>/<link>_{m,f,d}.png + <link>_m.json; masks page chrome (top-right badges, bottom-left stamp).
# writes <outPrefix>_census.json and <outPrefix>_sheetN.png (rows: crossing; tiles m | f | d at x zoom).
import json, sys
from PIL import Image, ImageDraw
import numpy as np

d, link, outp = sys.argv[1], sys.argv[2], sys.argv[3]
thr = int(sys.argv[4]) if len(sys.argv) > 4 else 6
half = int(sys.argv[5]) if len(sys.argv) > 5 else 28
zoom = int(sys.argv[6]) if len(sys.argv) > 6 else 4
only = [int(x) for x in sys.argv[7].split(",")] if len(sys.argv) > 7 and sys.argv[7] else None
ld = lambda t: np.asarray(Image.open(f"{d}/{link}_{t}.png").convert("RGB")).astype(np.int16)
M, F, D = ld("m"), ld("f"), ld("d")
J = json.load(open(f"{d}/{link}_m.json"))
H, W = M.shape[:2]
mask = np.ones((H, W), bool)
mask[0:200, W - 700:W] = False   # badges + menu (DSF 2)
mask[H - 120:H, 0:900] = False   # build stamp
dif = (np.abs(M - F).max(axis=2) > thr) & mask
# debug tint classes: hue of d where d departs from m (the tint only lands on shadow pixels)
dd = (np.abs(D - M).max(axis=2) > thr) & mask
r, g, b = D[..., 0], D[..., 1], D[..., 2]
def cls(sel):
    out = {}
    R, G, B = r[sel], g[sel], b[sel]
    c = np.full(R.shape, "?", object)
    c[(G > R + 20) & (G > B + 20)] = "green"
    c[(R > B + 30) & (G > B + 30)] = "yellow"
    c[(R > G + 30) & (R > B + 30)] = "red"
    c[(R > G + 30) & (B > G + 30)] = "magenta"
    c[(B > R + 30) & (B > G + 10)] = "blue"
    c[(G > R + 30) & (B > R + 30)] = "cyan"
    for k in set(c.tolist()): out[k] = int((c == k).sum())
    return out
cen = J["census"]
pts = np.array([e["pt"] for e in cen], float) if cen else np.zeros((0, 2))
ys, xs = np.nonzero(dif)
near = np.full(len(xs), -1)
for c0 in range(0, len(xs), 20000):
    q = np.stack([xs[c0:c0 + 20000], ys[c0:c0 + 20000]], 1).astype(float)
    near[c0:c0 + 20000] = np.argmin(((q[:, None, :] - pts[None, :, :]) ** 2).sum(2), 1)
rows = {}
for k in np.unique(near):
    sx, sy = xs[near == k], ys[near == k]
    k = int(k)
    rows[k] = {"ci": k, "pt": cen[k]["pt"], "over": cen[k]["over"], "under": cen[k]["under"], "px": int(len(sx)),
               "box": [int(sx.min()), int(sy.min()), int(sx.max()), int(sy.max())]}
for e in rows.values():
    x0, y0, x1, y1 = e["box"]
    sel = np.zeros((H, W), bool); sel[max(0, y0 - 8):y1 + 9, max(0, x0 - 8):x1 + 9] = True
    e["tint"] = cls(sel & dd)
L = sorted(rows.values(), key=lambda e: -e["px"])
if only: L = [e for e in L if e["ci"] in only] + [e for e in L if e["ci"] not in only]
json.dump({"link": link, "thr": thr, "changed": len(L), "px": int(dif.sum()), "rows": L}, open(f"{outp}_census.json", "w"), indent=0)
print(f"{link}: {len(L)} crossings changed, {int(dif.sum())} px (thr {thr})")
# sheets: 6 rows x (m | f | d) per sheet, each tile the cluster box's centre +- half (at least), x zoom
per = 6
for s in range(0, len(L), per):
    part = L[s:s + per]
    tiles = []
    for e in part:
        x0, y0, x1, y1 = e["box"]
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        hh = max(half, (x1 - x0) // 2 + 6, (y1 - y0) // 2 + 6)
        hh = min(hh, 60)
        box = (cx - hh, cy - hh, cx + hh, cy + hh)
        row = [Image.fromarray(X.astype(np.uint8)).crop(box).resize((2 * half * zoom, 2 * half * zoom), Image.NEAREST) for X in (M, F, D)]
        tiles.append((e, row))
    T = 2 * half * zoom
    sheet = Image.new("RGB", (3 * T + 4 * 6, len(tiles) * (T + 22) + 6), (40, 40, 40))
    dr = ImageDraw.Draw(sheet)
    for j, (e, row) in enumerate(tiles):
        y = 6 + j * (T + 22)
        dr.text((6, y), f"{link} x{e['ci']} over {e['over']} under {e['under']} at {e['pt']}  {e['px']} px  tint {e['tint']}  (m | fix | debug)", fill=(255, 255, 255))
        for k, im in enumerate(row): sheet.paste(im, (6 + k * (T + 6), y + 16))
    sheet.save(f"{outp}_sheet{s // per + 1}.png")

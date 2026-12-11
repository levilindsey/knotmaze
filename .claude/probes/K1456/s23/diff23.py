# K1456 S23: where a quick picture's borders differ from the full look, as blobs sorted by kind.
#   python diff23.py blobs <quick.png> <full.png> [places.json] [thr=40] [out.json]
#     px whose luminance differs by more than thr (0-255), clustered on an 8 px grid (8-neighbour), each blob
#     sorted by the nearest place the frozen scene names (cap23.mjs's <link>_<tag>_places.json, device px):
#     end (a dead end's tip), junction (a junction's centre, its corners and arm tips), crossing, other (along a
#     thread: folds, nicks). Prints the counts per kind and writes the blobs to out.json.
#   python diff23.py sheet <out.png> <blobs.json> <kind> <n> <label>=<png> ...   x4 crops of the first n blobs of a kind,
#     one row per blob, one column per png (S22's quick | mine | full)
#   python diff23.py pair <out.png> <quick.png> <full.png>   whole-maze quick | full
import sys, json
import numpy as np
from PIL import Image, ImageDraw

def load(p):
    return np.asarray(Image.open(p).convert("RGB")).astype(np.int32)

def lum(a):
    return (a[..., 0] * 299 + a[..., 1] * 587 + a[..., 2] * 114) // 1000

def blobs(q, f, places=None, thr=40, out=None):
    A, B = load(q), load(f)
    m = np.abs(lum(A) - lum(B)) > thr
    H, W = m.shape
    G = 8
    gh, gw = (H + G - 1) // G, (W + G - 1) // G
    pad = np.zeros((gh * G, gw * G), bool); pad[:H, :W] = m
    cnt = pad.reshape(gh, G, gw, G).sum(axis=(1, 3))
    cell = cnt >= 3
    lab = -np.ones((gh, gw), int); n = 0; bl = []
    for y in range(gh):
        for x in range(gw):
            if not cell[y, x] or lab[y, x] >= 0: continue
            st = [(y, x)]; lab[y, x] = n; cs = []
            while st:
                cy, cx = st.pop(); cs.append((cy, cx))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        yy, xx = cy + dy, cx + dx
                        if 0 <= yy < gh and 0 <= xx < gw and cell[yy, xx] and lab[yy, xx] < 0:
                            lab[yy, xx] = n; st.append((yy, xx))
            ys = [c[0] for c in cs]; xs = [c[1] for c in cs]; px = int(sum(cnt[c] for c in cs))
            wy = sum(cnt[c] * (c[0] * G + G / 2) for c in cs) / px; wx = sum(cnt[c] * (c[1] * G + G / 2) for c in cs) / px
            bl.append({"id": n, "cx": round(wx), "cy": round(wy), "px": px,
                       "box": [min(xs) * G, min(ys) * G, (max(xs) + 1) * G, (max(ys) + 1) * G]})
            n += 1
    P = json.load(open(places)) if places else None
    for b in bl:
        b["kind"] = "other"
        if not P: continue
        r = P["pois"][0]["r"] if P.get("pois") else 30
        best = (1e9, "other", "")
        for p in P["pois"]:
            d = np.hypot(p["at"][0] - b["cx"], p["at"][1] - b["cy"])
            k = "end" if p["name"].startswith("t") else "junction"
            if d < best[0]: best = (d, k, p["name"])
        for i, c in enumerate(P.get("crossings", [])):
            d = np.hypot(c[0] - b["cx"], c[1] - b["cy"])
            if d < best[0]: best = (d, "crossing", f"x{i}")
        if best[0] < 1.6 * r: b["kind"], b["near"], b["dist"] = best[1], best[2], round(float(best[0]))
    bl.sort(key=lambda b: -b["px"])
    kinds = {}
    for b in bl: kinds[b["kind"]] = kinds.get(b["kind"], 0) + 1
    print(f"{q}: {int(m.sum())} px differ (lum > {thr}); {len(bl)} blobs; by kind {kinds}")
    for b in bl[:12]: print(f"  {b['kind']:9s} {b.get('near', ''):5s} at {b['cx']},{b['cy']} {b['px']} px")
    if out: json.dump(bl, open(out, "w"), indent=0)
    return bl

def label(d, x, y, t):
    d.rectangle([x, y, x + 7 * len(t) + 10, y + 18], fill=(0, 0, 0)); d.text((x + 5, y + 3), t, fill=(255, 255, 255))

def sheet(out, bjson, kind, n, cols, half=40, scale=4):
    bl = [b for b in json.load(open(bjson)) if b["kind"] == kind][:n]
    ims = [(lb, Image.open(p).convert("RGB")) for lb, p in cols]
    S = 2 * half * scale
    O = Image.new("RGB", (len(ims) * (S + 6), max(1, len(bl)) * (S + 6)), (255, 0, 255)); d = ImageDraw.Draw(O)
    for r, b in enumerate(bl):
        box = (b["cx"] - half, b["cy"] - half, b["cx"] + half, b["cy"] + half)
        for c, (lb, im) in enumerate(ims):
            O.paste(im.crop(box).resize((S, S), Image.NEAREST), (c * (S + 6), r * (S + 6)))
            label(d, c * (S + 6), r * (S + 6), f"{lb} {kind} {b.get('near', '')} @{b['cx']},{b['cy']}")
    O.save(out); print(f"{out}: {len(bl)} {kind} rows")

def pair(out, q, f):
    A, B = Image.open(q).convert("RGB"), Image.open(f).convert("RGB")
    O = Image.new("RGB", (A.width + 8 + B.width, max(A.height, B.height)), (255, 0, 255))
    O.paste(A, (0, 0)); O.paste(B, (A.width + 8, 0)); d = ImageDraw.Draw(O)
    label(d, 0, 0, "quick (held)"); label(d, A.width + 8, 0, "full look"); O.save(out)

cmd = sys.argv[1]
if cmd == "blobs":
    a = sys.argv[2:]
    blobs(a[0], a[1], a[2] if len(a) > 2 and a[2] != "-" else None, int(a[3]) if len(a) > 3 else 40, a[4] if len(a) > 4 else None)
elif cmd == "sheet":
    out, bj, kind, n = sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5])
    sheet(out, bj, kind, n, [tuple(s.split("=", 1)) for s in sys.argv[6:]])
elif cmd == "pair":
    pair(*sys.argv[2:5])

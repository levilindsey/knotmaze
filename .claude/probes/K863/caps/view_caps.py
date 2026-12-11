"""K931 s1: per-letter x4 views of the traced capitals over the font (the eye check).

Usage: python -I -B view_caps.py <font.ttf> <frames.json> <out_dir> [letters]
One PNG per letter, view_<X>.png: the wght-100 outline in light grey, the traced strokes (black, stroke N in pen
order, nodes as dots, cusps as red rings), the entry leads (orange from below, cyan from above) and the exit frame
(purple). Scale: 4 px per template u (0.96 px per font unit).
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
import capslib as C  # noqa: E402

PX = 4.0 * C.U   # px per fu


def lab_font(sz):
    for f in (r"C:\Windows\Fonts\arialbd.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def poly_c(c, n=120):
    t = np.linspace(0.0, 1.0, n)
    return np.stack([sum(ci[d] * t ** i for i, ci in enumerate(c)) for d in (0, 1)], 1)


def nonzero_mask(polys, tp, W, H):
    """The outline filled by the nonzero rule: each contour adds its winding sign (counters stay empty)."""
    acc = np.zeros((H, W), np.int16)
    for p in polys:
        p = np.asarray(p, float)
        a = 0.5 * float(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]))
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).polygon(tp(p), fill=1)
        acc += (1 if a > 0 else -1) * np.asarray(m, np.int16)
    return Image.fromarray(((acc != 0) * 255).astype(np.uint8))


def render(font, X, rec, F, scale=PX, pad=110):
    sk = C.Skel(font, X)
    polys = sk.polys_cap + sk.polys_conn
    allp = np.concatenate(polys)
    leads = []
    for m in ("below", "above"):
        e = rec["entry"]["modes"].get(m, {})
        if "coeffs" in e:
            leads.append((m, poly_c([np.asarray(v) for v in e["coeffs"]])))
    pts = [allp] + [L for _, L in leads]
    allq = np.concatenate(pts)
    x0, y0 = allq.min(0) - pad / scale
    x1, y1 = allq.max(0) + pad / scale
    W, H = int((x1 - x0) * scale), int((y1 - y0) * scale)

    def tp(p):
        p = np.asarray(p, float)
        return [(float((q[0] - x0) * scale), float((y1 - q[1]) * scale)) for q in p.reshape(-1, 2)]

    img = Image.new("RGB", (W, H), "white")
    ink = nonzero_mask(polys, tp, W, H)
    img.paste(Image.new("RGB", (W, H), (214, 214, 214)), (0, 0), ink)
    dr = ImageDraw.Draw(img)
    for yy, col in ((0, (37, 99, 235)), (500, (22, 163, 74)), (C.CAP_TOP_FU, (156, 163, 175))):
        a = tp([[x0, yy]])[0]
        dr.line([(0, a[1]), (W, a[1])], fill=col, width=1)
    for m, L in leads:
        dr.line(tp(L), fill=(234, 88, 12) if m == "below" else (8, 145, 178), width=3)
    for si, s in enumerate(rec["strokes"]):
        bz = [[np.asarray(p) for p in b] for b in s["bz"]]
        P = C.sample_path(bz, 40)[0]
        dr.line(tp(P), fill=(0, 0, 0), width=3)
        for j, b in enumerate(bz):
            q = tp([b[0]])[0]
            cusp = j > 0 and s["types"][j] == "c"
            r = 9 if cusp else 4
            dr.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], outline=(220, 38, 38) if cusp else (0, 0, 0),
                       fill=None if cusp else (59, 130, 246), width=2)
        q = tp([bz[0][0]])[0]
        dr.text((q[0] + 8, q[1] - 26), f"s{si + 1}", fill=(0, 0, 0), font=F)
        q = tp([bz[-1][3]])[0]
        dr.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=(0, 0, 0))
    if rec.get("exit"):
        e = rec["exit"]
        P, T = np.asarray(e["P"]), np.asarray(e["T"])
        dr.line(tp(np.stack([P, P + T * 60])), fill=(124, 58, 237), width=4)
    dr.text((10, 6), f"{X}  ({sk.cap['name']}{'+' + sk.conn['name'] if sk.conn else ''})", fill=(0, 0, 0), font=F)
    return img


def main():
    font = C.Font(sys.argv[1])
    rec = json.load(open(sys.argv[2], encoding="utf-8"))["letters"]
    out = sys.argv[3]
    os.makedirs(out, exist_ok=True)
    letters = sys.argv[4] if len(sys.argv) > 4 else "".join(rec)
    F = lab_font(22)
    for X in letters:
        if X in rec:
            render(font, X, rec[X], F).save(os.path.join(out, f"view_{X}.png"))


if __name__ == "__main__":
    main()

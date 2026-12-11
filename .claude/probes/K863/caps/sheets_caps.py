"""K931 s1: review sheets for the traced capitals.

Usage: python -I -B sheets_caps.py <font.ttf> <frames.json> <out_dir>
  caps_<n>.png   six capitals per sheet (3 x 2), ~1200 px wide: the font's wght-100 outline in light grey, the
                 traced strokes in black (stroke numbers at their starts, cusps ringed in red), the entry leads
                 that fit (orange from below, cyan from above), the exit frame (purple).
  words_<n>.png  three words per sheet: each joining capital followed by three lowercase letters, drawn with the
                 real join (words_caps.py): bodies black, the capital's join red, the build's own joins grey.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
import capslib as C  # noqa: E402

W_SHEET = 1200


def lab_font(sz, bold=True):
    for f in ((r"C:\Windows\Fonts\arialbd.ttf",) if bold else ()) + (r"C:\Windows\Fonts\arial.ttf",):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def poly_c(c, n=160):
    t = np.linspace(0.0, 1.0, n)
    return np.stack([sum(np.asarray(ci)[d] * t ** i for i, ci in enumerate(c)) for d in (0, 1)], 1)


def nonzero_fill(img, polys, tp, col):
    W, H = img.size
    acc = np.zeros((H, W), np.int16)
    for p in polys:
        p = np.asarray(p, float)
        a = 0.5 * float(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]))
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).polygon(tp(p), fill=1)
        acc += (1 if a > 0 else -1) * np.asarray(m, np.int16)
    img.paste(Image.new("RGB", (W, H), col), (0, 0), Image.fromarray(((acc != 0) * 255).astype(np.uint8)))


def cap_cell(font, X, rec, cw, ch, F, Fs):
    sk = C.Skel(font, X)
    polys = sk.polys_cap + sk.polys_conn
    leads = [(m, poly_c(rec["entry"]["modes"][m]["coeffs"])) for m in ("below", "above")
             if rec["entry"]["modes"][m]["kind"] != "none"]
    x0, x1, y0, y1 = -350.0, 1850.0, -560.0, 1260.0
    sc = min((cw - 10) / (x1 - x0), (ch - 40) / (y1 - y0))
    allp = np.concatenate(polys + [L for _, L in leads])
    cx = 0.5 * (allp[:, 0].min() + allp[:, 0].max())
    ox = cw / 2 - cx * sc
    oy = 36 + y1 * sc

    def tp(p):
        p = np.asarray(p, float).reshape(-1, 2)
        return [(float(ox + q[0] * sc), float(oy - q[1] * sc)) for q in p]

    img = Image.new("RGB", (cw, ch), "white")
    dr = ImageDraw.Draw(img)
    for yy, col in ((0, (147, 197, 253)), (500, (134, 239, 172)), (C.CAP_TOP_FU, (209, 213, 219))):
        y = oy - yy * sc
        dr.line([(0, y), (cw, y)], fill=col, width=1)
    nonzero_fill(img, polys, tp, (222, 222, 222))
    dr = ImageDraw.Draw(img)
    for m, L in leads:
        dr.line(tp(L), fill=(234, 88, 12) if m == "below" else (8, 145, 178), width=2)
    for si, s in enumerate(rec["strokes"]):
        bz = [[np.asarray(p) for p in b] for b in s["bz"]]
        P = C.sample_path(bz, 30)[0]
        dr.line(tp(P), fill=(0, 0, 0), width=3)
        for j, b in enumerate(bz):
            if j > 0 and s["types"][j] == "c":
                q = tp([b[0]])[0]
                dr.ellipse([q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6], outline=(220, 38, 38), width=2)
        q = tp([bz[0][0]])[0]
        dr.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=(37, 99, 235))
        dr.text((q[0] + 6, q[1] - 20), str(si + 1), fill=(37, 99, 235), font=Fs)
    if rec.get("exit"):
        e = rec["exit"]
        P, Tt = np.asarray(e["P"]), np.asarray(e["T"])
        dr.line(tp(np.stack([P, P + Tt * 90])), fill=(124, 58, 237), width=4)
    modes = " ".join(f"{m[0].upper()}:{rec['entry']['modes'][m]['kind']}" for m in ("below", "above"))
    ex = f"exit {rec['exit']['cls']}" if rec.get("exit") else "no join"
    dr.text((8, 4), X, fill=(0, 0, 0), font=F)
    dr.text((44, 10), f"{len(rec['strokes'])} stroke{'s' if len(rec['strokes']) > 1 else ''}, {ex}, entry {modes}",
            fill=(75, 85, 99), font=Fs)
    return img


def word_row(font, X, rec, cw, ch, F, Fs, WC):
    w = WC.build(font, X, rec, C)
    pts = np.concatenate([np.concatenate(w["polys"])] + w["cap"] + w["lower"])
    x0, x1 = pts[:, 0].min() - 60, pts[:, 0].max() + 60
    y0, y1 = -560.0, 1260.0
    sc = min(cw / (x1 - x0), (ch - 30) / (y1 - y0))
    ox = (cw - (x1 - x0) * sc) / 2 - x0 * sc
    oy = 30 + y1 * sc

    def tp(p):
        p = np.asarray(p, float).reshape(-1, 2)
        return [(float(ox + q[0] * sc), float(oy - q[1] * sc)) for q in p]

    img = Image.new("RGB", (cw, ch), "white")
    dr = ImageDraw.Draw(img)
    for yy, col in ((0, (147, 197, 253)), (500, (134, 239, 172)), (C.CAP_TOP_FU, (209, 213, 219))):
        y = oy - yy * sc
        dr.line([(0, y), (cw, y)], fill=col, width=1)
    nonzero_fill(img, w["polys"], tp, (222, 222, 222))
    dr = ImageDraw.Draw(img)
    for J in w["joins"]:
        dr.line(tp(J), fill=(107, 114, 128), width=3)
    for S in w["cap"] + w["lower"]:
        dr.line(tp(S), fill=(0, 0, 0), width=3)
    dr.line(tp(w["cap_join"]["P"]), fill=(220, 38, 38), width=3)
    dr.text((8, 2), f"{w['word']}", fill=(0, 0, 0), font=F)
    dr.text((90, 8), f"(rest built after stand-in '{w['stand']}', moved {w['dx']:.0f} fu; red = the capital's join, "
                     f"one join rule)", fill=(75, 85, 99), font=Fs)
    return img, w


def main():
    font = C.Font(sys.argv[1])
    rec = json.load(open(sys.argv[2], encoding="utf-8"))["letters"]
    out = sys.argv[3]
    os.makedirs(out, exist_ok=True)
    F, Fs = lab_font(30), lab_font(17, bold=False)
    cw, ch = W_SHEET // 3, 470
    caps = [X for X in C.CAPS if X in rec]
    for n, k in enumerate(range(0, len(caps), 6)):
        grp = caps[k:k + 6]
        sheet = Image.new("RGB", (W_SHEET, ch * 2), "white")
        for j, X in enumerate(grp):
            sheet.paste(cap_cell(font, X, rec[X], cw, ch, F, Fs), ((j % 3) * cw, (j // 3) * ch))
        d = ImageDraw.Draw(sheet)
        for j in range(1, 3):
            d.line([(j * cw, 0), (j * cw, 2 * ch)], fill=(229, 231, 235), width=1)
        d.line([(0, ch), (W_SHEET, ch)], fill=(229, 231, 235), width=1)
        sheet.save(os.path.join(out, f"caps_{n + 1}.png"))
    if "--no-words" in sys.argv:
        return
    import words_caps as WC
    joiners = [X for X in caps if rec[X].get("exit")]
    rh = 420
    info = {}
    for n, k in enumerate(range(0, len(joiners), 3)):
        grp = joiners[k:k + 3]
        sheet = Image.new("RGB", (W_SHEET, rh * len(grp)), "white")
        for j, X in enumerate(grp):
            img, w = word_row(font, X, rec[X], W_SHEET, rh, F, Fs, WC)
            sheet.paste(img, (0, j * rh))
            info[X] = dict(word=w["word"], stand=w["stand"], dx=w["dx"], prm=w["cap_join"]["prm"],
                           cost=w["cap_join"]["cost"])
        sheet.save(os.path.join(out, f"words_{n + 1}.png"))
    with open(os.path.join(out, "words.json"), "w", encoding="utf-8") as f:
        json.dump(info, f, indent=1, default=float)


if __name__ == "__main__":
    main()

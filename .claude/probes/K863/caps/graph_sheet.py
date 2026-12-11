"""K931 s1: skeleton-graph contact sheets for writing the capitals' pen routes.

Usage: python -I -B graph_sheet.py <font.ttf> <out_dir> [letters]
Writes graph_<letters>.png (two letters per sheet) and graph.txt (nodes and edges in glyph fu).
Nodes N# (end / junction / loop), edges e# with their pixel length (fu) and midpoint (fu): a route names
the nodes and edge midpoints it passes, in pen order.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
import capslib as C  # noqa: E402
from k863lib import build_graph  # noqa: E402

COLS = [(220, 38, 38), (37, 99, 235), (22, 163, 74), (217, 119, 6), (147, 51, 234), (8, 145, 178),
        (219, 39, 119), (101, 163, 13), (234, 88, 12), (79, 70, 229)]


def lab_font(sz):
    for f in (r"C:\Windows\Fonts\arialbd.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def letter_graph(font, X):
    sk = C.Skel(font, X)
    nodes, edges = build_graph(sk.sk)
    for n in nodes:
        r, c = n["rc"]
        n["fu"] = sk.R.to_fu(np.array([c, r], float))
    for e in edges:
        rc = e["rc"]
        e["fu"] = sk.R.to_fu(np.stack([rc[:, 1], rc[:, 0]], -1))
        d = np.linalg.norm(np.diff(e["fu"], axis=0), axis=1)
        e["len"] = float(d.sum())
        s = np.concatenate([[0], np.cumsum(d)])
        e["mid"] = e["fu"][int(np.searchsorted(s, s[-1] / 2))]
        e["q1"] = e["fu"][int(np.searchsorted(s, s[-1] / 4))]
        e["q3"] = e["fu"][int(np.searchsorted(s, 3 * s[-1] / 4))]
    return sk, nodes, edges


def draw_cell(font, X, cw, ch, F, Fs):
    sk, nodes, edges = letter_graph(font, X)
    polys = sk.polys_cap + sk.polys_conn
    allp = np.concatenate(polys)
    x0, y0 = allp.min(0) - 40
    x1, y1 = allp.max(0) + 40
    sc = min((cw - 60) / (x1 - x0), (ch - 60) / (y1 - y0))
    ox, oy = 50, 30

    def tp(p):
        p = np.asarray(p, float)
        return np.stack([ox + (p[..., 0] - x0) * sc, oy + (y1 - p[..., 1]) * sc], -1)

    img = Image.new("RGB", (cw, ch), "white")
    dr = ImageDraw.Draw(img)
    # grid every 100 fu, labels every 200
    for gx in range(int(np.floor(x0 / 100)) * 100, int(x1) + 1, 100):
        a, b = tp([gx, y0]), tp([gx, y1])
        dr.line([tuple(a), tuple(b)], fill=(225, 225, 225) if gx % 200 else (200, 200, 200), width=1)
        if gx % 200 == 0:
            dr.text((a[0] + 2, ch - 22), str(gx), fill=(120, 120, 120), font=Fs)
    for gy in range(int(np.floor(y0 / 100)) * 100, int(y1) + 1, 100):
        a, b = tp([x0, gy]), tp([x1, gy])
        col = (120, 160, 230) if gy == 0 else ((225, 225, 225) if gy % 200 else (200, 200, 200))
        dr.line([tuple(a), tuple(b)], fill=col, width=1)
        if gy % 200 == 0:
            dr.text((4, a[1] - 7), str(gy), fill=(120, 120, 120), font=Fs)
    # ink, light
    ink = Image.new("L", (cw, ch), 0)
    di = ImageDraw.Draw(ink)
    for p in polys:
        di.polygon([tuple(v) for v in tp(p)], fill=255)
    grey = Image.new("RGB", (cw, ch), (205, 205, 205))
    img.paste(grey, (0, 0), ink.point(lambda v: 120 if v else 0))
    dr = ImageDraw.Draw(img)
    for i, e in enumerate(edges):
        col = COLS[i % len(COLS)]
        dr.line([tuple(v) for v in tp(e["fu"])], fill=col, width=3)
    for i, e in enumerate(edges):
        col = COLS[i % len(COLS)]
        m = tp(e["mid"])
        dr.text((m[0] + 4, m[1] - 8), f"e{i}", fill=col, font=Fs)
    for i, n in enumerate(nodes):
        p = tp(n["fu"])
        col = (0, 0, 0) if n["kind"] == "junction" else (200, 0, 0)
        dr.ellipse([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], fill=col)
        dr.text((p[0] + 6, p[1] + 2), f"N{i}", fill=col, font=Fs)
    nm = sk.cap["name"] + ("+" + sk.conn["name"] if sk.conn else "")
    dr.text((8, 4), f"{X}  {nm}", fill=(0, 0, 0), font=F)
    lines = [f"== {X} {nm} adv={sk.cap['adv']:.0f} conn_x={(sk.conn['x'] if sk.conn else 0):.0f}"]
    for i, n in enumerate(nodes):
        lines.append(f"  N{i} {n['kind'][0]} ({n['fu'][0]:.0f},{n['fu'][1]:.0f}) deg{n['deg']}")
    for i, e in enumerate(edges):
        lines.append(f"  e{i} N{e['a']}-N{e['b']} len{e['len']:.0f} mid({e['mid'][0]:.0f},{e['mid'][1]:.0f}) q1({e['q1'][0]:.0f},{e['q1'][1]:.0f}) q3({e['q3'][0]:.0f},{e['q3'][1]:.0f})")
    return img, lines


def main():
    font = C.Font(sys.argv[1])
    out = sys.argv[2]
    letters = sys.argv[3] if len(sys.argv) > 3 else C.CAPS
    os.makedirs(out, exist_ok=True)
    F, Fs = lab_font(22), lab_font(15)
    cw, ch = 640, 720
    txt = []
    for k in range(0, len(letters), 2):
        grp = letters[k:k + 2]
        sheet = Image.new("RGB", (cw * len(grp), ch), "white")
        for j, X in enumerate(grp):
            img, lines = draw_cell(font, X, cw, ch, F, Fs)
            sheet.paste(img, (j * cw, 0))
            txt += lines
        sheet.save(os.path.join(out, f"graph_{grp}.png"))
    with open(os.path.join(out, "graph.txt"), "a" if len(sys.argv) > 3 else "w", encoding="utf-8") as f:
        f.write("\n".join(txt) + "\n")


if __name__ == "__main__":
    main()

"""K931 s1: survey Playwrite US Trad's capitals. Usage: python -I survey_caps.py <font.ttf> <out.txt>

For each capital X: HarfBuzz-shape "Xnn" (word-initial, the in-word context a capital takes) at wght 100,
list the glyphs, and decide from the ink whether X joins the n (the capital's ink, any connector glyph
after it and the n's ink form one connected component). Also prints the font's vertical metrics.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import ndimage
from k863lib import Font, Raster

font = Font(sys.argv[1])
out = open(sys.argv[2], "w", encoding="utf-8")
os2 = font.tt["OS/2"]
hhea = font.tt["hhea"]
out.write(f"upm {font.tt['head'].unitsPerEm} capHeight {os2.sCapHeight} xHeight {os2.sxHeight} "
          f"asc {hhea.ascent} desc {hhea.descent}\n")
W = 100
for X in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
    sh = font.shape(X + "nn", W)
    names = [g["name"] for g in sh]
    placed = []
    for g in sh:
        placed.append([p + np.array([g["x"], g["y"]]) for p in font.polys(g["name"], W)])
    R = Raster([p for p in placed if p], S=1.0, pad=8)
    lab, n = ndimage.label(R.ink, structure=np.ones((3, 3)))
    # component of the capital (glyph 0) and of the first n (first glyph named n*)
    def comps(i):
        m = R.fill(placed[i]) if placed[i] else np.zeros_like(R.ink)
        return set(np.unique(lab[m & R.ink])) - {0}
    ni = next(i for i, g in enumerate(sh) if g["cluster"] == 1 and not g["name"].startswith("cnct"))
    joined = bool(comps(0) & comps(ni))
    bb = np.concatenate(placed[0])
    out.write(f"{X}: joins_n={joined} glyphs={names} capbbox x[{bb[:,0].min():.0f},{bb[:,0].max():.0f}] "
              f"y[{bb[:,1].min():.0f},{bb[:,1].max():.0f}] adv={sh[0]['adv']}\n")
    # isolated form too
    iso = font.shape(X, W)
    out.write(f"   isolated={[g['name'] for g in iso]}\n")
out.close()

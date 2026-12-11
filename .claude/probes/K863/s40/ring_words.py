r"""K863 s40 / K1780: circle every join that changed between two word sheets (sheet_s40.py outputs, same words).
python ring_words.py <before.svg> <after.svg> <out dir> [--col-x 1520]
A join changed when its <path> differs between the two sheets (same element order). Writes <out>\ringed_before.svg and
<out>\ringed_after.svg (a magenta ring around each changed join), <out>\changed_joins.json (crop boxes for crops.py: one
"word before" and one "word after" box per changed join, svg set per box) and, after exporting both ringed sheets with
Inkscape, <out>\words_ringed.png: the before sheet (font | before) with the after sheet's build column (x >= col-x) beside it."""
import json
import os
import re
import subprocess
import sys

from PIL import Image

INK = r"C:\Program Files\Inkscape\bin\inkscape.exe"
a = sys.argv[1:]
COLX = float(a[a.index("--col-x") + 1]) if "--col-x" in a else 1520.0
bsv, asv, out = a[0], a[1], a[2]
os.makedirs(out, exist_ok=True)
A, B = open(bsv, encoding="utf-8").read(), open(asv, encoding="utf-8").read()
pa, pb = re.findall(r"<path [^>]*>", A), re.findall(r"<path [^>]*>", B)
assert len(pa) == len(pb), (len(pa), len(pb))
rows = [(float(y), t) for y, t in re.findall(r'<text x="30.0" y="([\d.]+)"[^>]*fill="#222">([^<]+)</text>', B)]


def pts(p):
    d = re.search(r'd="([^"]+)"', p).group(1)
    v = [float(x) for x in re.findall(r"-?\d+\.?\d*", d)]
    return list(zip(v[0::2], v[1::2]))


rings, boxes = [], []
for x, y in zip(pa, pb):
    if x == y:
        continue
    P = pts(x) + pts(y)
    x0, x1 = min(p[0] for p in P), max(p[0] for p in P)
    y0, y1 = min(p[1] for p in P), max(p[1] for p in P)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    word = min(rows, key=lambda r: abs(r[0] - cy))[1] if rows else "?"
    rings.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{(x1 - x0) / 2 + 14:.1f}" ry="{(y1 - y0) / 2 + 14:.1f}" '
                 f'fill="none" stroke="#d000c8" stroke-width="3"/>')
    bx = [round(x0 - 20, 1), round(y0 - 20, 1), round(x1 + 20, 1), round(y1 + 20, 1)]
    k = sum(b["name"].startswith(word + " ") for b in boxes) // 2 + 1
    for tag, sv in (("before", os.path.join(out, "ringed_before.svg")), ("after", os.path.join(out, "ringed_after.svg"))):
        boxes.append(dict(name=f"{word} #{k} {tag}", box=bx, marks=[], svg=sv))
for src, txt in (("before", A), ("after", B)):
    open(os.path.join(out, f"ringed_{src}.svg"), "w", encoding="utf-8").write(txt.replace("</svg>", "\n".join(rings) + "\n</svg>"))
json.dump(boxes, open(os.path.join(out, "changed_joins.json"), "w"), indent=1)
print(len(rings), "changed joins:", ", ".join(b["name"].rsplit(" ", 1)[0] for b in boxes[0::2]))
for src in ("before", "after"):
    sv = os.path.join(out, f"ringed_{src}.svg")
    subprocess.run([INK, sv, "--export-type=png", "--export-dpi=96", "--export-background=white",
                    "--export-filename=" + sv[:-4] + ".png"], capture_output=True, timeout=600)
ib, ia = Image.open(os.path.join(out, "ringed_before.png")), Image.open(os.path.join(out, "ringed_after.png"))
c = int(COLX * ib.width / float(re.search(r'viewBox="0 0 ([\d.]+)', A).group(1)))
sheet = Image.new("RGB", (ib.width + ia.width - c, max(ib.height, ia.height)), "white")
sheet.paste(ib, (0, 0))
sheet.paste(ia.crop((c, 0, ia.width, ia.height)), (ib.width, 0))
sheet.save(os.path.join(out, "words_ringed.png"), optimize=True)
print(os.path.join(out, "words_ringed.png"), sheet.size)

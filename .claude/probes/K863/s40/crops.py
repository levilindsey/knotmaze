r"""K863 s40: x-N crops of a template SVG (one Inkscape process, --actions), composed into one labelled PNG with PIL.
  python crops.py <svg> <boxes.json> <out.png> [--dpi 576] [--cols 4] [--marks]   (kit venv)
boxes.json: [{"name": "n in", "box": [x0, y0, x1, y1], "marks": [[x, y], ...], "note": "..."}, ...]
(template units; marks = magenta rings at those points; several SVGs: "svg": path per box overrides <svg>)."""
import json
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

INK = r"C:\Program Files\Inkscape\bin\inkscape.exe"


def main():
    a = sys.argv[1:]
    svg, boxes_p, out = a[0], a[1], a[2]
    dpi, cols = 576.0, 4
    if "--dpi" in a:
        dpi = float(a[a.index("--dpi") + 1])
    if "--cols" in a:
        cols = int(a[a.index("--cols") + 1])
    boxes = json.load(open(boxes_p, encoding="utf-8"))
    tmp = tempfile.mkdtemp(prefix="s40crops_")
    by_svg = {}
    for i, b in enumerate(boxes):
        b["png"] = os.path.join(tmp, f"c{i:03d}.png")
        by_svg.setdefault(b.get("svg", svg), []).append(b)
    for sv, bs in by_svg.items():
        acts = []
        for b in bs:
            x0, y0, x1, y1 = b["box"]
            acts.append(f"export-area:{x0}:{y0}:{x1}:{y1};export-dpi:{dpi};export-background:white;"
                        f"export-background-opacity:1;export-filename:{b['png']};export-do")
        # chunks of 60: one --actions string per process stays under Windows' 32k command-line limit
        for c in range(0, len(acts), 60):
            subprocess.run([INK, sv, "--actions=" + ";".join(acts[c:c + 60])], capture_output=True, timeout=600)
    sc = dpi / 96.0
    try:
        font = ImageFont.truetype("arial.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
    ims = []
    for b in boxes:
        im = Image.open(b["png"]).convert("RGB")
        dr = ImageDraw.Draw(im)
        x0, y0 = b["box"][0], b["box"][1]
        for m in b.get("marks", []):
            cx, cy = (m[0] - x0) * sc, (m[1] - y0) * sc
            r = 22
            dr.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(220, 0, 200), width=4)
        ims.append((b, im))
    lab = lambda b: b["name"] + ("  " + b["note"] if b.get("note") else "")  # noqa: E731
    # a column is at least as wide as its longest label, so labels never run into the next tile
    W = max(max(im.width for _, im in ims), int(max(font.getlength(lab(b)) for b, _ in ims)) + 8)
    H = max(im.height for _, im in ims) + 34
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (W + 10) + 10, rows * (H + 10) + 10), "white")
    d = ImageDraw.Draw(sheet)
    for i, (b, im) in enumerate(ims):
        r, c = divmod(i, cols)
        x, y = 10 + c * (W + 10), 10 + r * (H + 10)
        d.text((x, y), lab(b), fill="black", font=font)
        sheet.paste(im, (x, y + 30))
        d.rectangle([x - 1, y + 29, x + im.width, y + 30 + im.height], outline=(200, 200, 200))
    sheet.save(out, optimize=True)
    print(out, sheet.size)


if __name__ == "__main__":
    main()

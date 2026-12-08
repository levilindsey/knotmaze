# K1646 s1: the candidates' page: per row capture crop, master mirror and candidate mirror, x3 and x8 (mirror = eval.ts)
#   python pagek.py   (writes out/page/index.html + pngs; rows below)
import os, base64, io
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, "out", "page"); os.makedirs(O, exist_ok=True)
FULL = (0, 0, 3200, 1800)
ROWS = [  # label, maze, class, cx, cy, half, (before bin, geom), (after bin, geom)
  ("Spike A_4 (1838,661): v5 mitre limit (eval.ts foldCap, not landed)", "A_4", "named mark: gone", 1839, 662, 18, ("out/v/A_4_base.bin", FULL), ("out/v/A_4_cap.bin", FULL)),
  ("A_3 (1899,1370): v5 rounds a clean V's point", "A_3", "MISS", 1899, 1372, 18, ("out/v/A_3_base.bin", FULL), ("out/v/A_3_cap.bin", FULL)),
  ("A_3 (1699,232): v5 rounds a clean V's point", "A_3", "MISS", 1697, 230, 18, ("out/v/A_3_base.bin", FULL), ("out/v/A_3_cap.bin", FULL)),
  ("Specks A_3 (875,614): retry corner k249 dropped (tables.ts kfeet v2, not landed)", "A_3", "named mark: replaced by a small triangle eye", 866, 612, 26, ("out/v/kf_j73_b.bin", (836, 582, 60, 60)), ("out/v/kf_j73_c.bin", (836, 582, 60, 60))),
  ("A_4 j25 (910,1555): kfeet v2 drops a clean round", "A_4", "MISS", 910, 1555, 30, ("out/v/kf_j25_b.bin", (870, 1515, 80, 80)), ("out/v/kf_j25_c.bin", (870, 1515, 80, 80))),
  ("A_4 j130 (1729,522): kfeet v2 drops a clean round", "A_4", "MISS", 1729, 515, 30, ("out/v/kf_j130_b.bin", (1690, 482, 80, 80)), ("out/v/kf_j130_c.bin", (1690, 482, 80, 80))),
  ("Ring A_6 (2153,676): corners k192+k195 dropped (DROPK probe only)", "A_6", "named mark: stays, notched (MISS)", 2153, 676, 26, ("out/v/r_b.bin", (2113, 636, 80, 80)), ("out/v/r_192_195.bin", (2113, 636, 80, 80))),
]
def crop_bin(path, g, cx, cy, hf):
    x0, y0, w, h = g; a = np.fromfile(os.path.join(D, path), dtype=np.float32).reshape(h, w)
    out = np.zeros((2 * hf, 2 * hf), np.float32)
    for yy in range(2 * hf):
        for xx in range(2 * hf):
            X = cx - hf + xx - x0; Y = cy - hf + yy - y0
            if 0 <= X < w and 0 <= Y < h: out[yy, xx] = a[Y, X]
    g8 = (245 - out * 140).clip(0, 255).astype(np.uint8)
    return Image.fromarray(np.stack([g8, g8, g8], -1))
def png(im, s):
    b = io.BytesIO(); im.resize((im.width * s, im.height * s), Image.NEAREST).save(b, "PNG")
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
html = ["<!doctype html><meta charset=utf-8><title>K1646 s1 candidates</title><style>body{font:14px system-ui;background:#fff;color:#111;margin:16px}td{vertical-align:top;padding:4px}img{image-rendering:pixelated;border:1px solid #ccc}.m{color:#b00;font-weight:bold}</style>",
        "<h1>K1646 s1: candidates tried (none landed)</h1><p>Columns: GPU capture (master bb270a0c5, scale 2), master mirror, candidate mirror; x3 then x8. Mirror = the CPU evaluator (eval.ts) over the capture's scene, not a GPU capture.</p><table>"]
for (lab, m, cls, cx, cy, hf, (bb, bg), (ab, ag)) in ROWS:
    cap = Image.open(os.path.join(D, "out", "m0", m, "gf_b2.png")).convert("RGB").crop((cx - hf, cy - hf, cx + hf, cy + hf))
    ims = [cap, crop_bin(bb, bg, cx, cy, hf), crop_bin(ab, ag, cx, cy, hf)]
    c = "m" if "MISS" in cls else ""
    html.append(f"<tr><td colspan=3><b>{lab}</b> - <span class={c}>{cls}</span></td></tr><tr>")
    for s in (3, 8):
        html.append("<td>" + " ".join(f"<img src='{png(i, s)}'>" for i in ims) + f"<br>x{s}: capture | master | candidate</td>")
    html.append("</tr>")
html.append("</table>")
rows3 = []
for (lab, m, cls, cx, cy, hf, (bb, bg), (ab, ag)) in ROWS:
    cap = Image.open(os.path.join(D, "out", "m0", m, "gf_b2.png")).convert("RGB").crop((cx - hf, cy - hf, cx + hf, cy + hf))
    ims = [i.resize((i.width * 4, i.height * 4), Image.NEAREST) for i in (cap, crop_bin(bb, bg, cx, cy, hf), crop_bin(ab, ag, cx, cy, hf))]
    r = Image.new("RGB", (sum(i.width for i in ims) + 16, ims[0].height), (255, 0, 255)); x = 0
    for i in ims: r.paste(i, (x, 0)); x += i.width + 8
    rows3.append(r)
for n in range(0, len(rows3), 5):
    grp = rows3[n:n + 5]; S = Image.new("RGB", (max(r.width for r in grp), sum(r.height + 8 for r in grp)), (255, 255, 255)); y = 0
    for r in grp: S.paste(r, (0, y)); y += r.height + 8
    S.save(os.path.join(O, f"sheet{n // 5 + 1}.png"))
open(os.path.join(O, "index.html"), "w", encoding="utf-8").write("\n".join(html))
print("wrote", os.path.join(O, "index.html"))


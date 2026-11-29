"""K1626 s5: 1:1 zooms (zz28.png's form) of one eye's tip from cap4.mjs captures, master | yours.

  python s5_zoom.py <capA> <capB> <eye> <tip.json> <arm> <out.png> [w=400] [h=480] [dx=0] [dy=0] [zoom=1]

Crops w x h DEVICE px (the canvas's own pixels, never scaled) of each capture's eye_<eye>.png,
centred on the arm's apex point from s5_tip.ts (Tx, Ty, world; the census state is the page's,
phw=0) plus (dx, dy) CSS px, and pastes them side by side with an 8 px bar. zoom 2 crops w/2 x h/2
device px and shows each as a 2 x 2 block (stage 4's zz28.png framing).
"""
import json, sys
from PIL import Image

ca, cb, eye, tipf, arm, out = sys.argv[1:7]
w = int(sys.argv[7]) if len(sys.argv) > 7 else 400
h = int(sys.argv[8]) if len(sys.argv) > 8 else 480
dx = float(sys.argv[9]) if len(sys.argv) > 9 else 0.0
dy = float(sys.argv[10]) if len(sys.argv) > 10 else 0.0
zm = int(sys.argv[11]) if len(sys.argv) > 11 else 1
T = json.load(open(tipf))['L'][eye]['arms'][int(arm)]
ims = []
for d in (ca, cb):
    S = json.load(open(f"{d}/cap.json"))
    q = next(q for q in S['views'] if q['eye'] == eye)
    v = q['view']; dsf = S.get('dsf', 2)
    cx = ((T['Tx'] * v['s'] + v['x']) + dx) * dsf
    cy = ((T['Ty'] * v['s'] + v['y']) + dy) * dsf
    im = Image.open(f"{d}/eye_{eye}.png").convert('RGB')
    cw, chh = w // zm, h // zm
    x0 = int(round(cx - cw / 2)); y0 = int(round(cy - chh / 2))
    ims.append(im.crop((x0, y0, x0 + cw, y0 + chh)).resize((w, h), Image.NEAREST))
sheet = Image.new('RGB', (2 * w + 8, h), (60, 60, 60))
sheet.paste(ims[0], (0, 0)); sheet.paste(ims[1], (w + 8, 0))
sheet.save(out)
print(out, sheet.size)

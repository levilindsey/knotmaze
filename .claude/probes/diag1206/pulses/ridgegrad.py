# diag1206 E (K1201): is there a step in the pulse light at a joint? The gradient of the pulse's own weight,
# (frame - base) / max(255 - base, 25), over 16 pinned phases, within 0.35 world of the joint against 0.5-0.85 world
# out on the arms (thread interior only: the lit mask eroded 4 px). Run from this folder after run_two.ps1:
#   python ridgegrad.py [vertex=mnode_52] [dirs=out/two_today,out/two_gf]
# Writes out/sheets_two/delta_two_<rp>_f{3,11}.png (the weight, x2) and grad_two_<rp>.png (max gradient, 0.5 = white).
import json, sys
import numpy as np
from PIL import Image, ImageFilter

VX = sys.argv[1] if len(sys.argv) > 1 else 'mnode_52'
DIRS = (sys.argv[2] if len(sys.argv) > 2 else 'out/two_today,out/two_gf').split(',')
lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])
for d in DIRS:
    rp = d.rsplit('_', 1)[-1]
    m = json.load(open(f'{d}/meta.json')); ppw = m['scene']['pxPerWorld'] * 2
    v = m['scene']['vs'][VX]; cx, cy = int(v['x'] * 2), int(v['y'] * 2); h = int(ppw * 0.9)
    crop = lambda p: lum(np.asarray(Image.open(p).convert('RGB')).astype(float))[cy - h:cy + h, cx - h:cx + h]
    b = crop(f'{d}/base.png')
    W = np.array([(crop(f'{d}/f{k}.png') - b) / np.maximum(255 - b, 25) for k in range(16)])
    mask = W.max(0) > 0.3
    er = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9))) > 0
    gy, gx = np.gradient(W, axis=(1, 2))
    g = np.hypot(gx, gy) * ppw / 100  # weight per 0.01 world
    yy, xx = np.mgrid[-h:h, -h:h] / ppw
    r = np.hypot(xx, yy)
    gi = g[:, er & (r < 0.35)]; go = g[:, er & (r > 0.5) & (r < 0.85)]
    print(rp, f'|grad| per 0.01 world: joint p99 {np.percentile(gi, 99):.3f} max {gi.max():.3f}; arms p99 {np.percentile(go, 99):.3f} max {go.max():.3f}')
    for k in (3, 11):
        im = np.clip(W[k] * 255, 0, 255).astype(np.uint8)
        Image.fromarray(im).resize((im.shape[1] * 2, im.shape[0] * 2), Image.NEAREST).save(f'out/sheets_two/delta_two_{rp}_f{k}.png')
    gm = (np.clip(g.max(0) / 0.5 * 255, 0, 255) * er).astype(np.uint8)
    Image.fromarray(gm).resize((gm.shape[1] * 2, gm.shape[0] * 2), Image.NEAREST).save(f'out/sheets_two/grad_two_{rp}.png')

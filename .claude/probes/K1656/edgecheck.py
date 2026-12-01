# K1656 s1: are the drawn borders on real thread edges? For a crop of a border-look capture (gf_b2.png + scene_gf.json):
# per pixel, the distance to every chain's centreline (scene polylines, image px). A dark pixel (L < 110) is ON an edge
# when some chain's distance lies in its border band [h - W - 1.5 px, h + 1.5 px]; else it is OFF (ink where no thread's
# border runs). Prints counts and the off pixels' boxes; writes <out>: the crop x<scale> with off ink red, ink on an
# edge black, and each chain's band region tinted by chain (legend printed).
#   python edgecheck.py <out.png> <capDir> <x> <y> <half> <scale>
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
out, D, X, Y, hf, sc = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
S = json.load(open(os.path.join(D, 'scene_gf.json')))
cam = S['camera']; k = cam['pxPerUnit'] * cam['dpr']; tx, ty = cam['worldToCss'][4] * cam['dpr'], cam['worldToCss'][5] * cam['dpr']
h, W = S['look']['halfWidth'] * k, S['look']['band'] * k
L = np.asarray(Image.open(os.path.join(D, 'gf_b2.png')).convert('L')).astype(float)[Y - hf:Y + hf, X - hf:X + hf]
gy, gx = np.mgrid[Y - hf:Y + hf, X - hf:X + hf] + 0.5
dist = {}
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    I = np.c_[P[:, 0] * k + tx, P[:, 1] * k + ty]
    near = (np.abs(I[:, 0] - X) < hf + h + 10) & (np.abs(I[:, 1] - Y) < hf + h + 10)
    if not near.any(): continue
    idx = np.nonzero(near)[0]; lo, hi = max(idx.min() - 1, 0), min(idx.max() + 2, len(I))
    # pieces of ~3h arc, overlapping by half: a pass's distance counts only where its foot is inside the piece
    # (or at a chain end), so a self-crossing's or tight turn's other pass is measured on its own
    seg = np.hypot(*np.diff(I, axis=0).T); arc = np.concatenate([[0], np.cumsum(seg)]); PL = 3 * h
    for p0 in np.arange(arc[lo], max(arc[hi - 1] - PL / 2, arc[lo]) + 1e-9, PL / 2):
        i0 = max(int(np.searchsorted(arc, p0)) - 1, 0); i1 = min(int(np.searchsorted(arc, p0 + PL)) + 1, len(I))
        best = np.full(gx.shape, 1e9); edge = np.zeros(gx.shape, bool)
        for j in range(i0, i1 - 1):
            a, b = I[j], I[j + 1]; d = b - a; l2 = max(d @ d, 1e-12)
            tr = ((gx - a[0]) * d[0] + (gy - a[1]) * d[1]) / l2; t = np.clip(tr, 0, 1)
            dd = np.hypot(gx - a[0] - t * d[0], gy - a[1] - t * d[1]); m = dd < best
            ends = ((j == i0) & (tr < 0) & (i0 > 0)) | ((j == i1 - 2) & (tr > 1) & (i1 < len(I)))
            best = np.where(m, dd, best); edge = np.where(m, ends, edge)
        best[edge] = 1e9
        if best.min() < h + 2: dist.setdefault(c['id'], []).append(best)
dark = L < 110
onany = np.zeros_like(dark); inside = np.zeros_like(dark)
for cid, ds in dist.items():
    for d in ds: onany |= (d >= h - W - 1.5) & (d <= h + 1.5); inside |= d < h - W - 1.5
RAW = dist; dist = {cid: np.minimum.reduce(ds) for cid, ds in dist.items()}
off = dark & ~onany
print('chains in crop:', sorted(dist), ' h %.1f px W %.1f px' % (h, W))
print('dark px %d, on an edge band %d, OFF %d; dark deep inside a thread (not on any band) %d' % (dark.sum(), (dark & onany).sum(), off.sum(), (dark & inside & ~onany).sum()))
ys, xs = np.nonzero(off)
if len(xs): print('off ink box x %d..%d y %d..%d' % (xs.min() + X - hf, xs.max() + X - hf, ys.min() + Y - hf, ys.max() + Y - hf))
# bare edges: a band's middle (h - 0.7W .. h - 0.3W) with no ink (L > 150) and not inside another pass's thread
# (every other pass farther than h - 1 px): a thread edge drawn without its border (cut or faded), clustered
mid = np.zeros_like(dark); cover = np.zeros(dark.shape, int)
for cid, ds in RAW.items():
    for d in ds: cover += d < h - 1.0
midc = {}
for cid, ds in RAW.items():
    for d in ds:
        m = (d >= h - 0.7 * W) & (d <= h - 0.3 * W) & (cover - (d < h - 1.0) == 0); mid |= m
        midc[cid] = midc.get(cid, np.zeros_like(dark)) | m
bare = mid & (L > 150)
for cid, m in midc.items():
    ys_, xs_ = np.nonzero(m & bare)
    if len(xs_): print('  bare on chain %d: %d px, box x %d..%d y %d..%d' % (cid, len(xs_), xs_.min() + X - hf, xs_.max() + X - hf, ys_.min() + Y - hf, ys_.max() + Y - hf))
try:
    from scipy import ndimage
    lab, n = ndimage.label(bare, np.ones((3, 3)))
    for i, sl in enumerate(ndimage.find_objects(lab)):
        sz = (lab[sl] == i + 1).sum()
        if sz >= 4: print('bare edge %d px, box x %d..%d y %d..%d' % (sz, sl[1].start + X - hf, sl[1].stop - 1 + X - hf, sl[0].start + Y - hf, sl[0].stop - 1 + Y - hf))
except ImportError:  # no scipy: clusters by 12 px grid cells, merged when touching
    ys, xs = np.nonzero(bare); cells = {}
    for y, x in zip(ys, xs): cells.setdefault((y // 12, x // 12), []).append((y, x))
    seen = set()
    for c0 in sorted(cells):
        if c0 in seen: continue
        st, grp = [c0], []
        seen.add(c0)
        while st:
            c = st.pop(); grp += cells[c]
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    q = (c[0] + dy, c[1] + dx)
                    if q in cells and q not in seen: seen.add(q); st.append(q)
        g = np.array(grp)
        if len(g) >= 4: print('bare edge %d px, box x %d..%d y %d..%d' % (len(g), g[:, 1].min() + X - hf, g[:, 1].max() + X - hf, g[:, 0].min() + Y - hf, g[:, 0].max() + Y - hf))
rgb = np.stack([L] * 3, -1)
rgb[dark & onany] = [0, 0, 0]; rgb[off] = [230, 0, 0]
TINT = [(255, 190, 190), (190, 255, 190), (190, 200, 255), (255, 230, 170), (230, 190, 255)]
for i, (cid, d) in enumerate(sorted(dist.items())):
    band = (d >= h - W) & (d <= h) & ~dark
    rgb[band] = 0.5 * rgb[band] + 0.5 * np.array(TINT[i % 5]); print('tint', TINT[i % 5], 'chain', cid)
Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).resize((2 * hf * sc,) * 2, Image.NEAREST).save(out); print(out)

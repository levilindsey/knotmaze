# K1538 s1: the step 2 and step 3 numbers, by what the pluck layer draws at each pixel.
#   python analyze2.py <run c-dir> [--ref <master run c-dir>]
# Needs p<T>.png, p<T>_ov.png (the pluck layer alone over the backdrop) and p<T>_nopl.png (everything but the
# pluck layer) per phase, plus rest.png. Pixel classes, in the unit's near region (analyze.py's geometry):
#   F       the layer's footprint: p differs from p_nopl (the layer changed the pixel);
#   opaque  F and p == p_ov within 2 (nothing below shows through);
#   stroke  opaque and dark in p_ov (luminance under half the backdrop's): the outline strokes' core;
#   blur    opaque and pale; mixed = F and not opaque (strokes swept translucent, the blur's edges).
# Step 2 (cause): p_nopl against rest over the whole frame (gf's own composite moved by the pluck?).
# Step 3 bar 1: stroke-core colour against gf's rest outline colour (rest outline median per arc bin).
# Step 3 bar 2 (with --ref): blur-core pixels against master's p at the same pixel; mixed pixels reported.
import json, os, sys
import numpy as np
from PIL import Image

run = sys.argv[1]
ref = sys.argv[sys.argv.index("--ref") + 1] if "--ref" in sys.argv else None
bins = 8


def img(d, name):
    p = os.path.join(d, name + ".png")
    return np.asarray(Image.open(p).convert("RGB")).astype(np.int16) if os.path.exists(p) else None


def lum(a):
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


meta = json.load(open(os.path.join(run, "meta.json")))
v = meta["view"]
P = np.array([[p[0], p[1]] for p in v["pts"]], dtype=np.float64)
h = v["hDev"]
scale = float(np.hypot(v["A"][0], v["A"][1]))
st = meta["states"][0]["active"][0]
lobes = st["lobes"]
s0 = min(l["s0"] for l in lobes)
s1 = max(l["s1"] for l in lobes)
amax = max(l["A0"] for l in lobes) * scale
n = len(P)
segs_n = n if v.get("closed") else n - 1
if v.get("total"):
    step = v["total"] / segs_n
else:
    sp = np.hypot(*(P[1:] - P[:-1]).T) / scale
    step = float(np.median(sp[sp > 1e-6]))
arc = np.arange(n) * step
tot = step * segs_n
rel = np.mod(arc - s0, tot) if v.get("closed") else arc - s0
sel = (rel >= 0) & (rel <= s1 - s0)
idx = np.nonzero(sel)[0]
segs = [(a, b) for a, b in zip(idx[:-1], idx[1:]) if b == a + 1]
if v.get("closed") and sel[0] and sel[-1]:
    segs.append((n - 1, 0))
S = np.array(segs)
pa, pb = P[S[:, 0]], P[S[:, 1]]
ra, rb = rel[S[:, 0]], rel[S[:, 1]]
pad = 3 * h + amax + 4
rest = img(run, "rest")
H, W = rest.shape[:2]
x0 = int(max(0, np.floor(min(pa[:, 0].min(), pb[:, 0].min()) - pad)))
y0 = int(max(0, np.floor(min(pa[:, 1].min(), pb[:, 1].min()) - pad)))
x1 = int(min(W, np.ceil(max(pa[:, 0].max(), pb[:, 0].max()) + pad)))
y1 = int(min(H, np.ceil(max(pa[:, 1].max(), pb[:, 1].max()) + pad)))
yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64) + 0.5
D = np.full(xx.shape, np.inf)
R = np.zeros(xx.shape)
for k in range(0, len(S), 64):
    a, b = pa[k:k + 64], pb[k:k + 64]
    d = b - a
    L2 = np.maximum((d ** 2).sum(1), 1e-9)
    t = np.clip(((xx[..., None] - a[:, 0]) * d[:, 0] + (yy[..., None] - a[:, 1]) * d[:, 1]) / L2, 0, 1)
    dd = np.hypot(xx[..., None] - (a[:, 0] + t * d[:, 0]), yy[..., None] - (a[:, 1] + t * d[:, 1]))
    j = dd.argmin(-1)
    dm = np.take_along_axis(dd, j[..., None], -1)[..., 0]
    rr = ra[k:k + 64][j] + np.take_along_axis(t, j[..., None], -1)[..., 0] * (rb[k:k + 64][j] - ra[k:k + 64][j])
    better = dm < D
    D[better] = dm[better]
    R[better] = rr[better]
near = D <= 1.3 * h + amax
crop = lambda a: a[y0:y1, x0:x1]
r0 = crop(rest)
Lr = lum(r0)
ring = (D > 2.0 * h + amax) & (D < 3.0 * h + amax)
band = (D >= 0.55 * h) & (D <= 1.1 * h)
core = D < 0.3 * h
thr = 0.5 * (np.percentile(Lr[band], 5) + np.median(Lr[core])) if core.any() else np.median(Lr[band])
outline = band & (Lr < thr)
edges = np.linspace(0, s1 - s0, bins + 1)
bin_of = np.clip(np.searchsorted(edges, R, side="right") - 1, 0, bins - 1)
rest_bin = np.zeros((bins, 3))
for i in range(bins):
    m = outline & (bin_of == i) & (Lr < np.percentile(Lr[outline], 50))  # the strokes' core, not their AA edge
    rest_bin[i] = np.median(r0[m], 0) if m.sum() >= 4 else np.median(r0[outline], 0)
print(f"run {run}: chain {meta['chain']} ctrl {meta['ctrl']} h {h:.2f} px, unit arcs [{s0:.2f}, {s1:.2f}], "
      f"hash {meta.get('hash')}; crop x {x0}-{x1} y {y0}-{y1}, near px {int(near.sum())}")
print("  rest outline core per arc bin:", [tuple(int(c) for c in b) for b in rest_bin])
res = {"run": run, "phases": {}}
for name in ("p%s" % T for T in meta["phases"]):
    nopl = img(run, name + "_nopl")
    if nopl is not None:
        d = np.abs(nopl - rest).max(-1)
        print(f"  {name}_nopl vs rest, whole frame: px differing {int((d > 0).sum())}, over 2 {int((d > 2).sum())}, "
              f"max {int(d.max())}")
for T in meta["phases"]:
    name = f"p{T}"
    p, ov, nopl = img(run, name), img(run, name + "_ov"), img(run, name + "_nopl")
    if p is None or ov is None or nopl is None:
        print(f"  {name}: missing shots")
        continue
    c, co, cn = crop(p), crop(ov), crop(nopl)
    bgO = np.median(lum(co)[ring])
    F = near & (np.abs(c - cn).max(-1) > 0)
    opaque = F & (np.abs(c - co).max(-1) <= 2)
    Lo = lum(co)
    stroke = opaque & (Lo < 0.5 * bgO)
    blur = opaque & ~stroke
    mixed = F & ~opaque
    ref_col = rest_bin[bin_of]
    sd = np.abs(c - ref_col).max(-1)
    ph = {"F": int(F.sum()), "stroke": int(stroke.sum()), "blur": int(blur.sum()), "mixed": int(mixed.sum()),
          "strokeMax": int(sd[stroke].max()) if stroke.any() else 0,
          "strokeOver2": int((sd[stroke] > 2).sum()),
          "strokeMedian": [int(x) for x in np.median(c[stroke], 0)] if stroke.any() else None}
    # Outside the layer's footprint, the rest outline must stand untouched.
    of = near & ~F
    od = np.abs(c - r0).max(-1)
    ph["outsideMax"] = int(od[of].max()) if of.any() else 0
    ph["outsideOver2"] = int((od[of] > 2).sum())
    line = (f"  {name}: footprint {ph['F']} px (stroke core {ph['stroke']}, blur core {ph['blur']}, mixed {ph['mixed']}); "
            f"outside it vs rest: max {ph['outsideMax']}, over 2 {ph['outsideOver2']}; stroke core vs gf rest outline: "
            f"max {ph['strokeMax']}, over 2 {ph['strokeOver2']}, median rgb {tuple(ph['strokeMedian'] or ())}")
    if ref:
        rp = img(ref, name)
        if rp is not None:
            rc = crop(rp)
            bd = np.abs(c - rc).max(-1)
            ph["blurVsRefMax"] = int(bd[blur].max()) if blur.any() else 0
            ph["blurVsRefOver2"] = int((bd[blur] > 2).sum())
            ph["mixedVsRefOver2"] = int((bd[mixed] > 2).sum())
            ph["mixedVsRefMax"] = int(bd[mixed].max()) if mixed.any() else 0
            line += (f"; blur core vs master: max {ph['blurVsRefMax']}, over 2 {ph['blurVsRefOver2']} of {ph['blur']}; "
                     f"mixed vs master: over 2 {ph['mixedVsRefOver2']} of {ph['mixed']}, max {ph['mixedVsRefMax']}")
    print(line)
    res["phases"][str(T)] = ph
if ref:
    for name in ["rest", "end"]:
        a, b = img(run, name), img(ref, name)
        if a is not None and b is not None:
            d = np.abs(a - b).max(-1)
            print(f"  whole frame {name} vs ref: px differing {int((d > 0).sum())}, max {int(d.max())}")
            res[f"frame_{name}"] = [int((d > 0).sum()), int(d.max())]
json.dump(res, open(os.path.join(run, "analysis2.json"), "w"), indent=1)

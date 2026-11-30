# K1538 s1: the plucked thread's outline under rp=gf, measured from pluckshot.mjs's shots.
#   python -I analyze.py <run> [--ref <run>] [--bins 8] [--crop <out.png>]
# <run>: pluckshot's outDir (rest.png, p<T>.png, p<T>_ov.png, end.png, meta.json).
# Geometry: the plucked chain's samples in device px (meta.view.pts), restricted to the unit (the lobes' arcs).
#   near     pixels within 1.3 h of the unit's rest centreline (h = the thread's half-width, device px)
#   band     the outline band, 0.55 h <= d <= 1.1 h (the strokes sit at e in [0.62, 1])
#   outline  band pixels whose REST colour is dark (luminance under the band's own midpoint): gf's strokes
#   blur     the pluck's pale footprint: p<T>_ov (the overlay alone over the backdrop) brighter than the backdrop by
#            more than 18 levels of luminance, dilated by 0.5 h. "Outside" = near and not blur.
# Prints, per phase: the outline colour along the unit (median per arc bin, rest | phase), the outside pixels' max
# channel difference from rest (and the count over 2), and with --ref (another build's run, same link, same phases):
# the blur pixels' max difference from the ref's, and every shot's whole-frame difference from the ref's.
import json, sys, os
import numpy as np
from PIL import Image

args = sys.argv[1:]
run = args[0]
ref = args[args.index("--ref") + 1] if "--ref" in args else None
bins = int(args[args.index("--bins") + 1]) if "--bins" in args else 8


def img(d, name):
    p = os.path.join(d, name + ".png")
    return np.asarray(Image.open(p).convert("RGB")).astype(np.int16) if os.path.exists(p) else None


def lum(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def dilate(m, r):
    out = m.copy()
    ri = int(np.ceil(r))
    for dy in range(-ri, ri + 1):
        for dx in range(-ri, ri + 1):
            if dx * dx + dy * dy > r * r:
                continue
            sh = np.zeros_like(m)
            ys = slice(max(dy, 0), m.shape[0] + min(dy, 0))
            yd = slice(max(-dy, 0), m.shape[0] + min(-dy, 0))
            xs = slice(max(dx, 0), m.shape[1] + min(dx, 0))
            xd = slice(max(-dx, 0), m.shape[1] + min(-dx, 0))
            sh[yd, xd] = m[ys, xs]
            out |= sh
    return out


meta = json.load(open(os.path.join(run, "meta.json")))
v = meta["view"]
P = np.array([[p[0], p[1], p[2] if p[2] is not None else np.nan] for p in v["pts"]], dtype=np.float64)
h = v["hDev"]
A = v["A"]
scale = float(np.hypot(A[0], A[1]))
st = meta["states"][0]["active"][0] if meta.get("states") and meta["states"][0].get("active") else None
if st is None:
    print("no pluck state in meta.json:", meta.get("pluckOk"))
    sys.exit(1)
lobes = st["lobes"]
s0 = min(l["s0"] for l in lobes)
s1 = max(l["s1"] for l in lobes)
amax = max(l["A0"] for l in lobes) * scale
# The samples are uniform along arc (SplineSamples): arc_i = i * total / segments. An open chain's end samples sit
# clamped on its end point, so neither a chord sum nor older metas' arc field (null) gives the lobes' arc.
n = len(P)
segs_n = n if v.get("closed") else n - 1
if v.get("total"):
    step = v["total"] / segs_n
else:
    sp = np.hypot(*(P[1:, :2] - P[:-1, :2]).T) / scale
    step = float(np.median(sp[sp > 1e-6]))
arc = np.arange(n) * step
tot = step * segs_n
rel = np.mod(arc - s0, tot) if v.get("closed") else arc - s0
sel = (rel >= 0) & (rel <= s1 - s0)
idx = np.nonzero(sel)[0]
print(f"run {run}: chain {meta['chain']} ctrl {meta['ctrl']} h {h:.2f} px, unit arcs [{s0:.2f}, {s1:.2f}] "
      f"({len(idx)} samples), max A0 {amax:.1f} px, lobes {len(lobes)}, hash {meta.get('hash')}")
# The unit's segments (consecutive selected samples; a closed chain's seam joins the last to the first).
segs = []
for a, b in zip(idx[:-1], idx[1:]):
    if b == a + 1:
        segs.append((a, b))
if v.get("closed") and sel[0] and sel[-1]:
    segs.append((len(P) - 1, 0))
S = np.array(segs)
pa, pb = P[S[:, 0], :2], P[S[:, 1], :2]
ra, rb = rel[S[:, 0]], rel[S[:, 1]]
pad = 3 * h + amax + 4
x0 = int(max(0, np.floor(min(pa[:, 0].min(), pb[:, 0].min()) - pad)))
y0 = int(max(0, np.floor(min(pa[:, 1].min(), pb[:, 1].min()) - pad)))
rest = img(run, "rest")
H, W = rest.shape[:2]
x1 = int(min(W, np.ceil(max(pa[:, 0].max(), pb[:, 0].max()) + pad)))
y1 = int(min(H, np.ceil(max(pa[:, 1].max(), pb[:, 1].max()) + pad)))
yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64)
xx += 0.5
yy += 0.5
D = np.full(xx.shape, np.inf)
R = np.zeros(xx.shape)
for k in range(0, len(S), 64):
    a, b = pa[k:k + 64], pb[k:k + 64]
    d = b - a
    L2 = np.maximum((d ** 2).sum(1), 1e-9)
    t = ((xx[..., None] - a[:, 0]) * d[:, 0] + (yy[..., None] - a[:, 1]) * d[:, 1]) / L2
    t = np.clip(t, 0, 1)
    qx = a[:, 0] + t * d[:, 0]
    qy = a[:, 1] + t * d[:, 1]
    dd = np.hypot(xx[..., None] - qx, yy[..., None] - qy)
    j = dd.argmin(-1)
    dm = np.take_along_axis(dd, j[..., None], -1)[..., 0]
    rr = ra[k:k + 64][j] + np.take_along_axis(t, j[..., None], -1)[..., 0] * (rb[k:k + 64][j] - ra[k:k + 64][j])
    better = dm < D
    D[better] = dm[better]
    R[better] = rr[better]
near = D <= 1.3 * h
band = (D >= 0.55 * h) & (D <= 1.1 * h)
crop = lambda a: a[y0:y1, x0:x1]
r0 = crop(rest)
Lr = lum(r0)
# The backdrop: pixels between 2 h and 3 h from the unit (no thread of the unit there; another thread may be).
ring = (D > 2.0 * h) & (D < 3.0 * h)
bgL = np.median(Lr[ring])
bandL = Lr[band]
thr = 0.5 * (np.percentile(bandL, 5) + np.median(Lr[(D < 0.3 * h)])) if (D < 0.3 * h).any() else np.median(bandL)
outline = band & (Lr < thr)
print(f"crop x {x0}-{x1} y {y0}-{y1}; backdrop luminance {bgL:.1f}; near px {near.sum()}, outline px {outline.sum()}"
      f" (rest outline median rgb {tuple(int(c) for c in np.median(r0[outline], 0))})")
edges = np.linspace(0, s1 - s0, bins + 1)


def along(im, m):
    out = []
    for i in range(bins):
        mm = m & (R >= edges[i]) & (R <= edges[i + 1])
        out.append(tuple(int(c) for c in np.median(im[mm], 0)) if mm.sum() >= 4 else None)
    return out


refm = json.load(open(os.path.join(ref, "meta.json"))) if ref else None
if ref and refm.get("hash") != meta.get("hash"):
    print(f"WARNING: ref hash {refm.get('hash')} != {meta.get('hash')}")
print("outline along the unit (arc bins of", f"{(s1 - s0) / bins:.2f}", "world):")
print("  rest   ", along(r0, outline))
res = {"run": run, "h": h, "crop": [x0, y0, x1, y1], "phases": {}}
for T in meta["phases"]:
    name = f"p{T}"
    im = img(run, name)
    ov = img(run, name + "_ov")
    if im is None:
        continue
    c = crop(im)
    blur = None
    if ov is not None:
        Lo = lum(crop(ov))
        bgO = np.median(Lo[ring])
        blur = dilate(Lo > bgO + 18, 0.5 * h)
    else:
        blur = np.zeros_like(near)
    out = near & ~blur
    dif = np.abs(c - r0).max(-1)
    o_dif = dif[out]
    oo = outline & ~blur
    print(f"  p{T:<6}", along(c, outline))
    line = (f"  p{T}: blur px {int((blur & near).sum())}; outside-blur near px {int(out.sum())}: max diff vs rest "
            f"{int(o_dif.max()) if o_dif.size else 0}, over 2: {int((o_dif > 2).sum())}; outline px outside blur "
            f"{int(oo.sum())}: max {int(dif[oo].max()) if oo.any() else 0}, over 2: {int((dif[oo] > 2).sum())}, "
            f"median rgb {tuple(int(x) for x in np.median(c[oo], 0)) if oo.any() else None}")
    ph = {"blurPx": int((blur & near).sum()), "outMax": int(o_dif.max()) if o_dif.size else 0,
          "outOver2": int((o_dif > 2).sum()), "outlineOutMax": int(dif[oo].max()) if oo.any() else 0,
          "outlineOutOver2": int((dif[oo] > 2).sum())}
    if ref:
        rim = img(ref, name)
        if rim is not None:
            rc = crop(rim)
            bd = np.abs(c - rc).max(-1)
            bm = blur & near
            ph["blurVsRefMax"] = int(bd[bm].max()) if bm.any() else 0
            ph["blurVsRefOver2"] = int((bd[bm] > 2).sum())
            line += f"; blur vs ref: max {ph['blurVsRefMax']}, over 2: {ph['blurVsRefOver2']} of {int(bm.sum())}"
            # Where the ref's outside pixels stood (the bug's size).
            rdif = np.abs(rc - r0).max(-1)
            line += f"; ref outside-blur: max {int(rdif[out].max()) if out.any() else 0}, over 2 {int((rdif[out] > 2).sum())}"
    print(line)
    res["phases"][str(T)] = ph
if ref:
    for name in ["rest", "end"] + [f"p{T}_ov" for T in meta["phases"]]:
        a, b = img(run, name), img(ref, name)
        if a is None or b is None:
            continue
        d = np.abs(a - b).max(-1)
        print(f"  whole frame {name}: px differing {int((d > 0).sum())}, over 2: {int((d > 2).sum())}, max {int(d.max())}")
        res[f"frame_{name}"] = [int((d > 0).sum()), int((d > 2).sum()), int(d.max())]
er = img(run, "end")
if er is not None:
    d = np.abs(er - rest).max(-1)
    print(f"  end vs rest (same run): px differing {int((d > 0).sum())}, max {int(d.max())}")
json.dump(res, open(os.path.join(run, "analysis.json"), "w"), indent=1)

# K1538 s1: the step 3 bars, with the blur's footprint measured, not guessed.
#   python analyze3.py <s1 run> <s1 no-ghost run> <master run> <master no-ghost run>
# Each run is a c<chain>k<ctrl> dir of pluckshot.mjs (no-ghost = the same link plus &pgh=0&psh=0). Per phase:
#   L     the pluck layer's footprint: p differs from rest (p_nopl == rest is checked by analyze2.py);
#   B     the blur's footprint (ghost + sheen): p differs from the no-ghost shot, in either build;
#   solid the outline outside B: in L, not in B, and the layer opaque (p == p_ov within 2) and dark (luminance < 64);
#   smear the rest of L outside B: the strokes' own motion blur (stroke colour at partial coverage).
# Bar 1: solid against gf's rest outline colour (the rest shot's outline core, per arc bin): max, count over 2.
# Bar 2: B against master's p: max, count over 2, and how many of those also hold stroke (the no-ghost shot
#        differs from rest there: blur and outline overlap).
import json, os, sys
import numpy as np
from PIL import Image

run, run_ng, ref, ref_ng = sys.argv[1:5]
bins = 8


def img(d, name):
    p = os.path.join(d, name + ".png")
    return np.asarray(Image.open(p).convert("RGB")).astype(np.int16) if os.path.exists(p) else None


def lum(a):
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


meta = json.load(open(os.path.join(run, "meta.json")))
for d in (run_ng, ref, ref_ng):
    m2 = json.load(open(os.path.join(d, "meta.json")))
    if m2.get("hash") != meta.get("hash") or m2["view"]["A"] != meta["view"]["A"]:
        print("WARNING: state or view differs in", d, m2.get("hash"), meta.get("hash"))
v = meta["view"]
P = np.array([[p[0], p[1]] for p in v["pts"]], dtype=np.float64)
h = v["hDev"]
scale = float(np.hypot(v["A"][0], v["A"][1]))
lobes = meta["states"][0]["active"][0]["lobes"]
s0 = min(l["s0"] for l in lobes)
s1 = max(l["s1"] for l in lobes)
amax = max(l["A0"] for l in lobes) * scale
n = len(P)
segs_n = n if v.get("closed") else n - 1
step = v["total"] / segs_n if v.get("total") else float(np.median(np.hypot(*(P[1:] - P[:-1]).T)) / scale)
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
band = (D >= 0.55 * h) & (D <= 1.1 * h)
core = D < 0.3 * h
thr = 0.5 * (np.percentile(Lr[band], 5) + np.median(Lr[core]))
outline = band & (Lr < thr)
edges = np.linspace(0, s1 - s0, bins + 1)
bin_of = np.clip(np.searchsorted(edges, R, side="right") - 1, 0, bins - 1)
deep = Lr <= np.percentile(Lr[outline], 50)
mrest = crop(img(ref, "rest"))
rest_bin = np.array([np.median(r0[outline & deep & (bin_of == i)], 0) if (outline & deep & (bin_of == i)).sum() >= 4
                     else np.median(r0[outline & deep], 0) for i in range(bins)])
print(f"{run}: chain {meta['chain']} ctrl {meta['ctrl']}, hash {meta.get('hash')}, near px {int(near.sum())}; "
      f"gf rest outline {tuple(int(c) for c in np.median(r0[outline & deep], 0))}")
res = {"run": run, "phases": {}}
for T in meta["phases"]:
    nm = f"p{T}"
    sh = {k: img(d, nm) for k, d in (("s", run), ("sng", run_ng), ("m", ref), ("mng", ref_ng))}
    ov = img(run, nm + "_ov")
    if any(x is None for x in sh.values()) or ov is None:
        print(f"  {nm}: missing shots")
        continue
    c = {k: crop(x) for k, x in sh.items()}
    co = crop(ov)
    diff = lambda a, b: np.abs(a - b).max(-1)
    Ls = near & (diff(c["s"], r0) > 0)
    B = near & ((diff(c["s"], c["sng"]) > 0) | (diff(c["m"], c["mng"]) > 0))
    Lm = near & (diff(c["m"], mrest) > 0)
    out = (Ls | Lm) & ~B
    ngo = img(run_ng, nm + "_ov")
    # The overlay's opaque stroke core: the no-ghost shot shows the layer alone there, and dark.
    solid = out & (diff(c["sng"], crop(ngo)) <= 2) & (lum(c["sng"]) < 48) if ngo is not None else out & False
    smear = out & ~solid
    ref_col = rest_bin[bin_of]
    sd = np.abs(c["s"] - ref_col).max(-1)
    md = np.abs(c["m"] - ref_col).max(-1)
    bm = diff(c["s"], c["m"])
    # Stroke under the blur: either build's no-ghost shot moved the pixel (stage 1's stroke over gf's rest
    # outline is the outline's own colour, so only master's shows it there).
    under = B & ((diff(c["sng"], r0) > 0) | (diff(c["mng"], mrest) > 0))
    # gf's rest outline of the plucked unit, outside the blur: does the pluck tint it?
    ro = outline & ~B
    rs, rm = diff(c["s"], r0), diff(c["m"], mrest)
    print(f"  {nm}: gf rest outline px outside the blur {int(ro.sum())}: stage 1 vs rest max {int(rs[ro].max())}, "
          f"over 2 {int((rs[ro] > 2).sum())}; master vs rest max {int(rm[ro].max())}, over 2 {int((rm[ro] > 2).sum())}")
    ph = {"restOutline": int(ro.sum()), "restOutlineMax": int(rs[ro].max()), "restOutlineOver2": int((rs[ro] > 2).sum()),
          "restOutlineMasterMax": int(rm[ro].max()), "restOutlineMasterOver2": int((rm[ro] > 2).sum())}
    ph |= {"layer": int(Ls.sum()), "blur": int(B.sum()), "solid": int(solid.sum()), "smear": int(smear.sum()),
          "solidMax": int(sd[solid].max()) if solid.any() else 0, "solidOver2": int((sd[solid] > 2).sum()),
          "solidMasterMax": int(md[solid].max()) if solid.any() else 0,
          "solidMasterOver2": int((md[solid] > 2).sum()),
          "solidMedian": [int(x) for x in np.median(c["s"][solid], 0)] if solid.any() else None,
          "solidMasterMedian": [int(x) for x in np.median(c["m"][solid], 0)] if solid.any() else None,
          "blurMax": int(bm[B].max()) if B.any() else 0, "blurOver2": int((bm[B] > 2).sum()),
          "blurOver2OnStroke": int((bm[B & under] > 2).sum()), "blurOnStroke": int(under.sum()),
          "blurOver2Off": int((bm[B & ~under] > 2).sum()),
          "smearMax": int(bm[smear].max()) if smear.any() else 0, "smearOver2": int((bm[smear] > 2).sum())}
    print(f"  {nm}: layer {ph['layer']} px, blur {ph['blur']}, outline outside the blur: solid {ph['solid']}, "
          f"smear {ph['smear']}")
    print(f"    bar 1, solid vs gf rest outline: stage 1 max {ph['solidMax']}, over 2 {ph['solidOver2']}, median "
          f"{tuple(ph['solidMedian'] or ())}; master max {ph['solidMasterMax']}, over 2 {ph['solidMasterOver2']}, "
          f"median {tuple(ph['solidMasterMedian'] or ())}")
    print(f"    bar 2, blur vs master: max {ph['blurMax']}, over 2 {ph['blurOver2']} of {ph['blur']} "
          f"(on stroke {ph['blurOver2OnStroke']} of {ph['blurOnStroke']}, off stroke {ph['blurOver2Off']})")
    print(f"    smear vs master: max {ph['smearMax']}, over 2 {ph['smearOver2']} of {ph['smear']}")
    res["phases"][str(T)] = ph
json.dump(res, open(os.path.join(run, "analysis3.json"), "w"), indent=1)

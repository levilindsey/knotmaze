# K1635 s3: decode the multiplexed debug capture (p_dY.json via s2cap.ps1 -Patch, tag dY) into the shader's own
# per-pixel terms on a flagged (inherited-window) label pixel. gl_FragCoord parity q = x%2 + 2*(y_gl%2), y_gl =
# 1799 - y on the 1800-row capture, so in image coordinates: q0 (even x, odd y), q1 (odd x, odd y), q2 (even x,
# even y), q3 (odd x, even y). Each field is written as 0.3 + 0.4 * t (the composite's ink curve is steep: the
# unlabelled pixels carry a calibration ramp fract((x + 0.5) / 200), which 'curve' inverts):
#   q0: e of the strongest inherited cut, t = 0.5 + e / 0.4     q1: dE from the label's centreline, t = dE / 0.6
#   q2: that cut's fade width fw, t = fw / 0.2                  q3: the outline cut lkg, t = lkg
# a labelled pixel with no inherited term writes 0.5.
#   python dbg.py curve <maze>                 the ink curve (L per ramp value)
#   python dbg.py grid <maze> <x> <y> [half=10]   per 2x2 cell: e / dE / lkg / m3's min L of the 4 pixels
# The decode is approximate: e saturates near +-0.105, so its gradients (c, sinT, e_far) are unreliable there.
# p_dX.json (0.1 + 0.8 t) fed the curve fit. p_dZ.json writes the strongest inherited cut's FACTORS at 0.42 + 0.16 t:
# q0 rz (far loop; 1 on the j branch), q1 wm's clamp (iW / pxw + 0.5), q2 the inside cut ss(uH -+ uAA, pd), q3 exg.
# Read it raw (L 128 = t 0.5 or no term; L ~70 = t 1): at A_5 (1186,505) all four read 1 on E's labelled pixels.
import os, sys
import numpy as np
from PIL import Image

O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
TAG = os.environ.get('DBG', 'dY')

def img(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('L')).astype(np.float64)

def curve(D, m):
    """median L per ramp value (bins of 0.005) over the unlabelled pixels (dX wrote 0 there: L > 225 with all four
    neighbours light too, which drops dX's checker)."""
    X = img('dX', m)
    lt = X > 225
    mk = lt.copy(); mk[1:-1, 1:-1] &= lt[:-2, 1:-1] & lt[2:, 1:-1] & lt[1:-1, :-2] & lt[1:-1, 2:]
    ys, xs = np.nonzero(mk)
    v = ((xs + 0.5) / 200.0) % 1.0
    bins = np.clip((v / 0.005).astype(int), 0, 199)
    L = D[ys, xs]
    med = np.array([np.median(L[bins == b]) if np.any(bins == b) else np.nan for b in range(200)])
    return med
def inv(med):
    """L -> ink value, from the monotone part of the curve."""
    vs = (np.arange(200) + 0.5) * 0.005
    ok = ~np.isnan(med)
    Lv, vv = med[ok], vs[ok]
    o = np.argsort(-Lv)
    return lambda L: np.interp(-L, -Lv[o], vv[o])

if __name__ == '__main__':
    cmd, m = sys.argv[1], sys.argv[2]
    D = img(TAG, m)
    if cmd == 'curve':
        med = curve(D, m)
        print(' '.join(f'{(i + 0.5) * 0.005:.3f}:{med[i]:.0f}' for i in range(0, 200, 4)))
    else:
        # the composite's ink curve around the 0.5 of an uninherited label (L 128): L = 128 - (a z + b z^3), z = x - 0.5,
        # fitted to the fw cells' L in dX (x = 0.1 + 0.8 u: 91) and dY (x = 0.3 + 0.4 u: 112), the same u
        zz = np.linspace(-0.2, 0.2, 4001); hh = 561.6 * zz + 42500 * zz ** 3
        iv = lambda L: 0.5 + np.interp(128.0 - L, hh, zz)
        M = img('m3', m)
        x, y = int(sys.argv[3]), int(sys.argv[4]); hf = int(sys.argv[5]) if len(sys.argv) > 5 else 12
        # cells: top-left (even x, even y) holds q2; (x+1, y) q3; (x, y+1) q0; (x+1, y+1) q1
        x0 = (x - hf) // 2 * 2; y0 = (y - hf) // 2 * 2; n = hf
        F = np.full((n, n, 4), np.nan); Lm = np.zeros((n, n))
        for j in range(n):
            for i in range(n):
                cx, cy = x0 + 2 * i, y0 + 2 * j
                t2, t3, t0, t1 = [(iv(D[yy, xx]) - 0.3) / 0.4 for xx, yy in ((cx, cy), (cx + 1, cy), (cx, cy + 1), (cx + 1, cy + 1))]
                raw = D[cy:cy + 2, cx:cx + 2]
                if np.all(np.abs(raw - raw.mean()) < 4): continue   # flat: no inherited term (0.5) or unlabelled
                F[j, i] = [(t0 - 0.5) * 0.4, t1 * 0.6, t2 * 0.2, t3]
                Lm[j, i] = M[cy:cy + 2, cx:cx + 2].min()
        e, dE = F[..., 0], F[..., 1]
        gey, gex = np.gradient(e); gdy, gdx = np.gradient(dE)
        c = (gex * gdx + gey * gdy) / np.maximum(np.hypot(gex, gey) * np.hypot(gdx, gdy), 1e-9)
        sT = np.sqrt(np.clip(1 - c * c, 0, 1))
        ef = e + np.maximum(0, dE - 0.248) * np.maximum(0, -c)
        if cmd == 'grid':
            for j in range(n):
                cells = []
                for i in range(n):
                    if np.isnan(F[j, i, 0]): cells.append('       .        '); continue
                    cells.append(f'{e[j,i]:+.3f}/{dE[j,i]:.2f}/{sT[j,i]:.2f}/{int(Lm[j,i]):3d}')
                print(f'{y0 + 2 * j:4d} ' + ' '.join(cells))
            print('fw median', np.nanmedian(F[..., 2]), ' lkg range', np.nanmin(F[..., 3]), np.nanmax(F[..., 3]))
        elif cmd == 'band':
            # the E band cells (dE in the band) past the full cut: e, e_far, sinT, m3 L
            sel = ~np.isnan(e) & (dE > 0.23) & (dE < 0.42) & (e > -0.02)
            for j, i in zip(*np.nonzero(sel)):
                print(f'({x0 + 2 * i},{y0 + 2 * j}) e {e[j,i]:+.3f} dE {dE[j,i]:.3f} c {c[j,i]:+.2f} sT {sT[j,i]:.2f} ef {ef[j,i]:+.3f} fw {F[j,i,2]:.3f} lkg {F[j,i,3]:.2f} L {int(Lm[j,i])}')

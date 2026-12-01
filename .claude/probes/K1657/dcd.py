# K1657 s1: decode the d1 / d2 readouts (mk_d.py) over a pixel box, one table per quantity, a row per image row.
#   python dcd.py <maze> <x0> <y0> <x1> <y1> [tagBorder=m] [tables=gLKWcIMN]
# tables: g = the border capture's grey (0 ink .. 9 paper), L = label chain (- none), K = kind + win (F fringe, P piece,
# C corner, O own; win 0-5, mk_d.py), W = flags iF slot jf as a 3-bit digit, c = the cut x9, I = ink before the cut x9,
# M = gate margin of the named inherited over (+0.5 -> 9, -0.5 -> 0, '.' = none), N = iN, with '*' when an inherited far
# rz > 0.
import os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
mz = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6])
tb = sys.argv[6] if len(sys.argv) > 6 else 'm'; tabs = sys.argv[7] if len(sys.argv) > 7 else 'gLKWcIMN'
def ld(t):
    f = os.path.join(O, t, mz, 'gf_b2.png')
    return np.asarray(Image.open(f).convert('RGB')).astype(int) if os.path.exists(f) else None
B, D1, D2, D3 = ld(tb), ld('d1'), ld('d2'), ld('d3')
def cell(t, x, y):
    if t == 'g': return str(min(9, int(B[y, x].mean() / 255 * 10)))
    r, g, b = D1[y, x]
    if t == 'L': return '-' if r == 0 and g == 0 and b == 0 and D1[y, x].sum() == 0 else str(r - 1)
    if t == 'K':
        if D1[y, x].sum() == 0: return '.'
        return 'FPCO'[g // 64] + str((g % 64) // 8)
    if t == 'W': return '.' if D1[y, x].sum() == 0 else str(g % 8)
    if t == 'c': return '.' if D1[y, x].sum() == 0 else str(min(9, int(b / 255 * 10)))
    if t in 'SDQ':
        r3, g3, b3 = D3[y, x]
        if D3[y, x].sum() == 0: return '.'
        if t == 'S': return str(g3 // 40)
        if t == 'D': return '%.1f' % ((g3 % 40) / 4) if g3 % 40 < 39 else '+'
        return str(r3 - 1)
    r2, g2, b2 = D2[y, x]
    if t == 'I': return '.' if D2[y, x].sum() == 0 else str(min(9, int(r2 / 255 * 10)))
    if t == 'M': return '.' if g2 == 0 else str(min(9, int(g2 / 255 * 10)))
    if t == 'N':
        if D2[y, x].sum() == 0: return '.'
        v = b2 / 255; n, f = min(((n, f) for n in range(5) for f in (0, 1)), key=lambda c: abs(min(1.0, c[0] * 0.25 + 0.1 * c[1]) - v))
        return str(n) + ('*' if f else '')
for t in tabs:
    w = 4 if t in 'LDQ' else (3 if t in 'KN' else 2)
    print('== %s %s' % (t, mz))
    print('     ' + ''.join(str(x).rjust(w)[-w:] if x % 5 == 0 else ' ' * w for x in range(x0, x1)))
    for y in range(y0, y1):
        print('%4d ' % y + ''.join(cell(t, x, y).rjust(w) for x in range(x0, x1)))

# K1646 s1: char map, base mirror ink vs a capped render (# ink, + faint, . paper, x/o = capped away, o past W)
#   python grid2.py <base.bin> <cmp.bin> x0 y0 w h
import numpy as np, sys
bp, cp = sys.argv[1], sys.argv[2]; x0, y0, w, h = map(int, sys.argv[3:7])
b = np.fromfile(bp, dtype=np.float32).reshape(h, w); c = np.fromfile(cp, dtype=np.float32).reshape(h, w)
for y in range(h):
    row = ''
    for x in range(w):
        bi, ci = b[y, x], c[y, x]
        ch = '#' if bi > 0.5 else ('+' if bi > 0.15 else '.')
        if ci < bi - 0.15: ch = 'x'
        if ci > bi + 0.15: ch = 'N'
        row += ch
    print(f'{y0+y} {row}')

# K1646 s2: decode dbg.mjs's peekk.json (the kept packed target: x = o0 ink,cov,z,w; y = o1 label rgb, a = gap factor;
# z = o2 (hi rgb, a); w = oSh) as grids of bytes over capture px (rows top-down).
#   python peekk.py <peekk.json> <field> [x0 y0 w h]   field: ink cov z w la lab hi ha sx sy sz a(the composite's border alpha)
import json, sys
J = json.load(open(sys.argv[1])); f = sys.argv[2]
W, H, X0, Y0 = J['w'], J['h'], J['x0'], J['y0']; v = J['v']
sub = [int(a) for a in sys.argv[3:7]] if len(sys.argv) > 6 else [X0, Y0, W, H]
def word(px, py, lane):  # px, py capture px; GL rows bottom-up inside the rect
    gx = px - X0; gy = (H - 1) - (py - Y0); i = (gy * W + gx) * 4 + lane; return v[i]
def byte(wd, b): return (wd >> (8 * b)) & 255
labs = {}
def val(px, py):
    x = word(px, py, 0); y = word(px, py, 1); z = word(px, py, 2); s = word(px, py, 3)
    if f in ('ink', 'cov', 'z', 'w'): return byte(x, ('ink', 'cov', 'z', 'w').index(f))
    if f == 'la': return byte(y, 3)
    if f == 'lab':
        if byte(y, 3) == 0: return '.'
        k = y & 0xffffff; labs.setdefault(k, chr(65 + len(labs))); return labs[k]
    if f == 'hi': return byte(z, 0)
    if f == 'ha': return byte(z, 3)
    if f in ('sx', 'sy', 'sz'): return byte(s, ('sx', 'sy', 'sz').index(f))
    if f == 'a':
        ink = byte(x, 0) / 255; m = byte(y, 3) / 255 if byte(y, 3) > 0 else 1.0
        return int(255 * max(0.0, min(1.0, (min(ink / m, 1.0) - 0.36) * 3.5)) * m)
sx0, sy0, sw, sh = sub
print(f'{f} x {sx0}..{sx0 + sw - 1}')
for py in range(sy0, sy0 + sh):
    print(f'{py:5d} ' + ' '.join(f'{val(px, py):>3}' for px in range(sx0, sx0 + sw)))
if labs: print('labels', {f'{k:06x}': c for k, c in labs.items()})

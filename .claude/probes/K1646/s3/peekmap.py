# K1646 s2: peek.json (dbg.mjs PEEK) as maps: python peekmap.py <peek.json> x0 y0 w h  -> ink digit, then kind/A/B per px
import sys, json
P = json.load(open(sys.argv[1])); X0, Y0, W, H = map(int, sys.argv[2:6]); n = 11
def at(x, y):
    r = P['y0'] + P['h'] - 1 - y; c = x - P['x0']
    i = n * (r * P['w'] + c); return P['v'][i:i + n]
print('ink*9:'); 
for y in range(Y0, Y0 + H): print(y, ''.join(str(min(9, max(0, int(at(x, y)[0] * 9.999)))) for x in range(X0, X0 + W)))
print('kind:A:B (nK)')
for y in range(Y0, Y0 + H): print(y, ' '.join('%d:%d:%d' % (at(x, y)[4], at(x, y)[5], at(x, y)[6]) for x in range(X0, X0 + W)))

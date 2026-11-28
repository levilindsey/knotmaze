# K1604 s11: copy of s10/cmp10.py, reading s11's out/.
# K1604 s10: compare checker results. python cmp10.py <tag> [--base m0] [--json out.json]
import sys, os, json
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
T = a[0]; BASE = opt('--base', 'm0')
def ld(t): return {(q['m'], q['x']): q for q in json.load(open(os.path.join(O, 'chk_%s.json' % t)))}
b, t = ld(BASE), ld(T)
ex = ld('exm') if os.path.exists(os.path.join(O, 'chk_exm.json')) else {}
F = ('r2', 'r2f', 'r3', 'r4l', 'r4s')
def fail(q): return q['r2'] >= 3 or q['r3'] >= 6 or q['r4l'] > 0 or q['r4s'] >= 3
keys = [k for k in t if k in b]
rows = [('A_6', 326), ('A_3', 37), ('A_3', 195), ('A_3', 292), ('A_3', 73), ('A_3', 166), ('A_3', 316), ('A_4', 301), ('A_4', 22)]
names = {('A_6', 326): 2, ('A_3', 37): 5, ('A_3', 195): 6, ('A_3', 292): 7, ('A_3', 73): 9, ('A_3', 166): 11, ('A_3', 316): 12, ('A_4', 301): 13, ('A_4', 22): 17}
out = {'tag': T, 'base': BASE}
for nm, qq in ((BASE, b), (T, t)):
    out[nm] = {'fails': sum(fail(qq[k]) for k in keys), **{f: sum(qq[k][f] for k in keys) for f in F}}
print('totals', BASE, out[BASE]); print('totals', T, out[T])
print('Levi rows (r2 r2f r3 r4l r4s, fail):')
for k in rows:
    if k in t: print('  row %2d %s x%d  %s %s %s -> %s %s %s' % (names[k], k[0], k[1], BASE, [b[k][f] for f in F], fail(b[k]), T, [t[k][f] for f in F], fail(t[k])))
nf = sorted(k for k in keys if fail(t[k]) and not fail(b[k])); fx = sorted(k for k in keys if fail(b[k]) and not fail(t[k]))
print('new fails', len(nf)); [print('  ', k, BASE, [b[k][f] for f in F], '->', [t[k][f] for f in F]) for k in nf]
print('fixed', len(fx))
w = sorted(keys, key=lambda k: -(t[k]['r4l'] - b[k]['r4l']) * 100 - (t[k]['r4s'] - b[k]['r4s']))
print('worse r4:', [(k, b[k]['r4l'], b[k]['r4s'], '->', t[k]['r4l'], t[k]['r4s']) for k in w[:14] if (t[k]['r4l'], t[k]['r4s']) > (b[k]['r4l'], b[k]['r4s'])])
print('largest r2 left:', [(k, t[k]['r2'], b[k]['r2'], ex.get(k, {}).get('r2')) for k in sorted(keys, key=lambda k: -t[k]['r2'])[:16]])
out['newFails'] = [list(k) for k in nf]; out['fixed'] = [list(k) for k in fx]
if '--json' in a: json.dump(out, open(opt('--json', ''), 'w'), indent=1)

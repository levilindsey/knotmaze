# K1604 s14: gapmir14 --diag output as maps. python diagmap.py <d.json> [maps: ink,lab,wm,iw,kind,g] [--at x:y,...]
#   ink: mirror ink 0-9; lab: label chain (a letter per chain, legend printed); wm: own window wm (+ = >0.07, digit = wm/0.07*9, - <= 0);
#   iw: the min inherited wm on the pixel (. none); kind: p piece, c corner, f fan own, r fringe; g: outline cut 0-9
import sys, json
a = sys.argv[1:]
D = json.load(open(a[0])); maps = (a[1] if len(a) > 1 and not a[1].startswith('--') else 'ink,lab,iw').split(',')
R = {(r['x'], r['y']): r for r in D['rows']}; cx, cy, hf = D['cx'], D['cy'], D['hf']
labs = sorted({r['lab'] for r in D['rows'] if r['lab'] is not None and r['lab'] >= 0}); L = {c: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] for i, c in enumerate(labs)}
print('labels', {v: k for k, v in L.items()})
def ch(r, m):
    if m == 'ink': v = r['ink']; return ' ' if v < 0.05 else str(min(9, int(v * 9 + 0.5)))
    if m == 'ink0': v = r['ink0']; return ' ' if v < 0.05 else str(min(9, int(v * 9 + 0.5)))
    if m == 'g': v = r['g'][0]; return ' ' if v < 0.05 else str(min(9, int(v * 9 + 0.5)))
    if m == 'lab': return '.' if r['lab'] is None or r['lab'] < 0 else L[r['lab']]
    if m == 'kind': k = r['kind'] or ''; return 'p' if k.startswith('piece') else 'c' if k.startswith('corner') else 'f' if k.startswith('fan') else 'r' if k.startswith('no label') else '.'
    if m == 'wm':
        w = r['wm']
        if w is None: return '.'
        return '-' if w <= 0 else '+' if w > 0.07 else str(int(w / 0.07 * 9))
    if m == 'iw':
        if not r['inh']: return '.'
        w = min(r['inh'].values()); return '-' if w <= 0 else '+' if w > 0.07 else str(int(w / 0.07 * 9))
    return '?'
for m in maps:
    print('==', m, 'x from', cx - hf)
    for y in range(cy - hf, cy + hf + 1):
        print('%5d %s' % (y, ''.join(ch(R[(x, y)], m) for x in range(cx - hf, cx + hf + 1))))
if '--at' in a:
    for pt in a[a.index('--at') + 1].split(','):
        x, y = map(int, pt.split(':')); r = R[(x, y)]
        print(json.dumps({k: r[k] for k in ('x', 'y', 'ink0', 'ink', 'g', 'lab', 'kind', 'labArc', 'wm', 'cS', 'inh', 'cuts', 'farI')}))

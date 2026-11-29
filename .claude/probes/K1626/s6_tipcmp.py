# K1626 s6: s5_tip.ts outputs, master | s6: per maze, the worst change of each tip number (eyes matched by
# name, arms by index), and the eyes that narrowed by more than a bound.
#   python .claude/probes/K1626/s6_tipcmp.py <tip_m.json> <tip_s6.json>
import json, sys
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
def walk(x, path=()):
    if isinstance(x, dict):
        for k, v in x.items(): yield from walk(v, path + (k,))
    elif isinstance(x, list):
        for i, v in enumerate(x): yield from walk(v, path + (i,))
    elif isinstance(x, (int, float)): yield path, x
for m in a:
    if m not in b: continue
    A = dict(walk(a[m])); B = dict(walk(b[m]))
    worst = {}
    for p, v in A.items():
        if p not in B: continue
        key = str(p[-1])
        d = B[p] - v
        if key not in worst or d < worst[key][0]: worst[key] = (d, p)
    print(m, {k: (round(v[0], 3), '/'.join(map(str, v[1][:-1]))) for k, v in worst.items() if k[:1] == 'w' or 'tip' in k or 'eye' in k})

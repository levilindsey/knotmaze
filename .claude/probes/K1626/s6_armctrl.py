# K1626 s6: the junction arms under the clear distance (s6_census.ts json), by the pass's ctrl distance from
# the joint. ctrlDist 2.0 = the pass never left its lattice slot (one corridor pitch from the joint).
#   python -I .claude/probes/K1626/s6_armctrl.py <dir> [maze ...] [--clear 1.5]
import json, sys
args = [a for a in sys.argv[1:] if not a.startswith('--')]
clear = float(sys.argv[sys.argv.index('--clear') + 1]) if '--clear' in sys.argv else 1.5
if '--clear' in sys.argv: args.remove(str(sys.argv[sys.argv.index('--clear') + 1]))
d = args[0]
for m in args[1:] or ['A_3', 'A_4', 'A_6', 'L']:
    J = json.load(open(f'{d}/{m}.json'))
    arms = J['m0']['arms']
    seen = set(); under = []
    for a in arms:
        if a.get('x') is None or a['arcW'] >= clear: continue
        k = (a['j'], a['chain'], a['slot'], a['dir'])
        if k in seen: continue
        seen.add(k); under.append(a)
    b = {'<1.9': 0, '1.9-2.1': 0, '2.1-2.4': 0, '>=2.4': 0}
    for a in under:
        c = a['ctrlDist']
        b['<1.9' if c < 1.9 else '1.9-2.1' if c < 2.1 else '2.1-2.4' if c < 2.4 else '>=2.4'] += 1
    ex = sum(1 for a in under if abs(a['ctrlDist'] - 2) < 1e-6)
    print(f"{m}: arms under {clear} w {len(under)}; by ctrl from the joint {b}; exactly 2.0 (never slid) {ex}")

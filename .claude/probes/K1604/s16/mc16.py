# K1604 s16: the bake's per-arm MC flag ("master's hard gate cuts this window somewhere") against the places' classes.
# Runs gapmir16 --bake per maze (env K16_MC* pass through) to out/bake16<tag>_<maze>.json, then per place and (E, O, x)
# group that version 1 adds cut to: the arms of that (E, O, x) with their mc, mcBest (the highest e = zN - key - zt where
# the cut passes MC_TH) and mcN (border samples that passed the cut floor).
#   python mc16.py [--tag t] [--rerun]
import json, os, subprocess, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); S14 = os.path.join(here, '..', 's14', 'out'); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
TAG = opt('--tag', '')
exec(open(os.path.join(here, 'places16.py')).read())
env = dict(os.environ, K14_SIDE='arc', K14_LZ='0.4', K14_NS='4', K14_EZ='0.2', K14_JA='9,10,11,12', K16_G='0')
procs = []
for m in ['A_3', 'A_4', 'A_6']:
    f = os.path.join(O, 'bake16%s_%s.json' % (TAG, m))
    if os.path.exists(f) and '--rerun' not in a: continue
    cap = os.path.join(S14, 'mnow', m)
    procs.append(subprocess.Popen(['npx.cmd', 'tsx', os.path.join(here, 'gapmir16.mts'), cap, cap, 's14', '--bake', f], env=env, cwd=here, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT))
for p in procs: p.wait()
B = {m: json.load(open(os.path.join(O, 'bake16%s_%s.json' % (TAG, m)))) for m in ['A_3', 'A_4', 'A_6']}
for m in B: print(m, 'arms', len(B[m]['items']), 'mc=1', sum(1 for q in B[m]['items'] if q['mc']))
for cls, nm, m, x, y in P:
    D = json.load(open(os.path.join(O, 'dg16_%s.json' % nm))); G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f: continue
            ad = f['cut'] - (f['cut0'] if f['e'] > 0 else 0.0)
            if ad > 0.03: G[(r['lab'], f['o'], f['x'])] = G.get((r['lab'], f['o'], f['x']), 0) + 1
    out = []
    for (E, o, xi), n in sorted(G.items(), key=lambda kv: -kv[1]):
        if n < 3: continue
        arms = [q for q in B[m]['items'] if q['E'] == E and q['O'] == o and q['x'] == xi]
        out.append('E%d O%d x%d n%d: %s' % (E, o, xi, n, ' '.join('[%s mc%d best %.3f N%d]' % (q['side'], q['mc'], q['mcBest'], q['mcN']) for q in arms) or 'no arm'))
    print('%-6s %-8s %s' % (cls, nm, ' | '.join(out) if out else '(no v1 add)'))

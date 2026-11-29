# K1626 s6: room per short arm - can the lattice give a crossing `clear` widths from its joint at all?
#   python .claude/probes/K1626/s6_room.py <json> [m0|m1] [clearW=1.5] [minSep=1.6]
# Walks each short arm's chain from the joint to the next joint slot (any junction) or open end; with n passes
# in L ctrl, the best both-ends gap if the passes pack at minSep is (L-(n-1)*minSep)/2 (one end only when the
# far side is an open end). Converted to widths by the arm's own arc per ctrl. 'room' = that best >= clear.
import json, math, sys
from collections import Counter
D = json.load(open(sys.argv[1])); key = sys.argv[2] if len(sys.argv) > 2 else 'm0'
clear = float(sys.argv[3]) if len(sys.argv) > 3 else 1.5
msep = float(sys.argv[4]) if len(sys.argv) > 4 else 1.6
tw = D['tw']; chains = D['chains']; brk = D['brk']; M = D[key]
passes = {}
for x in D['xs']:
    for side in ('over', 'under'):
        p = x[side]; passes.setdefault(p['chain'], []).append(p['ctrl'])
joints = {}
for J in D['juncs']:
    for c, s in J['members']: joints.setdefault(c, []).append(s)
out = Counter(); rows = []
for a in M['arms']:
    if a.get('x') is None or a['arcW'] >= clear: continue
    c, s, d = a['chain'], a['slot'], a['dir']; n = len(chains[c]); b = brk[c]
    far = None; kind = 'open'
    for sj in joints.get(c, []):
        dd = ((sj - s) * d) % n
        if 0.5 < dd and (far is None or dd < far): far = dd; kind = 'joint'
    if b >= 0:
        dd = ((b + 0.5 - s) * d) % n
        if far is None or dd < far: far = dd; kind = 'open'
    if far is None: far = n; kind = 'loop'
    ps = sorted(((pc - s) * d) % n for pc in passes.get(c, []))
    ps = [q for q in ps if 0.01 < q < far]
    k = len(ps); perc = a['arcW'] * tw / max(1e-6, a['ctrlDist']) / tw  # widths per ctrl
    if kind == 'joint': best = (far - (k - 1) * msep) / 2
    else: best = far - (k - 1) * msep  # open/loop far side: all slack can go to the joint end
    bestW = best * perc
    cls = 'room' if bestW >= clear else 'noroom'
    out[(kind, cls)] += 1
    rows.append((a['arcW'], kind, cls, round(far, 2), k, round(bestW, 2), a))
print(f"{D['name']} {key} arms<{clear}w {len(rows)}: " + ' '.join(f'{k[0]}/{k[1]}:{v}' for k, v in sorted(out.items())))
print(f"  with room: {sum(1 for r in rows if r[2]=='room')}  without: {sum(1 for r in rows if r[2]=='noroom')}")
if len(sys.argv) > 5:
    for r in sorted(rows, key=lambda r: r[0])[:int(sys.argv[5])]:
        a = r[6]; print(f"  J{a['j']} c{a['chain']}@{a['slot']} d{a['dir']:+d} X{a['x']} arc {a['arcW']}w {r[1]} far {r[3]} passes {r[4]} best {r[5]}w {r[2]}")

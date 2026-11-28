import json, sys
S = sys.argv[1]; O = S + '/out'; O2 = S + '/out5ad'
C = {(q['m'], q['x']): q for q in json.load(open(O2 + '/chk_port.json'))}
F = ('r2', 'r2f', 'r3', 'r4l', 'r4s')
L = [dict(p, head='stage 10 new fail.  ' + p['head']) for p in json.load(open(O + '/places11_new11.json'))]
for m, x in (('A_5', 166), ('A_d', 246), ('A_d', 307), ('A_d', 333), ('A_d', 352)):
    q = C[(m, x)]; L.append({'m': m, 'x': q['cx'], 'y': q['cy'], 'head': 'port-only new fail (the mirror passes).  %s x%d  port %s' % (m, x, [q[f] for f in F])})
L.append({'m': 'A_d', 'x': 1490.8, 'y': 567.7, 'head': 'three-over point.  A_d end chain 12 (k 10..31): overs 33 on the right border, 50 and 53 on the left'})
L.append({'m': 'A_d', 'x': 1587.2, 'y': 1430.5, 'head': 'three-over point.  A_d end chain 24 (k 0..27): overs 57 and 81 on the right border, 68 on the left'})
json.dump(L, open(O2 + '/places11_5ad.json', 'w'), indent=1)
json.dump([{'m': 'A_4', 'x': 1505.6, 'y': 1240.5, 'head': 'three-over point.  A_4 end chain 19 (k 0..26): over 6 on the left border, 39 and 54 on the right'}], open(O + '/places11_three.json', 'w'))
print(len(L))
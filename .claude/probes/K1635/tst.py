# K1635 s1: run finder (a) and/or (b) on capture dirs, print the hits (optionally only near x,y)
import sys, json, find as F
which = sys.argv[1]; dirs = sys.argv[2:]
for d in dirs:
    sc, ink, v, dpr = F.load(d); ch = []
    for c in sc['chains']:
        S, X, Y, tx, ty, T = F.resample(c['pts'], c['closed']); ch.append(dict(S=S, X=X, Y=Y, tx=tx, ty=ty, T=T, closed=c['closed']))
    if 'a' in which:
        A = F.findA(sc, ink, v, dpr, ch, F.cover(ch, sc['look']['halfWidth']))
        print(d[-12:], 'a', len(A), [(int(a['x']), int(a['y']), a['grey'], a['med']) for a in A])
    if 'b' in which:
        B, _ = F.findB(sc, ink, v, dpr)
        print(d[-12:], 'b', len(B), [(int(b['x']), int(b['y'])) for b in B][:40])

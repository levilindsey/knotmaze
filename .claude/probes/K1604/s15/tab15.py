# K1604 s15: the step 1 signal table (markdown) from out/ana15.json: per place, each (E, O, x) group whose version 1 cut
# changes >= 5 real pixels. python tab15.py > out/tab15.md
import json, os
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
R = json.load(open(os.path.join(O, 'ana15.json')))
r = lambda q, i=1: '%.2f' % q[i] if q else '-'
rng = lambda q: '%.2f-%.2f' % (q[0], q[2]) if q else '-'
print('| place | class | E / O / x | v1 px | master cut above gate: px (in E ink) | master hard step px (in E ink) | arc from junction t | arc along O from x | sin E,O | dEO at master cut | dEO at v1 adds |')
print('|---|---|---|---|---|---|---|---|---|---|---|')
for o in R:
    gs = [g for g in sorted(o['groups'], key=lambda g: -g['addOnReal']) if g['addOnReal'] >= 5]
    if not gs:
        print('| %s %s (%d,%d) | %s | none | %d | | | | | | | |' % (o['nm'], o['m'], o['x'], o['y'], o['cls'], o['realPx'])); continue
    for g in gs:
        print('| %s %s (%d,%d) | %s | E%d / O%d / x%d | %d | %d (%d) | %d (%d) | %s | %s | %s | %s | %s |' % (
            o['nm'], o['m'], o['x'], o['y'], o['cls'], g['E'], g['O'], g['x'], g['addOnReal'], g['mCutPx'], g['mInk'], g['stepPx'], g['stepInk'],
            rng(g['t']), r(g['dsX']), r(g['sT']), r(g['dEOm']), rng(g['dEO'])))

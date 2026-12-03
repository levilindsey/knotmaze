# K1604 s17: two gapmir17 --diag maps of one window (K17_OWN=0 before, 1 after): per pixel whose ink moved by more
# than TH, the label chain and kind, the slot (cS), the inherited overs (inh) and the cutting terms before and after.
#   python cmpdg17.py <before.json> <after.json> [TH=0.03]
import json, sys
A = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2])); TH = float(sys.argv[3]) if len(sys.argv) > 3 else 0.03
n = 0
for ra, rb in zip(A['rows'], B['rows']):
    if abs(rb['ink'] - ra['ink']) <= TH: continue
    n += 1
    print('(%d,%d) ink0 %.2f ink %.2f -> %.2f lab c%s %s arc %s cS %s' % (ra['x'], ra['y'], ra['ink0'], ra['ink'], rb['ink'], ra['lab'], ra['kind'], ra.get('labArc'), ra['cS']))
    print('    before inh %s far %s farI %s cuts %s' % (ra['inh'], ra['far'], ra['farI'], ra['cuts']))
    print('    after  inh %s far %s farI %s cuts %s' % (rb['inh'], rb['far'], rb['farI'], rb['cuts']))
print('pixels moved', n, 'of', len(A['rows']))

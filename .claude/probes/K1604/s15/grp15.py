# K1604 s15: the bake's record for each (E, O, x) group ana15 found adding visible cut: the junction, its arms, the bake
# item's fields, and how E, O and U relate in the crossing diagram. python grp15.py [--min 10]
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out'); S14 = os.path.join(here, '..', 's14', 'out')
a = sys.argv[1:]; MIN = int(a[a.index('--min') + 1]) if '--min' in a else 10
R = json.load(open(os.path.join(O, 'ana15.json')))
B = {m: json.load(open(os.path.join(O, 'bake_%s.json' % m))) for m in ('A_3', 'A_4', 'A_6')}
SC = {m: json.load(open(os.path.join(S14, 'mnow', m, 'scene_gf.json'))) for m in ('A_3', 'A_4', 'A_6')}
for o in R:
    for g in o['groups']:
        if g['addOnReal'] < MIN or g['E'] < 0: continue
        m = o['m']; sc = SC[m]; XS = sc.get('crossings', []); JS = sc.get('junctions', [])
        its = [it for it in B[m]['items'] if it['x'] == g['x'] and it['E'] == g['E'] and it['O'] == g['O']]
        X = XS[g['x']]; ov, un = (X['a'], X['b']) if X['over'] == 'a' else (X['b'], X['a'])
        EO = [i for i, x in enumerate(XS) if {x['a']['chain'], x['b']['chain']} == {g['E'], g['O']}]
        for it in its:
            J = JS[it['jn']]; arms = ['%s%d' % (ar['kind'][0], ar['chain']) for ar in J.get('arms', [])]
            print('%-6s %-8s E%-3d O%-3d U%-3d x%-4d j%-3d arms %-22s | ds %6.3f side %s tLast %6.3f tEnd %6.3f code0 %d sinX %.3f sinE %.3f dJ %.3f cJ %.3f tE0 %.3f | O in J %d | E-O crossings %s' % (
                o['cls'], o['nm'], g['E'], g['O'], it['U'], g['x'], it['jn'], ','.join(arms), it['ds'], it['side'], it['tLast'], it['tEnd'], it['code0'], it['sinX'], it['sinE'],
                it['dJ'], it['cJ'], it['tE0'], int(any(ar['chain'] == g['O'] for ar in J.get('arms', []))), EO))

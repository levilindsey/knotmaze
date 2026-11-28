# K1604 s11: copy of s10/places10.py, reading s11's out/.
# K1604 s10: the page place lists. python places10.py [--tag inh]
# Writes out/places10_rows.json and _flecks.json (stage 9's lists, copied), _diff.json (the 12 largest clusters of
# pixels the rule changed, away from those 18 places: changed pixels binned into 24 px cells, cells joined 8-connected,
# ranked by changed px) and _par.json (the merged wedges, rows 7, 12, 17, and the near-parallel arms: bake items with
# parallel true and at least 20 changed px within 40 px of the crossing, the four with the smallest sinE).
import sys, os, json, shutil
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
S9 = os.path.join(here, '..', '..', '..', '..', '..', 'k1604-s9', '.claude', 'probes', 'K1604', 's9', 'out')
a = sys.argv[1:]; TAG = a[a.index('--tag') + 1] if '--tag' in a else 'inh'
MZ = ['A_3', 'A_4', 'A_6']
rows = json.load(open(os.path.join(S9, 'places9_rows.json'))); fl = json.load(open(os.path.join(S9, 'places9_flecks.json')))
json.dump(rows, open(os.path.join(O, 'places10_rows.json'), 'w'), indent=1); json.dump(fl, open(os.path.join(O, 'places10_flecks.json'), 'w'), indent=1)
used = [(p['m'], p['x'], p['y']) for p in rows + fl]
chk = {(q['m'], q['x']): q for q in json.load(open(os.path.join(O, 'chk_%s.json' % TAG)))}
cl = []
for m in MZ:
    c = np.load(os.path.join(O, 'tmp_%s' % m, 'ch_%s.npy' % TAG)); c = c[np.abs(c[:, 2]) > 30]
    C = 24; cx, cy = c[:, 0] // C, c[:, 1] // C; cells = {}
    for i, k in enumerate(zip(cx.tolist(), cy.tolist())): cells.setdefault(k, []).append(i)
    seen = set()
    for k0 in cells:
        if k0 in seen: continue
        st = [k0]; seen.add(k0); idx = []
        while st:
            k = st.pop(); idx += cells[k]
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (k[0] + dx, k[1] + dy)
                    if n in cells and n not in seen: seen.add(n); st.append(n)
        p = c[idx]; w = np.abs(p[:, 2]).astype(float)
        x, y = float((p[:, 0] * w).sum() / w.sum()), float((p[:, 1] * w).sum() / w.sum())
        if any(mm == m and np.hypot(x - ux, y - uy) < 90 for mm, ux, uy in used): continue
        near = sorted((np.hypot(q['cx'] - x, q['cy'] - y), k[1]) for k, q in chk.items() if k[0] == m)[:1]
        cl.append({'m': m, 'x': x, 'y': y, 'n': len(idx), 'xn': near[0][1] if near else -1})
cl.sort(key=lambda d: -d['n'])
diff = [{'m': d['m'], 'x': d['x'], 'y': d['y'], 'head': 'changed %d.  %s near x%d (%d px changed)' % (i + 1, d['m'], d['xn'], d['n'])} for i, d in enumerate(cl[:12])]
json.dump(diff, open(os.path.join(O, 'places10_diff.json'), 'w'), indent=1)
par = [dict(p, head=p['head'] + '  (merged wedge)') for p in rows if any(s in p['head'] for s in ('row 7.', 'row 12.', 'row 17.'))]
pc = []
for m in MZ:
    b = json.load(open(os.path.join(O, 'bake_%s.json' % m))); c = np.load(os.path.join(O, 'tmp_%s' % m, 'ch_%s.npy' % TAG))
    for it in b['items']:
        if not it.get('parallel') or (m, it['x']) not in chk: continue
        q = chk[(m, it['x'])]; n = int((np.hypot(c[:, 0] - q['cx'], c[:, 1] - q['cy']) < 40).sum())
        pc.append((n, m, it['x'], q['cx'], q['cy'], it['sinE'], it['sinX']))
pc = [t for t in pc if t[0] >= 20]; pc.sort(key=lambda t: t[5]); done = {('A_3', 292), ('A_3', 316), ('A_4', 22)}
for n, m, x, cx, cy, se, sx in pc:
    if (m, x) in done: continue
    done.add((m, x)); par.append({'m': m, 'x': cx, 'y': cy, 'head': 'parallel arm.  %s x%d  sinE %.3f sinX %.3f (%d px changed)' % (m, x, se, sx, n)})
    if len(par) >= 7: break
json.dump(par, open(os.path.join(O, 'places10_par.json'), 'w'), indent=1)
for nm, L in (('rows', rows), ('flecks', fl), ('diff', diff), ('par', par)): print(nm, len(L), [p['head'] for p in L])

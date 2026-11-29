# K1604 s15 step 1: what separates version 1's good places from the broken ones, observed in the mirror.
# For each place: gapmir15 --diag (mode s14, K14_SIDE=arc LZ 0.4 NS 4 EZ 0.2, no J-end fade = d8312b3a9's lkInhRz) over a
# window, then per (label chain E, inherited over O) the far term's master cut (cut0 where e > 0), version 1's (cut0 * rz),
# the pixels version 1 adds cut on, and at those: e (O's depth less key + zt), best (arc along O to its rise), t (arc
# along E from the junction), the arc along O from the crossing, the nearest master-cut pixel of the same (E, O), and
# whether master's cut of the same (E, O) has a hard step (a gate edge with cut0 >= 0.25 on both sides).
#   python ana15.py [--hf 30] [--par 6] [--only name,...]  -> out/ana15.json, a table on stdout
import json, os, subprocess, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); S14 = os.path.join(here, '..', 's14', 'out'); O = os.path.join(here, 'out')
os.makedirs(O, exist_ok=True)
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
HF = int(opt('--hf', '30')); PAR = int(opt('--par', '6')); ONLY = opt('--only', '')
TB = opt('--b', 's14')
P = [
 ('good', 'r11', 'A_3', 1321, 1497), ('good', 'r12', 'A_3', 1854, 1526), ('good', 'r13', 'A_4', 1299, 225), ('good', 'r17', 'A_4', 2264, 439),
 ('good', 'k106', 'A_4', 2111, 374), ('good', 'k298', 'A_3', 1693, 617), ('good', 'k61', 'A_4', 1290, 1615), ('good', 'k348', 'A_3', 1380, 835),
 ('keep', 'r2', 'A_6', 1899, 790), ('keep', 'r5', 'A_3', 2274, 523), ('keep', 'r6', 'A_3', 1265, 787), ('keep', 'r9', 'A_3', 926, 1134),
 ('broken', 'a3V', 'A_3', 870, 704), ('broken', 'a3hook', 'A_3', 1042, 1527), ('broken', 'a4loop', 'A_4', 2035, 150), ('broken', 'a4j1221', 'A_4', 1221, 563),
 ('broken', 'a4j1778', 'A_4', 1778, 1579), ('broken', 'a4j2022', 'A_4', 2022, 543), ('broken', 'a6_899', 'A_6', 899, 843), ('broken', 'a6_883a', 'A_6', 883, 1015),
 ('broken', 'a6_1500', 'A_6', 1500, 1098), ('broken', 'a6_1274', 'A_6', 1274, 1156), ('broken', 'a6_883b', 'A_6', 883, 1544),
 ('susp', 'a4_1103', 'A_4', 1103, 162), ('susp', 'a4_1950', 'A_4', 1950, 1287), ('susp', 'a6_2288', 'A_6', 2288, 653),
]
if ONLY: P = [p for p in P if p[1] in ONLY.split(',')]
env = dict(os.environ, K14_SIDE='arc', K14_LZ='0.4', K14_NS='4', K14_EZ='0.2', K14_JA='9,10,11,12')
procs = []
for cls, nm, m, x, y in P:
    f = os.path.join(O, 'dg_%s.json' % nm)
    if os.path.exists(f) and '--rerun' not in a: continue
    cap = os.path.join(S14, 'mnow', m)
    procs.append(subprocess.Popen(['npx.cmd', 'tsx', os.path.join(here, 'gapmir15.mts'), cap, cap, 's14', '--diag', str(x), str(y), str(HF), f], env=env, cwd=here, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT))
    if len(procs) >= PAR:
        for p in procs: p.wait()
        procs = []
for p in procs: p.wait()
res = []
for cls, nm, m, x, y in P:
    D = json.load(open(os.path.join(O, 'dg_%s.json' % nm)))
    W = 2 * HF + 1
    A0 = np.asarray(Image.open(os.path.join(S14, 'mnow', m, 'gf_b2.png')).convert('L')).astype(int)[y - HF:y + HF + 1, x - HF:x + HF + 1]
    B0 = np.asarray(Image.open(os.path.join(S14, TB, m, 'gf_b2.png')).convert('L')).astype(int)[y - HF:y + HF + 1, x - HF:x + HF + 1]
    real = np.abs(A0 - B0) > 2
    # per (E, O): grids of master cut, v1 cut, cut0, e, best, t, dsX
    G = {}; INK0 = np.zeros((W, W))
    for r in D['rows']:
        i, j = r['y'] - (y - HF), r['x'] - (x - HF); INK0[i, j] = r['ink0']
        if not r['farI']: continue
        for f in r['farI']:
            if 'cut0' not in f: continue
            k = (r['lab'], f['o'], f['x'])
            if k not in G: G[k] = {n: np.full((W, W), np.nan) for n in ('m', 'v', 'c0', 'e', 'b', 't', 'dsx', 'd', 'sT', 'sN', 'dEO', 'dE')}; G[k]['uX'] = f.get('uX'); G[k]['rt'] = f.get('rt')
            g = G[k]; g['c0'][i, j] = f['cut0']; g['e'][i, j] = f['e']; g['b'][i, j] = f['best']; g['t'][i, j] = f['t']; g['d'][i, j] = f['d']
            g['sT'][i, j] = f.get('sT', np.nan); g['sN'][i, j] = f['sN']; g['dEO'][i, j] = f.get('dEO', np.nan); g['dE'][i, j] = f.get('dE', np.nan)
            g['m'][i, j] = f['cut0'] if f['e'] > 0 else 0.0; g['v'][i, j] = f['cut']
            g['dsx'][i, j] = abs(f['sN'] - f['sX']) if f.get('sX') is not None else np.nan
    out = {'cls': cls, 'nm': nm, 'm': m, 'x': x, 'y': y, 'realPx': int(real.sum()), 'groups': []}
    for k, g in G.items():
        add = np.nan_to_num(g['v']) - np.nan_to_num(g['m']) > 0.05
        if not add.any(): continue
        mc = np.nan_to_num(g['m']) >= 0.25
        ys, xs = np.nonzero(add); my, mx = np.nonzero(mc)
        dist = [float(np.min(np.hypot(my - yy, mx - xx))) if len(mx) else 999.0 for yy, xx in zip(ys, xs)]
        # master's hard step: a master-cut pixel 8-adjacent to a gate-blocked pixel (e <= 0) of the same (E, O) with cut0 >= 0.25
        blk = (np.nan_to_num(g['e'], nan=1) <= 0) & (np.nan_to_num(g['c0']) >= 0.25)
        step = 0; stepVis = 0; stepInk = 0; pale = A0 > 140
        # on ink: the field inks the pixel before any gap cut (ink0 > 0.5), so master's pale there is its cut, not paper
        ink = INK0 > 0.5
        for yy, xx in zip(my, mx):
            if blk[max(yy - 1, 0):yy + 2, max(xx - 1, 0):xx + 2].any():
                step += 1; stepVis += int(pale[yy, xx]); stepInk += int(pale[yy, xx] and ink[yy, xx])
        mVis = int((mc & pale).sum()); mInk = int((mc & pale & ink).sum())
        q = lambda n: [round(float(np.nanmin(g[n][add])), 3), round(float(np.nanmedian(g[n][add])), 3), round(float(np.nanmax(g[n][add])), 3)]
        out['groups'].append({'E': k[0], 'O': k[1], 'x': k[2], 'U': g['uX'], 'addPx': int(add.sum()), 'addMax': round(float((np.nan_to_num(g['v']) - np.nan_to_num(g['m']))[add].max()), 3),
            'addOnReal': int((add & real).sum()), 'mCutPx': int(mc.sum()), 'mMax': round(float(np.nanmax(g['m'])), 3) if np.isfinite(g['m']).any() else None,
            'distMed': round(float(np.median(dist)), 1), 'distMax': round(float(np.max(dist)), 1), 'distMin': round(float(np.min(dist)), 1), 'stepPx': step,
            'e': q('e'), 'best': q('b'), 't': q('t'), 'dsX': q('dsx'), 'd': q('d'), 'c0': q('c0'), 'sT': q('sT'), 'rt': g['rt'],
            'sTm': round(float(np.nanmedian(g['sT'][mc])), 3) if mc.any() else None,
            # how far O's near point moves per unit of E's arc over the added pixels (1 = O runs alongside E, 0 = O crosses it)
            'slope': round(float(np.polyfit(g['t'][add], g['sN'][add], 1)[0]), 3) if add.sum() > 3 and np.ptp(g['t'][add]) > 0.02 else None,
            'tSpan': round(float(np.ptp(g['t'][add])), 3), 'sNSpan': round(float(np.ptp(g['sN'][add])), 3),
            'mVis': mVis, 'stepVis': stepVis, 'mInk': mInk, 'stepInk': stepInk, 'addInk': int((add & real & ink).sum()), 'dEO': q('dEO'), 'dEOm': [round(float(np.nanmin(g['dEO'][mc])), 3), round(float(np.nanmedian(g['dEO'][mc])), 3), round(float(np.nanmax(g['dEO'][mc])), 3)] if mc.any() else None, 'dE': q('dE'), 'dM': [round(float(np.nanmin(g['d'][mc])), 3), round(float(np.nanmedian(g['d'][mc])), 3)] if mc.any() else None})
    res.append(out)
json.dump(res, open(os.path.join(O, 'ana15.json'), 'w'), indent=1)
for o in res:
    print('%-6s %-8s %s (%d,%d) realPx %d' % (o['cls'], o['nm'], o['m'], o['x'], o['y'], o['realPx']))
    for g in sorted(o['groups'], key=lambda g: -g['addPx']):
        if '--short' in a:
            if g['addOnReal'] >= 5: print('   E%-3s O%-3s x%-4s add onReal %4d inInk %4d | mCut %4d vis %4d inInk %4d | step %3d vis %3d inInk %3d | dEO add %s mcut %s | sT %s' % (
                g['E'], g['O'], g['x'], g['addOnReal'], g['addInk'], g['mCutPx'], g['mVis'], g['mInk'], g['stepPx'], g['stepVis'], g['stepInk'], g['dEO'], g['dEOm'], g['sT']))
            continue
        print('   E%-3s O%-3s x%-4s U%-4s add %4d (onReal %4d) | mCut %4d vis %4d | step %3d vis %3d | dEO add %s mcut %s | dE add %s | sT add %s mcut %s | e %s best %s t %s' % (
            g['E'], g['O'], g['x'], g['U'], g['addPx'], g['addOnReal'], g['mCutPx'], g['mVis'], g['stepPx'], g['stepVis'], g['dEO'], g['dEOm'], g['dE'], g['sT'], g['sTm'], g['e'], g['best'], g['t']))

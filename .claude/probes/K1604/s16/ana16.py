# K1604 s16: ana15's diag windows with gapmir16 (version 1 = mode s14, K14_SIDE=arc LZ 0.4 NS 4 EZ 0.2, plus the probe record
# g16), then per place and (E, O, x) group: version 1's added cut over master's far term, and what the probe guard keeps of
# it for each margin M (gv = 1 - ss(H + M - aa, H + M + aa, dE at the probe)).
#   python ana16.py [--hf 30] [--par 6] [--only a,b] [--rerun] [--ms 0,0.05,0.1] [--x]   -> out/dg16_<name>.json, table on stdout
import json, os, subprocess, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); S14 = os.path.join(here, '..', 's14', 'out'); O = os.path.join(here, 'out')
os.makedirs(O, exist_ok=True)
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
HF = int(opt('--hf', '30')); PAR = int(opt('--par', '6')); ONLY = opt('--only', '')
MS = [float(x) for x in opt('--ms', '-0.1,0,0.05,0.1,0.2').split(',')]; KEY = 'dEx' if '--x' in a else 'dEq'
P = [
 ('good', 'r11', 'A_3', 1321, 1497), ('good', 'r12', 'A_3', 1854, 1526), ('good', 'r13', 'A_4', 1299, 225), ('good', 'r17', 'A_4', 2264, 439),
 ('good', 'k106', 'A_4', 2111, 374), ('good', 'k298', 'A_3', 1693, 617), ('good', 'k61', 'A_4', 1290, 1615), ('good', 'k348', 'A_3', 1380, 835),
 ('keep', 'r2', 'A_6', 1899, 790), ('keep', 'r5', 'A_3', 2274, 523), ('keep', 'r6', 'A_3', 1265, 787), ('keep', 'r9', 'A_3', 926, 1134),
 ('join', 'a4j1221', 'A_4', 1221, 563), ('join', 'a4j1778', 'A_4', 1778, 1579), ('join', 'a4j2022', 'A_4', 2022, 543), ('join', 'a6_883a', 'A_6', 883, 1015), ('join', 'a6_1274', 'A_6', 1274, 1156),
 ('nomc', 'a4loop', 'A_4', 2035, 150), ('nomc', 'a6_899', 'A_6', 899, 843), ('nomc', 'a6_1500', 'A_6', 1500, 1098), ('nomc', 'a6_883b', 'A_6', 883, 1544), ('nomc', 'a4_1103', 'A_4', 1103, 162), ('nomc', 'a6_2288', 'A_6', 2288, 653),
 ('touch', 'a3V', 'A_3', 870, 704), ('touch', 'a3hook', 'A_3', 1042, 1527), ('touch', 'a4_1950', 'A_4', 1950, 1287),
]
if ONLY: P = [p for p in P if p[1] in ONLY.split(',')]
env = dict(os.environ, K14_SIDE='arc', K14_LZ='0.4', K14_NS='4', K14_EZ='0.2', K14_JA='9,10,11,12', K16_G='0')
procs = []
for cls, nm, m, x, y in P:
    f = os.path.join(O, 'dg16_%s.json' % nm)
    if os.path.exists(f) and '--rerun' not in a: continue
    cap = os.path.join(S14, 'mnow', m)
    procs.append(subprocess.Popen(['npx.cmd', 'tsx', os.path.join(here, 'gapmir16.mts'), cap, cap, 's14', '--diag', str(x), str(y), str(HF), f], env=env, cwd=here, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT))
    if len(procs) >= PAR:
        for p in procs: p.wait()
        procs = []
for p in procs: p.wait()
ss = lambda lo, hi, x: np.clip((x - lo) / (hi - lo), 0, 1) ** 2 * (3 - 2 * np.clip((x - lo) / (hi - lo), 0, 1))
print('cls    place     group            | v1 add px (sum) | kept %% / left px>0.03 per M ' + ' '.join('%5.2f' % m for m in MS))
for cls, nm, m, x, y in P:
    D = json.load(open(os.path.join(O, 'dg16_%s.json' % nm))); H, AA = D['uH'], D['uAA']
    G = {}
    for r in D['rows']:
        if r['ink0'] <= 0.5: continue
        for f in r['farI'] or []:
            if 'cut0' not in f: continue
            mc = f['cut0'] if f['e'] > 0 else 0.0; ad = f['cut'] - mc
            if ad <= 0.01: continue
            g16 = f.get('g16'); dq = g16[KEY] if g16 else 9.0
            G.setdefault((r['lab'], f['o'], f['x']), []).append((ad, dq, g16['dEp'] if g16 else 9.0))
    line = []
    for k, v in sorted(G.items(), key=lambda kv: -len(kv[1])):
        A_ = np.array(v)
        if len(A_) < 3: continue
        cells = []
        for M in MS:
            gv = 1 - ss(H + M - AA, H + M + AA, A_[:, 1]); left = A_[:, 0] * gv
            cells.append('%3.0f%%/%-3d' % (100 * left.sum() / A_[:, 0].sum(), (left > 0.03).sum()))
        line.append('E%d O%d x%d: %d (%.1f) dEp %.2f-%.2f dEq %.2f-%.2f | %s' % (k[0], k[1], k[2], (A_[:, 0] > 0.03).sum(), A_[:, 0].sum(), A_[:, 2].min(), A_[:, 2].max(), A_[:, 1].min(), A_[:, 1].max(), ' '.join(cells)))
    print('%-6s %-8s' % (cls, nm)); [print('    ' + l) for l in line]
print('H', H, 'AA', AA)

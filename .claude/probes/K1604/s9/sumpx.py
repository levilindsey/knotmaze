# K1604 s9: compact tables from gapmir.mts single-pixel output (one file per mode).
#   python sumpx.py <mode=file.txt> ...   (files from: gapmir.mts <capDir> <gwDir> <mode> px:py ... > file.txt)
import sys, re, json
def blocks(p):
    t = open(p).read()
    return [json.loads(b) for b in re.split(r'(?m)^(?=\{)', t) if b.strip()]
runs = [(a.split('=', 1)[0], blocks(a.split('=', 1)[1])) for a in sys.argv[1:]]
def gapline(G, tag):
    if not G: return '  %s: none' % tag
    s = '  %s: cU %s aU %.3f key %.3f wm %s pxw %.3f sl %s cS %s pk %s/%s jf %s fo %s sc %s scA %s cSelf %s oC %s jn %s -> g %.3f gA %.3f' % (
        tag, G['cU'], G['aU'], G['key'], round(G['wm'], 3) if isinstance(G['wm'], (int, float)) else G['wm'], G['pxw'], G['sl'], G['cS'], G['pk'], G['pkR'],
        G['jf'], G['fo'], G['sc'], G['scA'], G['cSelf'], G['oC'], G['jn'], G['g'], G['gA'])
    for c in G['cand']:
        if 'skip' in c:
            s += '\n     j%d c%d s %.3f d %.4f key %.3f  skip: %s' % (c['j'], c['c'], c['s'], c['d'], c['pkey'], c['skip'])
        else:
            p = c.get('pass')
            ps = '' if not p else (' pass: %s' % p) if isinstance(p, str) else ' pass{pj %s why %s cr %s X %s sX %s z %s/%s}' % (p.get('pj'), p.get('why'), p.get('cr'), p.get('X'), p.get('sX'), p.get('z0'), p.get('z1'))
            s += '\n     j%d c%d s %.3f d %.4f key %.3f  qO %s sin %.3f wj %s cut %.3f  [%s]%s' % (c['j'], c['c'], c['s'], c['d'], c['pkey'], c.get('qO'), c.get('sinT', 0), round(c['wj'], 3), c['cut'], c.get('branch'), ps)
    s += '\n     far: %s' % G.get('far')
    return s
n = len(runs[0][1])
for i in range(n):
    R = runs[0][1][i]
    print('=== pixel %d,%d world %.3f,%.3f  ink0 %.3f  label %s  kn %s np %s labKind %s key %.4f' % (R['px'], R['py'], R['wx'], R['wy'], R['ink0'], R['labelKind'], R['kn'], R['np'], R.get('winKind'), R.get('key', 0)))
    for mode, B in runs:
        R = B[i]
        print(' [%s] final g %s ink %.3f' % (mode, R['g'], R['ink']))
        for k in ('gapFirst', 'gap', 'gapRerun'):
            if k in R: print(gapline(R[k], k))

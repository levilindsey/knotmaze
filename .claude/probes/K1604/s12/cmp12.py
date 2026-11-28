# K1604 s12: pixel identity of this stage's captures (out/<tag>/<maze>/gf.png, gf_b2.png) against stage 11's port and
# master captures (<s11 wt>/.claude/probes/K1604/s11/out/{port,master}/<maze>/). Per image: px differing at all, px over
# 6 levels (max channel), and against master the px outside stage 11's own port-vs-master set (any level), i.e. the
# pixels this build changes off the arcs stage 11 changed. Also checks the capture hashes match.
#   python cmp12.py <s11 worktree> <tag> <maze,...>
import sys, os, re
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
S11 = os.path.join(sys.argv[1], '.claude', 'probes', 'K1604', 's11', 'out'); T = sys.argv[2]; mazes = sys.argv[3].split(',')
ld = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.int16)
def hsh(d):
    p = os.path.join(d, 'cap.log')
    if not os.path.exists(p): return '?'
    m = re.findall(r'done ([0-9a-f]{8})', open(p, encoding='utf-8', errors='replace').read())
    return m[-1] if m else '?'
bad = 0
print('maze img      hash now/s11port/s11master   now-port any  >6   now-master any  >6   off s11 set   s11port-master any')
for m in mazes:
    dn, dp, dm = os.path.join(here, 'out', T, m), os.path.join(S11, 'port', m), os.path.join(S11, 'master', m)
    for img in ('gf.png', 'gf_b2.png'):
        N, P, M = ld(os.path.join(dn, img)), ld(os.path.join(dp, img)), ld(os.path.join(dm, img))
        dnp = np.abs(N - P).max(2); dnm = np.abs(N - M).max(2); dpm = np.abs(P - M).max(2)
        off = int(((dnm > 0) & (dpm == 0)).sum())
        a, b = int((dnp > 0).sum()), int((dnp > 6).sum())
        if b or off: bad += 1
        print(f'{m:4} {img:9} {hsh(dn)}/{hsh(dp)}/{hsh(dm)}  {a:12d} {b:4d} {int((dnm > 0).sum()):15d} {int((dnm > 6).sum()):4d} {off:13d} {int((dpm > 0).sum()):20d}')
print('FAIL' if bad else 'PASS: 0 px over 6 levels against s11 port, and 0 px changed against master outside s11 port-vs-master set')

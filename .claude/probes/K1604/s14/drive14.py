# K1604 s14 (s10 drive10.py on gapmir14.mts, stage 11 captures): run the mirror (--batch) over every pixel near a crossing or an inherited E vertex, then composite each
# mode's change onto master's capture (m0): a pixel whose mirror ink differs from the mirror's master ink by > EPS is repainted
# from the no-gap capture (ng) as ngC + g * (paper - ngC), g = 1 - ink / ink0, paper = the mean of ng's paper pixels within 7 px
# (s9 exact.py's composite). Everything else stays m0's own pixels, so only the rule's change is drawn.
#   python drive10.py <maze> <modes, comma list, first = master> [--rx 1.3] [--par 6] [--tagsfx ""]
#   -> out/<mode><sfx>/<maze>/gf_b2.png (+ the m0 scene files), out/drive_<maze>.json (counts, mirror-vs-m0 fidelity)
import sys, os, json, subprocess, shutil
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
# K1604 s14: captures (ng, m0) from stage 11's out (S11), results to this stage's out (O)
S11 = os.environ.get('K14_S11', r'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1604-s11\.claude\probes\K1604\s11\out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
M = a[0]; MODES = a[1].split(','); RX = float(opt('--rx', '1.3')); PAR = int(opt('--par', '6')); SFX = opt('--tagsfx', ''); EPS = 0.004
SRC = os.path.abspath(os.path.join(here, '..', '..', '..', '..'))
assert MODES[0] == 'master'
cap = os.path.join(S11, 'ng', M)
A = json.load(open(os.path.join(cap, 'sites_gf.json')))['toDevA']
ngC = np.asarray(Image.open(os.path.join(cap, 'gf_b2.png')).convert('RGB')).astype(np.float32)
m0C = np.asarray(Image.open(os.path.join(S11, 'm0', M, 'gf_b2.png')).convert('RGB')).astype(np.float32)
IH, IW = ngC.shape[:2]
env = dict(os.environ, GF_SRC=SRC)
bk = os.path.join(O, 'bake_%s.json' % M)
subprocess.run(['npx.cmd', 'tsx', os.path.join(here, 'gapmir14.mts'), cap, cap, 'inh', '--bake', bk], env=env, check=True, cwd=here, stdout=subprocess.DEVNULL)
B = json.load(open(bk))
mask = np.zeros((IH, IW), bool)
def disc(wx, wy, r):
    cx, cy = wx * A[0] + A[4], wy * A[3] + A[5]; R = r * A[0]
    x0, x1 = max(int(cx - R), 0), min(int(cx + R) + 2, IW); y0, y1 = max(int(cy - R), 0), min(int(cy + R) + 2, IH)
    if x0 >= x1 or y0 >= y1: return
    yy, xx = np.mgrid[y0:y1, x0:x1]; mask[y0:y1, x0:x1] |= (xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2 <= R * R
for p in B['xpos']: disc(p[0], p[1], RX)
for p in B.get('vpos', []): disc(p[0], p[1], 0.9)
ys, xs = np.nonzero(mask); n = len(xs)
pix = np.stack([xs, ys], 1).astype(np.int32)
tmp = os.path.join(O, 'tmp_%s' % M); os.makedirs(tmp, exist_ok=True)
chunks = np.array_split(np.arange(n), PAR); procs = []
for i, ch in enumerate(chunks):
    pix[ch].tofile(os.path.join(tmp, 'pix%d.bin' % i))
    procs.append(subprocess.Popen(['npx.cmd', 'tsx', os.path.join(here, 'gapmir14.mts'), cap, cap, ','.join(MODES), '--batch', os.path.join(tmp, 'pix%d.bin' % i), os.path.join(tmp, 'out%d.bin' % i)], env=env, cwd=here, stdout=subprocess.PIPE, stderr=subprocess.STDOUT))
for p in procs:
    o = p.communicate()[0].decode(errors='replace').strip().splitlines(); print(o[-1] if o else '', flush=True)
    assert p.returncode == 0, o[-20:]
nm = len(MODES); R = np.concatenate([np.fromfile(os.path.join(tmp, 'out%d.bin' % i), np.float32).reshape(-1, 1 + nm) for i in range(PAR)])
np.save(os.path.join(tmp, 'res.npy'), R); np.save(os.path.join(tmp, 'pix.npy'), pix)
ink0 = R[:, 0]; ink = R[:, 1:]
ng = ngC.mean(-1)
pm = (ng > 190).astype(np.float32); r = 7
def box(z):
    c = np.pad(z, ((r + 1, r), (r + 1, r)), mode='edge').cumsum(0).cumsum(1)
    return c[2 * r + 1:, 2 * r + 1:] - c[:-2 * r - 1, 2 * r + 1:] - c[2 * r + 1:, :-2 * r - 1] + c[:-2 * r - 1, :-2 * r - 1]
cnt = np.maximum(box(pm), 1); bp = box(pm)
paper = np.stack([np.where(bp > 0, box(ngC[..., k] * pm) / cnt, 224.0) for k in range(3)], -1)
g = np.where(ink0[:, None] > 0, 1 - ink / np.maximum(ink0[:, None], 1e-6), 0)
P = paper[ys, xs]; N = ngC[ys, xs]
info = {'maze': M, 'px': int(n), 'modes': MODES, 'bake': {k: v for k, v in B.items() if k not in ('items', 'skipped', 'vpos', 'xpos')}}
# fidelity: the mirror's master composite vs m0, on mask pixels with ink0 > 0
mm = N + g[:, 0:1] * (P - N); dm = np.abs(mm.mean(1) - m0C[ys, xs].mean(1)); ik = ink0 > 0
info['fidelity'] = {'inkPx': int(ik.sum()), 'meanAbs': float(dm[ik].mean()), 'gt24': int((dm[ik] > 24).sum()), 'gt64': int((dm[ik] > 64).sum())}
for mi, md in enumerate(MODES[1:], 1):
    ch = np.abs(ink[:, mi] - ink[:, 0]) > EPS
    im = m0C.copy(); C = N + g[:, mi:mi + 1] * (P - N); im[ys[ch], xs[ch]] = C[ch]
    tag = md + SFX; od = os.path.join(O, tag, M); os.makedirs(od, exist_ok=True)
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(os.path.join(od, 'gf_b2.png'))
    for f in ('scene_gf.json', 'sites_gf.json', 'gf_b2view.txt'): shutil.copy(os.path.join(S11, 'm0', M, f), od)
    more = ch & (ink[:, mi] < ink[:, 0]); less = ch & (ink[:, mi] > ink[:, 0])
    info[tag] = {'changed': int(ch.sum()), 'moreCut': int(more.sum()), 'lessCut': int(less.sum())}
    np.save(os.path.join(tmp, 'ch_%s.npy' % tag), np.stack([xs[ch], ys[ch], (ink[ch, 0] - ink[ch, mi]) * 1000], 1).astype(np.int32))
json.dump(info, open(os.path.join(O, 'drive_%s%s.json' % (M, SFX)), 'w'), indent=1)
print(json.dumps(info))

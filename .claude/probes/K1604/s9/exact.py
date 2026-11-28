# K1604 s9: Levi's crossing-gap rule applied outside the renderer, per device pixel, on frozen border-look captures.
#   python exact.py [--mazes A_3,A_4,A_6]   (inputs out/{ng,m0}/<m>/...; writes out/ex/<m>/gf_b2.png, out/exng/<m>/gf_b2.png,
#                                             out/ex_info/<m>.json)
# The rule: a border pixel is cut when it belongs to the UNDER pass of a crossing and lies inside that crossing's OVER band,
# limited to the under's pass through that crossing. Pieces at a junction on the under's pass are assigned to the arm
# whose edge they continue: the partner arms (every other chain at that junction) count as the under's pass for their
# first LJ of arc from the junction, since their edges run into the under's edges through the junction's corners.
# Ownership of a border pixel: among all chain passes near it (a pass = a chain's vertices within reach, split where the
# arc jumps), the one whose fill edge (d = H) is nearest, |d - H| smallest (a corner fillet lies between two arm edges,
# so its pixels go to the nearer arm: the corner is split at its bisector).
# The over band: d_O (to the over's own pass through the crossing, |s - sO| <= 2.5) < H + MARG fully, fading to 0 at
# H + MARG + FADE * max(sin, 0.2) (the cut ramps along the under's arc over FADE; chk's r2 zone ends at a quarter of it).
# ex   = master's capture with only the OWNERSHIP differences applied: a pixel the rule cuts (g >= 0.5) and master kept is
#        painted cut; a pixel master cut that the rule examined and found to belong to no crossing's under pass is
#        restored from the no-gap capture ng. Elsewhere (fade shapes, crossings away from the rule's region) master stays.
# exng = the rule alone, painted over ng.
# Flags (out/ex_info): 'shared' (the two nearest edges within 1 px of each other, one the under's pass, one not),
# 'hook' (the under's own chain, outside the pass, in the full cut), 'jclose' (a junction on the under's pass closer to
# the crossing than the band's reach along the under), 'partnerO' (the over itself is an arm of such a junction).
import sys, json, os
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
MZ = opt('--mazes', 'A_3,A_4,A_6').split(',')
RN = 1.5; LJ = 1.2; PAPER = 224.0; FB = opt('--fade', 'pix'); OWN = opt('--own', 'chain'); OUT = opt('--tag', 'ex'); FLD = []; DBG = [tuple(map(int, s_.split(','))) for s_ in opt('--px', '').split(';') if s_]
def ss(e0, e1, x): t = np.clip((x - e0) / np.maximum(e1 - e0, 1e-9), 0, 1); return t * t * (3 - 2 * t)
for m in MZ:
    sc = json.load(open(os.path.join(O, 'm0', m, 'scene_gf.json')))
    H = float(sc['look']['halfWidth']); MARG, FADE = 0.07 * H / 0.4, 0.14 * H / 0.4
    A = json.load(open(os.path.join(O, 'm0', m, 'sites_gf.json')))['toDevA']; Sx = A[0]
    ng = np.asarray(Image.open(os.path.join(O, 'ng', m, 'gf_b2.png')).convert('L')).astype(np.float32)
    m0 = np.asarray(Image.open(os.path.join(O, 'm0', m, 'gf_b2.png')).convert('L')).astype(np.float32)
    IH, IW = ng.shape
    V, Vc, Vs = [], [], []
    ch = {}
    for c in sc['chains']:
        P = np.array(c['pts'], float).reshape(-1, 2); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])
        ch[c['id']] = (P, s); V.append(P); Vc.append(np.full(len(P), c['id'])); Vs.append(s)
    V = np.concatenate(V); Vc = np.concatenate(Vc); Vs = np.concatenate(Vs)
    def at(cid, s):
        P, ar = ch[cid]; k = int(np.clip(np.searchsorted(ar, s) - 1, 0, len(P) - 2)); t = (s - ar[k]) / max(ar[k + 1] - ar[k], 1e-9)
        tg = P[k + 1] - P[k]; return P[k] + tg * t, tg / max(float(np.hypot(*tg)), 1e-9)
    # junctions: per chain, the arc at each junction it passes, and the junction's other chains (with their arcs)
    JN = []
    for j in sc['junctions']:
        arms = {}
        for ar in j['arms']: arms.setdefault(ar['chain'], ar['s'])
        JN.append((j['id'], arms))
    G = np.zeros((IH, IW), np.float32); DEC = np.zeros((IH, IW), bool); BEL = np.zeros((IH, IW), bool)
    flags = []; per = []
    for i, x in enumerate(sc['crossings']):
        ov, un = (x['a'], x['b']) if x['over'] == 'a' else (x['b'], x['a'])
        oc, so, uc, su = ov['chain'], ov['s'], un['chain'], un['s']
        po, to = at(oc, so); pu, tu = at(uc, su); px = (po + pu) / 2
        sin = abs(to[0] * tu[1] - to[1] * tu[0])
        Lp = min(3.0, (2 * H + MARG + FADE) / max(sin, 0.1))
        reachD = H + MARG + FADE * max(sin, 0.2)
        # junctions on the under's pass
        Js = [(jid, arms) for jid, arms in JN if uc in arms and abs(arms[uc] - su) <= Lp]
        jclose = [jid for jid, arms in Js if abs(arms[uc] - su) < (H + MARG) / max(sin, 0.1)]
        if jclose: flags.append({'x': i, 'kind': 'jclose', 'j': jclose})
        partners = {}
        for jid, arms in Js:
            for c2, s2 in arms.items():
                if c2 == uc: continue
                if c2 == oc: flags.append({'x': i, 'kind': 'partnerO', 'j': jid}); continue
                partners.setdefault(c2, []).append(s2)
        # pixel region
        dx, dy = px[0] * Sx + A[4], px[1] * A[3] + A[5]; R = int(RN * Sx) + 2
        x0, x1, y0, y1 = max(0, int(dx) - R), min(IW, int(dx) + R + 1), max(0, int(dy) - R), min(IH, int(dy) + R + 1)
        if x0 >= x1 or y0 >= y1: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        wx = (xx + 0.5 - A[4]) / Sx; wy = (yy + 0.5 - A[5]) / A[3]
        inR = (wx - px[0]) ** 2 + (wy - px[1]) ** 2 <= RN * RN
        P, ar = ch[oc]; sel = np.abs(ar - so) <= 2.5; PO = P[sel]; AO = ar[sel]
        if len(PO) == 0: continue
        # the crossing's part of the over band: where the under's pass meets it, |s_over - sO| <= Lo
        cosT = float(np.sqrt(max(0.0, 1 - sin * sin)))
        Lo = min(2.5, (H + 0.15) / max(sin, 0.15) + reachD * cosT / max(sin, 0.15))
        cand = inR & (ng[y0:y1, x0:x1] < 200)
        cy_, cx_ = np.nonzero(cand)
        if len(cy_) == 0: continue
        qx, qy = wx[cy_, cx_], wy[cy_, cx_]
        DO = (qx[:, None] - PO[None, :, 0]) ** 2 + (qy[:, None] - PO[None, :, 1]) ** 2
        dO = np.sqrt(DO.min(1)); sOp = AO[DO.argmin(1)]
        k = (dO > H - 1.0 / Sx) & (dO < reachD + 0.1) & (np.abs(sOp - so) <= Lo)
        if not k.any(): continue
        cy_, cx_, qx, qy, dO = cy_[k], cx_[k], qx[k], qy[k], dO[k]
        # local passes
        near = np.hypot(V[:, 0] - px[0], V[:, 1] - px[1]) <= RN + H + 0.6
        idx = np.nonzero(near)[0]; idx = idx[np.lexsort((Vs[idx], Vc[idx]))]
        brk = np.nonzero((np.diff(Vc[idx]) != 0) | (np.diff(Vs[idx]) > 0.2))[0] + 1
        runs = np.split(np.arange(len(idx)), brk)
        D = np.sqrt((qx[:, None] - V[idx][None, :, 0]) ** 2 + (qy[:, None] - V[idx][None, :, 1]) ** 2)
        pd = np.stack([D[:, r].min(1) for r in runs], 1); pa = np.stack([Vs[idx][r][D[:, r].argmin(1)] for r in runs], 1)
        pvx = np.stack([V[idx][r][D[:, r].argmin(1), 0] for r in runs], 1); pvy = np.stack([V[idx][r][D[:, r].argmin(1), 1] for r in runs], 1)
        pc = np.array([Vc[idx][r[0]] for r in runs])
        # distance to each pass's STROKE (the band H - BH .. H), ties inside overlapping strokes broken by the stroke middle
        BH = 0.152; e = np.maximum(0, np.maximum(pd - H, H - BH - pd)) + 0.01 * np.abs(pd - (H - BH / 2)); e[pd > H + 0.45] = 9
        order = np.argsort(e, 1); b0 = order[:, 0]; b1 = order[:, 1] if e.shape[1] > 1 else order[:, 0]
        n = np.arange(len(qx))
        def belongs(pi):
            c = pc[pi]; s = pa[n, pi]
            ok = (c == uc) & (np.abs(s - su) <= Lp)
            for c2, sl in partners.items():
                for s2 in sl: ok |= (c == c2) & (np.abs(s - s2) <= LJ)
            return ok
        bel0 = belongs(b0) & (e[n, b0] < 0.3); bel1 = belongs(b1) & (e[n, b1] < 0.3)
        # the cut is decided per stroke CROSS-SECTION: the over distance of the owner's stroke middle at this pixel's
        # foot point (so a cut boundary runs across a stroke, never along it), faded over FADE * max(sin, 0.2)
        fx, fy = pvx[n, b0], pvy[n, b0]; rr = np.maximum(np.hypot(qx - fx, qy - fy), 1e-6); BH = 0.152
        mx_, my_ = fx + (qx - fx) * (H - BH / 2) / rr, fy + (qy - fy) * (H - BH / 2) / rr
        dOm = np.sqrt(((mx_[:, None] - PO[None, :, 0]) ** 2 + (my_[:, None] - PO[None, :, 1]) ** 2).min(1))
        g = 1 - ss(H + MARG, H + MARG + FADE * max(sin, 0.2), dOm if FB == 'mid' else dO)
        g = np.where(dO < H, 0.0, g)  # the over's own stroke and fill
        gy, gx = cy_ + y0, cx_ + x0
        if OWN == 'flood':
            # ownership by BORDER CONNECTIVITY: a zone pixel (cut > 0) belongs to the pass when its 8-connected ink
            # component inside the zone holds a pixel the chain rule assigns to the pass (the border curve is followed
            # through junction corners and into whatever arm continues it, whichever chain draws it)
            zi = (g > 0) & (ng[gy, gx] < 160); loc = {(int(a_), int(b_)): t for t, (a_, b_) in enumerate(zip(gx, gy)) if zi[t]}
            comp = {}; cid = 0
            for p0 in loc:
                if p0 in comp: continue
                cid += 1; st = [p0]; comp[p0] = cid
                while st:
                    u0, v0 = st.pop()
                    for du in (-1, 0, 1):
                        for dv in (-1, 0, 1):
                            q_ = (u0 + du, v0 + dv)
                            if q_ in loc and q_ not in comp: comp[q_] = cid; st.append(q_)
            seeded = set(comp[p] for p, t in loc.items() if bel0[t])
            belF = np.zeros(len(gx), bool)
            for p, t in loc.items(): belF[t] = comp[p] in seeded
            FLD.append(int((belF & ~bel0 & (g >= 0.5) & (ng[gy, gx] < 128)).sum()))
            bel0 = belF
        for (qa, qb) in DBG:
            for t in np.nonzero((gx == qa) & (gy == qb))[0]:
                print('DBG px %d,%d x%d o%d u%d: dO %.3f g %.3f b0 c%d s %.2f e %.3f bel %s | b1 c%d s %.2f e %.3f | partners %s' % (qa, qb, i, oc, uc, dO[t], g[t], pc[b0[t]], pa[t, b0[t]], e[t, b0[t]], bel0[t], pc[b1[t]], pa[t, b1[t]], e[t, b1[t]], partners))
        DEC[gy, gx] = True; BEL[gy, gx] |= bel0 & (g > 0)
        G[gy, gx] = np.maximum(G[gy, gx], np.where(bel0, g, 0))
        sh = (np.abs(e[n, b0] - e[n, b1]) < 1.0 / Sx) & (bel0 != bel1) & (g >= 0.5) & (ng[gy, gx] < 128)
        hk = (pc[b0] == uc) & ~bel0 & (g >= 0.5) & (ng[gy, gx] < 128)
        if uc == oc: hk &= np.abs(pa[n, b0] - so) > Lo  # a self crossing: the over's own pass is not a hook
        if sh.any(): flags.append({'x': i, 'kind': 'shared', 'n': int(sh.sum()), 'px': [[int(a_), int(b_)] for a_, b_ in zip(gx[sh][:6], gy[sh][:6])]})
        if hk.any(): flags.append({'x': i, 'kind': 'hook', 'n': int(hk.sum()), 'px': [[int(a_), int(b_)] for a_, b_ in zip(gx[hk][:6], gy[hk][:6])]})
        per.append({'x': i, 'o': oc, 'u': uc, 'sin': round(float(sin), 3), 'Lp': round(Lp, 2), 'js': [j for j, _ in Js], 'partners': sorted(int(c) for c in partners),
                    'cut': int(((g >= 0.5) & bel0 & (ng[gy, gx] < 128)).sum())})
    M = (ng < 128) & (m0 >= 160)
    addc = (G >= 0.5) & (ng < 128) & ~M
    rest = M & DEC & ~BEL
    # paint in colour: a cut pixel takes the local paper (mean of the no-gap capture's paper pixels within 7 px)
    ngC = np.asarray(Image.open(os.path.join(O, 'ng', m, 'gf_b2.png')).convert('RGB')).astype(np.float32)
    m0C = np.asarray(Image.open(os.path.join(O, 'm0', m, 'gf_b2.png')).convert('RGB')).astype(np.float32)
    pm = (ng > 190).astype(np.float32); r = 7
    def box(z):
        c = np.pad(z, ((r + 1, r), (r + 1, r)), mode='edge').cumsum(0).cumsum(1)
        return c[2 * r + 1:, 2 * r + 1:] - c[:-2 * r - 1, 2 * r + 1:] - c[2 * r + 1:, :-2 * r - 1] + c[:-2 * r - 1, :-2 * r - 1]
    cnt = np.maximum(box(pm), 1)
    paper = np.stack([np.where(box(pm) > 0, box(ngC[..., k] * pm) / cnt, PAPER) for k in range(3)], -1)
    cutC = ngC + G[..., None] * (paper - ngC)
    ex = m0C.copy(); ex[addc] = cutC[addc]; ex[rest] = ngC[rest]
    exng = cutC
    for tag, im in ((OUT, ex), (OUT + 'ng', exng)):
        os.makedirs(os.path.join(O, tag, m), exist_ok=True)
        Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(os.path.join(O, tag, m, 'gf_b2.png'))
    os.makedirs(os.path.join(O, 'ex_info'), exist_ok=True)
    diff = np.zeros((IH, IW), np.int8); diff[addc] = 1; diff[rest] = -1
    np.save(os.path.join(O, 'ex_info', '%s_%s_diff.npy' % (OUT, m)), diff)
    json.dump({'per': per, 'flags': flags, 'added': int(addc.sum()), 'restored': int(rest.sum())}, open(os.path.join(O, 'ex_info', '%s_%s.json' % (OUT, m)), 'w'))
    kinds = {}
    for f in flags: kinds[f['kind']] = kinds.get(f['kind'], 0) + 1
    print(m, OUT, 'flood-added px', sum(FLD), 'crossings', len(per), 'pixels cut beyond master', int(addc.sum()), 'master cuts restored', int(rest.sum()), 'flags', kinds)

# K1604 s15: gapmir15.mts = s14's gapmir14.mts + per far-term record of the taper (rz, e, best, cut0 = the cut before
# the gate, crossing x, entry t) so one --diag run in mode s14 (K14_SIDE=arc) gives master's cut (cut0 where e > 0) and
# version 1's (cut0 * rz) on every pixel. python mk15.py
import os, re
here = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(here, '..', 's14', 'gapmir14.mts'), encoding='utf-8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:80]
    s = s.replace(a, b)
rep('// K1604 s14: s10\'s gapmir10.mts', '// K1604 s15: gapmir14 + the taper per far term (rz, e, best, cut0, x, t). K1604 s14: s10\'s gapmir10.mts')
# rzOf: remember the arc search's result
rep('    return (1 - ss(0, LZ, best)) * (EZ > 0 ? 1 - ss(0.5 * EZ, EZ, -e) : 1);',
    '    RZB = best; return (1 - ss(0, LZ, best)) * (EZ > 0 ? 1 - ss(0.5 * EZ, EZ, -e) : 1);')
rep('const rzOf = (z: number, key: number, o = -1, sN = 0): number => {', 'let RZB = -1;\nconst rzOf = (z: number, key: number, o = -1, sN = 0): number => {\n  RZB = -1;')
# the far term: cut0 for every entry with a near point, rz and the record
old = '''    let rz = 1; if (N[1] >= 0 && nOk) { const sN = lkArc(o, [N[1], N[2]]); rz = rzOf(ev.depth(o, sN), key, o, sN); nOk = rz > 0; }
    if (N[1] >= 0 && nOk) {
      const to = lkTanS(o, [N[1], N[2]]); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]);
      const cN = jFold(ISXM === 3 ? inhCut3(N[0], e.wm, 1, pxw) : lkCut(N[0], ISX ? e.sx : Math.max(sinT, SMIN), 1, e.wm, pxw, inhSc(e)), N[0], e, pxw) * rz; g = Math.max(g, cN); if (gA < 0.999) gA = Math.max(gA, cN);
      farI.push({ o, d: +N[0].toFixed(4), cut: +cN.toFixed(4), sN: +lkArc(o, [N[1], N[2]]).toFixed(3), zN: +ev.depth(o, lkArc(o, [N[1], N[2]])).toFixed(4), key: +key.toFixed(4) });
    }'''
new = '''    let rz = 1; const nOk0 = nOk; let eG = NaN, bG = -1; if (N[1] >= 0 && nOk) { const sN = lkArc(o, [N[1], N[2]]); eG = ev.depth(o, sN) - key - uZt; rz = rzOf(ev.depth(o, sN), key, o, sN); bG = RZB; nOk = rz > 0; }
    if (N[1] >= 0 && nOk0) {
      const to = lkTanS(o, [N[1], N[2]]); const sinT = Math.abs(tu[0] * to[1] - tu[1] * to[0]);
      const c0 = jFold(ISXM === 3 ? inhCut3(N[0], e.wm, 1, pxw) : lkCut(N[0], ISX ? e.sx : Math.max(sinT, SMIN), 1, e.wm, pxw, inhSc(e)), N[0], e, pxw);
      const cN = nOk ? c0 * rz : 0; g = Math.max(g, cN); if (gA < 0.999) gA = Math.max(gA, cN);
      farI.push({ o, x: e.x, dEO: +lkNearOn(o, e.nk, e.scan, lkFoot(cU, qU), -1, sx)[0].toFixed(3), dE: +len(p[0] - lkFoot(cU, qU)[0], p[1] - lkFoot(cU, qU)[1]).toFixed(3), sT: +sinT.toFixed(3), rt: e.right ? 1 : 0, sX: (() => { const X: any = (scene as any).crossings?.[e.x]; return X ? +(X.over === 'a' ? X.a.s : X.b.s).toFixed(3) : null; })(), uX: (() => { const X: any = (scene as any).crossings?.[e.x]; return X ? (X.over === 'a' ? X.b.chain : X.a.chain) : null; })(), t: e.t, wmI: +e.wm.toFixed(3), d: +N[0].toFixed(4), cut: +cN.toFixed(4), cut0: +c0.toFixed(4), rz: +rz.toFixed(4), e: +eG.toFixed(4), best: +bG.toFixed(4), sN: +lkArc(o, [N[1], N[2]]).toFixed(3), zN: +ev.depth(o, lkArc(o, [N[1], N[2]])).toFixed(4), key: +key.toFixed(4) });
    }'''
rep(old, new)
rep("} else farI.push({ o, d: +N[0].toFixed(4), nOk, seg", "} else if (!(N[1] >= 0 && nOk0)) farI.push({ o, x: e.x, d: +N[0].toFixed(4), nOk, seg")
# the inherited entry keeps t for the record
rep("out.set(o, { wm: wa + (wb - wa) * u, jt: ja + (jb - ja) * u, nk: P.nk, scan: P.scan, sc: P.sc, sx: P.sx, x: P.x });",
    "out.set(o, { wm: wa + (wb - wa) * u, jt: ja + (jb - ja) * u, nk: P.nk, scan: P.scan, sc: P.sc, sx: P.sx, x: P.x, t: (ea ? ea.t : eb!.t) * (1 - u) + (eb ? eb.t : ea!.t) * u });")
open(os.path.join(here, 'gapmir15.mts'), 'w', encoding='utf-8').write(s)
print('wrote gapmir15.mts')

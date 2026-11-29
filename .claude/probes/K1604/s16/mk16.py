import sys,io
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: raise SystemExit('site count %d != %d: %s' % (c, n, a[:90]))
    s = s.replace(a, b)
rep('// K1604 s15: gapmir14 +', '// K1604 s16: gapmir15 + the probe guard (K16_G 1: version 1\'s taper only where E\'s ribbon reaches the probe p\' = p moved along O to its rise; g16 per far term: dir, dEp, dEq (linear probe), dEx (exact), gv). K1604 s15: gapmir14 +')
rep('let RZB = -1;\n', 'let RZB = -1; let RZD = 0;\nconst G16 = +(process.env.K16_G ?? 0), M16 = +(process.env.K16_M ?? 0), G16X = process.env.K16_X === "1";\n')
rep('  RZB = -1;\n', '  RZB = -1; RZD = 0;\n')
rep('        if (ek > 0) { best = Math.min(best, (k - 1 + pe / (pe - ek)) * st); break; }', '        if (ek > 0) { const b = (k - 1 + pe / (pe - ek)) * st; if (b < best) { best = b; RZD = dir; } break; }')
rep('const decSc = ', '''function posAt(c: number, s: number): number[] | null {
  const n = nVt(c), per = perOf(c); const a0 = vArc(c, 0); const t = per > 0 ? a0 + pmod(s - a0, per) : s;
  for (let k = 0; k < n - 1; k++) { const x0 = vArc(c, k), x1 = vArc(c, k + 1); if (t >= x0 && t <= x1 && x1 > x0) { const u = (t - x0) / (x1 - x0); const A0 = vPos(c, k), B0 = vPos(c, k + 1); return [A0[0] + (B0[0] - A0[0]) * u, A0[1] + (B0[1] - A0[1]) * u]; } }
  return null;
}
const decSc = ''')
rep('rz = rzOf(ev.depth(o, sN), key, o, sN); bG = RZB; nOk = rz > 0; }\n', '''rz = rzOf(ev.depth(o, sN), key, o, sN); bG = RZB; nOk = rz > 0; }
    let g16: any = null;
    if (N[1] >= 0 && nOk0 && eG <= 0 && RZB >= 0 && RZD !== 0) {
      const tO = lkTanS(o, [N[1], N[2]]); const sN = lkArc(o, [N[1], N[2]]);
      const pL = [p[0] + RZD * RZB * tO[0], p[1] + RZD * RZB * tO[1]];
      const a = posAt(o, sN), b = posAt(o, sN + RZD * RZB); const pX = a && b ? [p[0] + b[0] - a[0], p[1] + b[1] - a[1]] : pL;
      const sE = gapIdx(cU, Math.trunc(qU[0]));
      const dEp = lkNearOn(cU, sE, 6, p, -1, sx)[0], dEq = lkNearOn(cU, sE, 6, pL, -1, sx)[0], dEx = lkNearOn(cU, sE, 6, pX, -1, sx)[0];
      const gv = 1 - ss(uH + M16 - uAA, uH + M16 + uAA, G16X ? dEx : dEq);
      g16 = { dir: RZD, dEp: +dEp.toFixed(4), dEq: +dEq.toFixed(4), dEx: +dEx.toFixed(4), gv: +gv.toFixed(4) };
      if (G16 > 0) { rz *= gv; nOk = rz > 0; }
    }
''')
rep('best: +bG.toFixed(4),', 'best: +bG.toFixed(4), g16,')
open(dst, 'w', encoding='utf-8').write(s)
print('ok')

// K1649 s2: the flow field's Jacobian (how much a pixel warp breathes widths) and the inverse warp's error.
// node .claude/probes/K1649/s2/jac.mjs
import { createNoise3D } from "simplex-noise";
let s = 12345; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const n = createNoise3D(rnd);
const F = 0.22;
for (const fw of [0.3, 1.0]) {
  const amp = 0.38 * fw;
  const d = (x, y, t) => [amp * n(x * F, y * F, t), amp * n(x * F + 61.7, y * F + 47.3, t)];
  let maxNorm = 0, maxW = 0, sumW2 = 0, cnt = 0; const it = [0, 0, 0, 0];
  const e = 1e-4;
  for (let k = 0; k < 200000; k++) {
    const x = rnd() * 60, y = rnd() * 60, t = rnd() * 100;
    const a = d(x + e, y, t), b = d(x - e, y, t), c = d(x, y + e, t), dd = d(x, y - e, t);
    const J = [1 + (a[0] - b[0]) / (2 * e), (c[0] - dd[0]) / (2 * e), (a[1] - b[1]) / (2 * e), 1 + (c[1] - dd[1]) / (2 * e)];
    const th = rnd() * Math.PI; const tx = Math.cos(th), ty = Math.sin(th);
    const det = J[0] * J[3] - J[1] * J[2];
    const jtx = J[0] * tx + J[1] * ty, jty = J[2] * tx + J[3] * ty;
    const wf = det / Math.hypot(jtx, jty);
    maxW = Math.max(maxW, Math.abs(wf - 1)); sumW2 += (wf - 1) ** 2; cnt++;
    maxNorm = Math.max(maxNorm, Math.hypot(J[0] - 1, J[1], J[2], J[3] - 1));
    const d0 = d(x, y, t); const px = x + d0[0], py = y + d0[1];
    let q = [px, py];
    for (let i = 0; i < 4; i++) { const dq = d(q[0], q[1], t); q = [px - dq[0], py - dq[1]]; it[i] = Math.max(it[i], Math.hypot(q[0] - x, q[1] - y)); }
  }
  console.log(`fw ${fw}: amp ${amp.toFixed(3)} max|J-I|_F ${maxNorm.toFixed(4)} width factor max dev ${maxW.toFixed(4)} rms ${Math.sqrt(sumW2 / cnt).toFixed(4)} inverse err after 1..4 evals ${it.map((v) => v.toExponential(2)).join(" ")}`);
}

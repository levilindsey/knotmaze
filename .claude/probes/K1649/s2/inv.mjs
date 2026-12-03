// K1649 s2: inverse-warp schemes' error (world units): fixed point vs Newton.
import { createNoise3D } from "simplex-noise";
let s = 777; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const n = createNoise3D(rnd); const F = 0.22;
for (const fw of [0.3, 1.0]) {
  const amp = 0.38 * fw;
  const d = (x, y, t) => [amp * n(x * F, y * F, t), amp * n(x * F + 61.7, y * F + 47.3, t)];
  const J = (x, y, t) => { const e = 1e-5; const a = d(x + e, y, t), b = d(x - e, y, t), c = d(x, y + e, t), dd = d(x, y - e, t); return [(a[0] - b[0]) / (2 * e), (c[0] - dd[0]) / (2 * e), (a[1] - b[1]) / (2 * e), (c[1] - dd[1]) / (2 * e)]; };
  const newton = (q, px, py, t) => { const dq = d(q[0], q[1], t), G = J(q[0], q[1], t); const rx = q[0] + dq[0] - px, ry = q[1] + dq[1] - py; const a = 1 + G[0], b = G[1], c = G[2], e = 1 + G[3]; const det = a * e - b * c; return [q[0] - (e * rx - b * ry) / det, q[1] - (-c * rx + a * ry) / det]; };
  const err = { fp1n1: 0, fp1n2: 0, fp2n1: 0, fp3: 0 };
  for (let k = 0; k < 100000; k++) {
    const x = rnd() * 60, y = rnd() * 60, t = rnd() * 100; const d0 = d(x, y, t); const px = x + d0[0], py = y + d0[1];
    const dp = d(px, py, t); const q0 = [px - dp[0], py - dp[1]];
    const a1 = newton(q0, px, py, t); err.fp1n1 = Math.max(err.fp1n1, Math.hypot(a1[0] - x, a1[1] - y));
    const a2 = newton(a1, px, py, t); err.fp1n2 = Math.max(err.fp1n2, Math.hypot(a2[0] - x, a2[1] - y));
    const dq0 = d(q0[0], q0[1], t); const q1 = [px - dq0[0], py - dq0[1]];
    const b1 = newton(q1, px, py, t); err.fp2n1 = Math.max(err.fp2n1, Math.hypot(b1[0] - x, b1[1] - y));
    const dq1 = d(q1[0], q1[1], t); const q2 = [px - dq1[0], py - dq1[1]]; err.fp3 = Math.max(err.fp3, Math.hypot(q2[0] - x, q2[1] - y));
  }
  console.log(`fw ${fw}: max err (world) fp1+newton1 ${err.fp1n1.toExponential(2)} fp1+newton2 ${err.fp1n2.toExponential(2)} fp2+newton1 ${err.fp2n1.toExponential(2)} fp3 ${err.fp3.toExponential(2)}`);
}

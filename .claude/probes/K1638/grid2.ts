// K1638: gesture grid on arbitrary link seeds. Mode "raw" overrides ridersPending with the
// pre-K1638 getter (violationList.n) on each instance - master sleep behavior, bit-identical
// positions; mode "fix" uses the shipped getter.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/grid2.ts <raw|fix> <q1,q2,...> <R1,R2> <F1,F2> [MAXF=400]
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [mode, links0, rs0, fs0, max0] = process.argv.slice(2);
const MAXF = +(max0 ?? 400);
const links = links0.split(",");
const Rs = rs0.split(",").map(Number);
const Fs = fs0.split(",").map(Number);
for (const q of links) for (const R of Rs) for (const F of Fs) {
  const { params, tuning } = fabricScene(q);
  const host = new InThreadHost();
  host.build(fabricGraph(params), params);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ps = host.view as any;
  if (mode === "raw") {
    Object.defineProperty(ps, "ridersPending", { get() { return (this as { violationList: { n: number } }).violationList.n; } });
  }
  const dt = 0.04;
  const frame = (): void => { if (!host.asleep) { host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false); } };
  for (let f = 0; f < 10; f++) frame();
  let cx = 0, cy = 0;
  for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
  cx /= ps.particleCount; cy /= ps.particleCount;
  const p = ps.nearest(cx, cy, 5);
  const gx = ps.positions[p * 2], gy = ps.positions[p * 2 + 1];
  host.grab(p, gx, gy);
  frame();
  for (let f = 0; f < F; f++) {
    const a = (f / F) * Math.PI * 4; const r = R * Math.min(1, f / (F / 4));
    host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
  }
  host.release();
  const t0 = ps.simTime;
  let sleptAfter: number | null = null;
  for (let f = 0; f < MAXF; f++) {
    frame();
    if (host.asleep) { sleptAfter = +(ps.simTime - t0).toFixed(2); break; }
  }
  console.log(JSON.stringify({ mode, q, R, F, sleptAfter, maxMove: +ps.maxMove.toExponential(2), riders: ps.ridersPending }));
}

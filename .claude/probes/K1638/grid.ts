// K1638: the s6/s7 81-gesture grid in one process. Links ?7 ?11 ?13 (R 2/3/3.5) and
// ?17 ?19 ?23 ?29 ?31 ?37 (R 2.5/3/3.5), all &gs=6, F 30/40/50; s6_circle's gesture
// (10 settle frames at 25 fps, grab nearest to centroid, circle, release, up to MAXF frames).
// One JSON line per gesture: sleptAfter (sim-s after release) or null.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/grid.ts [MAXF=400]
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const MAXF = +(process.argv[2] ?? 400);
const LINKS1 = ["?7&gs=6", "?11&gs=6", "?13&gs=6"];
const LINKS2 = ["?17&gs=6", "?19&gs=6", "?23&gs=6", "?29&gs=6", "?31&gs=6", "?37&gs=6"];
const jobs: Array<{ q: string; R: number; F: number }> = [];
for (const q of LINKS1) for (const R of [2, 3, 3.5]) for (const F of [30, 40, 50]) jobs.push({ q, R, F });
for (const q of LINKS2) for (const R of [2.5, 3, 3.5]) for (const F of [30, 40, 50]) jobs.push({ q, R, F });

for (const { q, R, F } of jobs) {
  const { params, tuning } = fabricScene(q);
  const host = new InThreadHost();
  host.build(fabricGraph(params), params);
  const dt = 0.04;
  const frame = (): void => { if (!host.asleep) { host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false); } };
  for (let f = 0; f < 10; f++) frame();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ps = host.view as any;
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
  console.log(JSON.stringify({
    q, R, F, sleptAfter, maxMove: +ps.maxMove.toExponential(2),
    riders: ps.ridersPending, contactsStatic: ps.contactsStatic,
  }));
}

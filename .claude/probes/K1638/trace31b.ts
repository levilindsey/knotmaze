// K1638: substep-level look at the parked tracker for ?31&gs=6 R3.5 F40 after t+6.
// Replicates the standing match in the probe to find why parkedTime resets.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/trace31b.ts
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const { params, tuning } = fabricScene("?31&gs=6");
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
const R = 3.5, F = 40;
for (let f = 0; f < F; f++) {
  const a = (f / F) * Math.PI * 4; const r = R * Math.min(1, f / (F / 4));
  host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
}
host.release();
for (let f = 0; f < 175; f++) frame(); // t+7
console.log(`at t+7 parkT ${ps.parkedTime} parked ${ps.ridersParked} rawN ${ps.violationList.n} maxMove ${ps.maxMove}`);
// Now single substeps via the worker split, watching the tracker.
let prev: number[] = [];
for (let s = 0; s < 36; s++) {
  if (s % 12 === 0) ps.beginFrame(0.04);
  ps.runSubstep(tuning);
  const vl = ps.violationList;
  const rows: number[] = [];
  for (let k = 0; k < vl.n * 3; k++) rows.push(vl.data[k]);
  let matchInfo = "";
  if (prev.length) {
    const pn = prev.length / 3;
    matchInfo = ` prevN ${pn}`;
    for (let k = 0; k < vl.n; k++) {
      let best = 1e9, bd = 0;
      for (let q = 0; q < pn; q++) {
        const d = Math.hypot(rows[k * 3] - prev[q * 3], rows[k * 3 + 1] - prev[q * 3 + 1]);
        if (d < best) { best = d; bd = rows[k * 3 + 2] - prev[q * 3 + 2]; }
      }
      matchInfo += ` row${k} dPos ${best.toFixed(3)} dDepth ${bd.toFixed(3)}`;
    }
  }
  console.log(`sub ${s} parkT ${ps.parkedTime.toFixed(3)} parked ${ps.ridersParked} rawN ${vl.n} maxMoveSq? frameMax ${ps.maxMove.toExponential(2)} rows ${rows.map((v) => v.toFixed(3)).join(",")}${matchInfo}`);
  prev = rows;
}

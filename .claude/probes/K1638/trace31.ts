// K1638: per-second trace of the parked-rider tracker for ?31&gs=6 R3.5 F40.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/trace31.ts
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
const t0 = ps.simTime;
let lastSec = -1;
for (let f = 0; f < 1200; f++) {
  frame();
  if (host.asleep) { console.log(`asleep ${(ps.simTime - t0).toFixed(2)} after release`); break; }
  const s = Math.floor(ps.simTime - t0);
  if (s !== lastSec) {
    lastSec = s;
    const vl = ps.violationList;
    const rows: string[] = [];
    for (let k = 0; k < vl.n; k++) rows.push(`(${vl.data[k * 3].toFixed(1)},${vl.data[k * 3 + 1].toFixed(1)},d${vl.data[k * 3 + 2].toFixed(3)})`);
    console.log(`t+${s} rawN ${vl.n} pending ${ps.ridersPending} parked ${ps.ridersParked} parkT ${ps.parkedTime?.toFixed(2)} maxMove ${ps.maxMove.toExponential(2)} ${rows.join(" ")}`);
  }
}

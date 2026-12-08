// K1709: a SAME-STATE switch on a never-sleeping load. Builds <query> (fabric, in-thread host),
// runs 0.04 s frames to sim T1 with the build's code, then applies one switch and runs to T2:
//   off   - the K1709 same-chain rest gate off (topology.restAt removed: master's 2-slot skip)
//   on    - nothing (control)
// Prints the sleep time (or null) and maxMove at T1 and at the end.
//   node scripts/run_node.mjs .claude/probes/K1709/switch.ts <query> <T1> <T2> <off|on|offc:...>
// Env GEST=<R>:<F> first plays the grid's gesture (grid_var.ts's recipe); T1, T2 and the sleep time
// are then sim seconds after its release.
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, t1a, t2a, mode] = process.argv;
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
const frame = (): void => { if (!host.asleep) { host.frame(0.04, tuning, performance.now(), true, 0); host.gateFrame(false); } };
let base = 0;
if (process.env.GEST) {
  const [GR, GF] = process.env.GEST.split(":").map(Number);
  for (let f = 0; f < 10; f++) frame();
  let cx = 0, cy = 0;
  for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
  cx /= ps.particleCount; cy /= ps.particleCount;
  const gp = ps.nearest(cx, cy, 5);
  const gx = ps.positions[gp * 2], gy = ps.positions[gp * 2 + 1];
  host.grab(gp, gx, gy);
  frame();
  for (let f = 0; f < GF; f++) {
    const a = (f / GF) * Math.PI * 4; const r = GR * Math.min(1, f / (GF / 4));
    host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
  }
  host.release();
  base = ps.simTime;
}
const T1 = base + +t1a, T2 = base + +t2a;
const run = (T: number): number | null => {
  while (ps.simTime < T) {
    if (host.asleep) return +(ps.simTime - base).toFixed(2);
    frame();
  }
  return host.asleep ? +(ps.simTime - base).toFixed(2) : null;
};
const s1 = run(T1);
const mv1 = +ps.maxMove.toFixed(4);
if (s1 === null && mode === "off") { ps.topology.restAt = undefined; ps.topology.restSeg = undefined; ps.topology.restLoop = undefined; }
if (s1 === null && mode.startsWith("offc:")) {
  // offc:<c>,<c>[@<slot lo>-<slot hi>] - the gate off for those chains (or only for pairs whose
  // both segments start in the slot range): rest spaced 1e3 a slot, so every pair is policed.
  const [cs, range] = mode.slice(5).split("@");
  const [rlo, rhi] = range ? range.split("-").map(Number) : [0, 1e9];
  for (const c of cs.split(",").map(Number)) {
    const ch = ps.chains[c] as number[];
    ch.forEach((p, k) => { if (k >= rlo && k <= rhi) { ps.topology.restAt[p] = 1e7 + k * 1e3; ps.topology.restLoop[p] = 1e9; } });
  }
}
const s2 = s1 ?? run(T2);
console.log(JSON.stringify({ query, gest: process.env.GEST ?? null, mode, T1: +t1a, sleptBeforeSwitch: s1, mvAtSwitch: mv1, sleptAt: s2, sim: +(ps.simTime - base).toFixed(2), mvEnd: +ps.maxMove.toFixed(4), riders: ps.ridersPending }));

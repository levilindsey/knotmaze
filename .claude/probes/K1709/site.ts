// K1709 s2b: what an awake state sits on. Builds <query> (fabric, in-thread host), plays GEST=<R>:<F>
// (grid_var.ts's gesture) if set, runs 0.04 s frames to <T> sim-s after the release (or the build),
// then prints: the riders (violation rows -> nearest particle), the 6 fastest particles, the torn
// crossings (binding points over 0.3 apart), and the close segment pairs (dist < cd x 1.05) within
// 1.5 world of the fastest particle, same-chain ones with their rest between near ends in floors.
//   node scripts/run_node.mjs .claude/probes/K1709/site.ts <query> <T>
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, tA] = process.argv;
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
while (ps.simTime < base + +tA && !host.asleep) frame();
const P = ps.positions as Float32Array, Q = ps.prev as Float32Array;
const top = ps.topology; const chains = ps.chains as number[][]; const cum = ps.chainRestCum as Float64Array[];
const brk = ps.chainBreakAfter as ArrayLike<number>;
const n = ps.particleCount as number;
const cd = tuning.threadWidth * 1.16; const scr = (top.sameChainRest ?? cd) as number;
const mv = (p: number): number => Math.hypot(P[p * 2] - Q[p * 2], P[p * 2 + 1] - Q[p * 2 + 1]);
const tag = (p: number): string => `c${top.chainOf[p]}:${top.ctrlOf[p]}`;
const order = [...Array(n).keys()].sort((a, b) => mv(b) - mv(a));
const fast = order[0];
const nearestP = (x: number, y: number): number => { let b = 0, bd = 1e9; for (let p = 0; p < n; p++) { const d = Math.hypot(P[p * 2] - x, P[p * 2 + 1] - y); if (d < bd) { bd = d; b = p; } } return b; };
const vl = ps.violationList as { data: Float32Array; n: number };
const riders: string[] = [];
for (let k = 0; k < vl.n; k++) riders.push(`${tag(nearestP(vl.data[k * 3], vl.data[k * 3 + 1]))} depth ${vl.data[k * 3 + 2].toFixed(3)}`);
type Pass = { chain: number; ctrl: number; clampLag?: number };
const bp = (Pp: Pass): [number, number] => {
  const ch = chains[Pp.chain]; const m = ch.length; const i0 = Math.floor(Pp.ctrl); const t = Pp.ctrl - i0;
  const a = ch[((i0 % m) + m) % m], b = ch[(((i0 + 1) % m) + m) % m];
  return [P[a * 2] * (1 - t) + P[b * 2] * t, P[a * 2 + 1] * (1 - t) + P[b * 2 + 1] * t];
};
const torn: string[] = [];
(ps.crossings as Array<{ over: Pass; under: Pass }>).forEach((X, xi) => {
  const a = bp(X.over), b = bp(X.under); const s = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (s > 0.3) torn.push(`X${xi} over c${X.over.chain}:${X.over.ctrl.toFixed(1)} under c${X.under.chain}:${X.under.ctrl.toFixed(1)} sep ${s.toFixed(2)} lag ${(X.over.clampLag ?? 0).toFixed(2)}/${(X.under.clampLag ?? 0).toFixed(2)} at ${a[0].toFixed(2)},${a[1].toFixed(2)}`);
});
function segDist(a0: number, a1: number, b0: number, b1: number): number {
  const px = P[a0 * 2], py = P[a0 * 2 + 1], ux = P[a1 * 2] - px, uy = P[a1 * 2 + 1] - py;
  const qx = P[b0 * 2], qy = P[b0 * 2 + 1], vx = P[b1 * 2] - qx, vy = P[b1 * 2 + 1] - qy;
  let best = 1e9;
  for (let k = 0; k <= 16; k++) for (let m = 0; m <= 16; m++) best = Math.min(best, Math.hypot(px + (k / 16) * ux - qx - (m / 16) * vx, py + (k / 16) * uy - qy - (m / 16) * vy));
  return best;
}
const near: number[] = [];
for (let p = 0; p < n; p++) if (top.next[p] !== p && Math.hypot(P[p * 2] - P[fast * 2], P[p * 2 + 1] - P[fast * 2 + 1]) < 1.5) near.push(p);
const pairs: string[] = [];
for (let x = 0; x < near.length; x++) for (let y = x + 1; y < near.length; y++) {
  const i = near[x], j = near[y]; const ci = top.chainOf[i], cj = top.chainOf[j];
  const a1 = top.next[i], b1 = top.next[j];
  if (a1 === j || b1 === i) continue;
  let rest = "";
  if (ci === cj) {
    const L = chains[ci].length; const d = Math.abs(top.ctrlOf[i] - top.ctrlOf[j]);
    if (Math.min(d, L - d) <= 2) continue;
    const lo = Math.min(top.ctrlOf[i], top.ctrlOf[j]), hi = Math.max(top.ctrlOf[i], top.ctrlOf[j]);
    const open = brk[ci] >= 0; const fwd = cum[ci][hi] - cum[ci][lo + 1];
    const back = open ? Infinity : cum[ci][L] - cum[ci][hi + 1] + cum[ci][lo];
    rest = ` same rest ${(Math.min(fwd, back) / scr).toFixed(2)} fl`;
  }
  const dd = segDist(i, a1, j, b1);
  if (dd < cd * 1.05) pairs.push(`${tag(i)} x ${tag(j)} dist ${dd.toFixed(3)}${rest} mv ${Math.max(mv(i), mv(j)).toExponential(1)}`);
}
console.log(JSON.stringify({ query, gest: process.env.GEST ?? null, T: +tA, asleep: host.asleep, sim: +(ps.simTime - base).toFixed(2), maxMove: +ps.maxMove.toFixed(4), ridersPending: ps.ridersPending, cd: +cd.toFixed(3), floor: +scr.toFixed(3) }));
console.log("riders: " + riders.join(" | "));
console.log("fast: " + order.slice(0, 6).map((p) => `${tag(p)} ${mv(p).toExponential(1)} @${P[p * 2].toFixed(2)},${P[p * 2 + 1].toFixed(2)}`).join(" | "));
console.log("torn: " + torn.join(" | "));
for (const r of pairs.slice(0, 16)) console.log("pair " + r);

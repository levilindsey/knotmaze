// K1709: which SAME-CHAIN segment pairs does collision police at a never-sleeping site?
// Builds <query> (fabric, in-thread host), runs 0.04 s frames to sim T (or sleep), then lists every
// same-chain pair the 2-slot skip lets through whose 2D segment distance is under collisionDist,
// with the slot gap, the material between the near ends (current arc, and lattice rest x shrink),
// and how fast its particles move. Optionally only pairs near the fastest-moving particle.
//   node scripts/run_node.mjs .claude/probes/K1709/pairs.ts <query> [T=25] [width=0.52] [chain: all its pairs]
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, t0, w0, chainArg] = process.argv;
const onlyChain = chainArg === undefined ? -1 : +chainArg;
const T = +(t0 ?? 25);
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const dt = 0.04;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
let sleptAt: number | null = null;
while (ps.simTime < T) {
  if (host.asleep) { sleptAt = ps.simTime; break; }
  host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false);
}
const width = +(w0 ?? tuning.threadWidth);
const cd = width * 1.16;
const P = ps.positions as Float32Array, Q = ps.prev as Float32Array;
const chains = ps.chains as number[][];
const cum = ps.chainRestCum as Float64Array[];
const top = ps.topology;
const brk = ps.chainBreakAfter as ArrayLike<number>;
const n = ps.particleCount as number;
const mv = (p: number): number => Math.hypot(P[p * 2] - Q[p * 2], P[p * 2 + 1] - Q[p * 2 + 1]);
let fast = 0; for (let p = 0; p < n; p++) if (mv(p) > mv(fast)) fast = p;
function segDist(a0: number, a1: number, b0: number, b1: number): number {
  const px = P[a0 * 2], py = P[a0 * 2 + 1], ux = P[a1 * 2] - px, uy = P[a1 * 2 + 1] - py;
  const qx = P[b0 * 2], qy = P[b0 * 2 + 1], vx = P[b1 * 2] - qx, vy = P[b1 * 2 + 1] - qy;
  let best = 1e9;
  for (let k = 0; k <= 20; k++) for (let m = 0; m <= 20; m++) {
    const s = k / 20, t = m / 20;
    best = Math.min(best, Math.hypot(px + s * ux - qx - t * vx, py + s * uy - qy - t * vy));
  }
  return best;
}
// The K1709 gate's own decision (forces.ts), from the topology's rest arrays.
const gated = (i: number, j: number): boolean => {
  if (top.restAt === undefined) return false;
  const lo = top.ctrlOf[i] < top.ctrlOf[j] ? i : j, hi = lo === i ? j : i;
  const span = top.restAt[hi] - top.restAt[lo];
  return span - top.restSeg[lo] < top.sameChainRest || top.restLoop[lo] - span - top.restSeg[hi] < top.sameChainRest;
};
const rows: string[] = [];
for (let c = 0; c < chains.length; c++) {
  if (onlyChain >= 0 && c !== onlyChain) continue;
  const ch = chains[c], L = ch.length, open = brk[c] >= 0;
  for (let a = 0; a < L; a++) for (let b = a + 3; b < L; b++) {
    const d = b - a; if (Math.min(d, L - d) <= 2) continue;
    const term = process.env.TERM === "1"; // TERM=1: include an open chain's terminal point segment
    if (!term && open && (a === brk[c] || b === brk[c])) continue;
    const a1 = top.next[ch[a]], b1 = top.next[ch[b]];
    if (!term && (a1 === ch[a] || b1 === ch[b])) continue;
    const dist = segDist(ch[a], a1, ch[b], b1);
    if (dist >= cd && onlyChain < 0) continue;
    // Material between the near ends: forward a+1 .. b, or (closed) back b+1 .. a through the seam.
    const fwdRest = cum[c][b] - cum[c][a + 1];
    const backRest = open ? Infinity : cum[c][L] - cum[c][b + 1] + cum[c][a];
    const rest = Math.min(fwdRest, backRest);
    let arc = 0;
    if (fwdRest <= backRest) for (let s = a + 1; s < b; s++) arc += Math.hypot(P[ch[s + 1] * 2] - P[ch[s] * 2], P[ch[s + 1] * 2 + 1] - P[ch[s] * 2 + 1]);
    else for (let s = b + 1; s < a + L; s++) { const u = ch[s % L], v = ch[(s + 1) % L]; arc += Math.hypot(P[v * 2] - P[u * 2], P[v * 2 + 1] - P[u * 2 + 1]); }
    if (process.env.GATED === "1" && !gated(ch[a], ch[b])) continue; // GATED=1: only pairs the gate skips
    const m = Math.max(mv(ch[a]), mv(a1), mv(ch[b]), mv(b1));
    const near = Math.hypot(P[ch[a] * 2] - P[fast * 2], P[ch[a] * 2 + 1] - P[fast * 2 + 1]);
    rows.push(`c${c}${open ? "o" : ""}(L${L}) ${a}-${b} d${Math.min(d, L - d)} dist ${dist.toFixed(3)} arc ${arc.toFixed(3)} restLat ${rest.toFixed(3)} mv ${m.toFixed(4)} fromFast ${near.toFixed(2)}${gated(ch[a], ch[b]) ? " GATED" : ""}`);
  }
}
console.log(JSON.stringify({ query, sleptAt, sim: +ps.simTime.toFixed(2), maxMove: +ps.maxMove.toFixed(4), cd: +cd.toFixed(3), fast, fastChain: top.chainOf[fast], fastCtrl: top.ctrlOf[fast], pairs: rows.length }));
rows.sort((x, y) => +x.split("fromFast ")[1] - +y.split("fromFast ")[1]);
for (const r of rows.slice(0, 25)) console.log(r);

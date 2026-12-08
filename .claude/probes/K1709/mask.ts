// K1709 s2b: same-state gate MASK switches. Builds <query> (fabric, in-thread host) with the gate
// masked by MASK0 (env, default "all"), runs 0.04 s frames to sim T1, prints the fastest particle and
// the gated-class same-chain pairs near it, switches the mask to <mask1> and runs to T2.
//   node scripts/run_node.mjs .claude/probes/K1709/mask.ts <query> <T1> <T2> <mask1>
// Masks (re-applied after every buildSegmentRest, so a topology rebuild keeps them):
//   all              - the build's gate everywhere (control)
//   none             - the gate nowhere (master's 2-slot skip, bit for bit)
//   only:<c>,<c>     - the gate on those chains only
//   but:<c>,<c>      - the gate everywhere but those chains
// Env GEST=<R>:<F> plays grid_var.ts's gesture first; times are then sim seconds after its release.
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, t1a, t2a, mask1] = process.argv;
const mask0 = process.env.MASK0 ?? "all";
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let ps: any = null;
let mask = mask0;
const applyMask = (): void => {
  const top = ps.topology; const chains = ps.chains as number[][];
  if (top.restAt === undefined) return;
  const [kind, list] = mask.split(":");
  const set = new Set<number>();
  for (const s of (list ?? "").split(",").filter((x) => x !== "")) { const [a, b] = s.split("-").map(Number); for (let k = a; k <= (b ?? a); k++) set.add(k); }
  // short:<X> - the gate only on chains whose whole rest (open: without the seam) is under X.
  const totals = chains.map((ch) => { const r = top.restLoop[ch[0]] as number; return r >= 1e6 ? r - 1e6 : r; });
  chains.forEach((ch, c) => {
    const gate = kind === "all" ? true : kind === "none" ? false : kind === "short" ? totals[c] < +list : kind === "only" ? set.has(c) : !set.has(c);
    if (gate) return;
    ch.forEach((p, k) => { top.restAt[p] = 1e7 + k * 1e3; top.restLoop[p] = 1e9; });
  });
};
// Hook buildSegmentRest on the prototype before build (build calls it).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PSProto = (host as any);
host.build(fabricGraph(params), params);
ps = host.view;
const orig = ps.buildSegmentRest.bind(ps);
ps.buildSegmentRest = (): void => { orig(); applyMask(); };
ps.buildSegmentRest();
void PSProto;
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
// Site report at T1: fastest particle, gated-class same-chain pairs within 2.5 of it.
const P = ps.positions as Float32Array, Q = ps.prev as Float32Array;
const chains = ps.chains as number[][];
const cum = ps.chainRestCum as Float64Array[];
const brk = ps.chainBreakAfter as ArrayLike<number>;
const top = ps.topology;
const n = ps.particleCount as number;
const mv = (p: number): number => Math.hypot(P[p * 2] - Q[p * 2], P[p * 2 + 1] - Q[p * 2 + 1]);
let fast = 0; for (let p = 0; p < n; p++) if (mv(p) > mv(fast)) fast = p;
const cd = tuning.threadWidth * 1.16;
const scr = (top.sameChainRest ?? 0) as number;
function segDist(a0: number, a1: number, b0: number, b1: number): number {
  const px = P[a0 * 2], py = P[a0 * 2 + 1], ux = P[a1 * 2] - px, uy = P[a1 * 2 + 1] - py;
  const qx = P[b0 * 2], qy = P[b0 * 2 + 1], vx = P[b1 * 2] - qx, vy = P[b1 * 2 + 1] - qy;
  let best = 1e9;
  for (let k = 0; k <= 16; k++) for (let m = 0; m <= 16; m++) {
    const s = k / 16, t = m / 16;
    best = Math.min(best, Math.hypot(px + s * ux - qx - t * vx, py + s * uy - qy - t * vy));
  }
  return best;
}
const rows: string[] = [];
const jn = ps.junctionOf as Int32Array | undefined;
if (s1 === null) {
  for (let c = 0; c < chains.length; c++) {
    const ch = chains[c], L = ch.length, open = brk[c] >= 0;
    const total = open ? cum[c][L - 1] : cum[c][L];
    for (let a = 0; a < L; a++) for (let b = a + 3; b < L; b++) {
      const d = b - a; if (Math.min(d, L - d) <= 2) continue;
      if (open && (a === brk[c] || b === brk[c])) continue;
      const a1 = top.next[ch[a]], b1 = top.next[ch[b]];
      if (a1 === ch[a] || b1 === ch[b]) continue;
      const near = Math.hypot(P[ch[a] * 2] - P[fast * 2], P[ch[a] * 2 + 1] - P[fast * 2 + 1]);
      if (near > 2.5) continue;
      const fwd = cum[c][b] - cum[c][a + 1];
      const back = open ? Infinity : cum[c][L] - cum[c][b + 1] + cum[c][a];
      const rest = Math.min(fwd, back);
      if (rest >= scr) continue;
      const dist = segDist(ch[a], a1, ch[b], b1);
      if (dist >= cd * 1.3) continue;
      // Open chain: rest from the pair's outer ends to each chain end, and whether the ends are junctions.
      const toStart = open ? cum[c][a] : -1, toEnd = open ? total - cum[c][b + 1] : -1;
      const j0 = jn ? jn[ch[0]] : -2, j1 = jn ? jn[ch[L - 1]] : -2;
      const m = Math.max(mv(ch[a]), mv(a1), mv(ch[b]), mv(b1));
      rows.push(`c${c}${open ? "o" : ""}(L${L} tot ${total.toFixed(2)}) ${a}-${b} d${Math.min(d, L - d)} dist ${dist.toFixed(3)} rest ${rest.toFixed(3)} toStart ${toStart.toFixed(2)} toEnd ${toEnd.toFixed(2)} jn ${j0}/${j1} mv ${m.toFixed(4)} near ${near.toFixed(2)}`);
    }
  }
}
mask = mask1; applyMask();
if (mask1 !== "none") { orig(); applyMask(); }
const s2 = s1 ?? run(T2);
console.log(JSON.stringify({ query, gest: process.env.GEST ?? null, mask0, mask1, T1: +t1a, sleptBeforeSwitch: s1, mvAtSwitch: mv1, fast, fastChain: top.chainOf[fast], fastCtrl: top.ctrlOf[fast], sleptAt: s2, sim: +(ps.simTime - base).toFixed(2), mvEnd: +ps.maxMove.toFixed(4), riders: ps.ridersPending }));
rows.sort((x, y) => +x.split("near ")[1] - +y.split("near ")[1]);
for (const r of rows.slice(0, 14)) console.log(r);

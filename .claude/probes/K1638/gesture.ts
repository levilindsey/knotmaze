// K1638 step 2: one s6_circle gesture (25 fps host frames, violent circle at the centroid),
// then frames until the host's sleep gate trips or MAXF. With ATTR=1 and not asleep: a 2 sim-s
// phase-probe window on the underlying ps, top movers with nearest joint/crossing and the
// passes on their chains (ctrl, clampLag, jn gaps).
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/gesture.ts <query> <R> <F> [frames=1500]
// Env: ATTR=1 for attribution.
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";
const [, , query, r0, f0, max0] = process.argv;
const MAXF = +(max0 ?? 1500);
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const dt = 0.04;
const frame = (): void => { if (!host.asleep) { host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false); } };
for (let f = 0; f < 10; f++) frame();
const ps = host.view as unknown as Record<string, unknown> & {
  particleCount: number; positions: Float32Array; simTime: number; maxMove: number;
  ridersPending: number; contactsStatic: boolean; nearest: (x: number, y: number, r: number) => number;
  enablePhaseProbe: () => void; readPhaseProbe: () => Map<string, number>; step: (dt: number, t: unknown) => void;
};
let cx = 0, cy = 0;
for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
cx /= ps.particleCount; cy /= ps.particleCount;
const p = ps.nearest(cx, cy, 5);
const gx = ps.positions[p * 2], gy = ps.positions[p * 2 + 1];
host.grab(p, gx, gy);
frame();
const GR = +(r0 ?? 3), GF = +(f0 ?? 40);
for (let f = 0; f < GF; f++) {
  const a = (f / GF) * Math.PI * 4; const r = GR * Math.min(1, f / (GF / 4));
  host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
}
host.release();
const t0 = ps.simTime;
let sleptAfter: number | null = null;
for (let f = 0; f < MAXF; f++) {
  frame();
  if (host.asleep) { sleptAfter = +(ps.simTime - t0).toFixed(2); break; }
}
const out: Record<string, unknown> = {
  query, R: GR, F: GF, particles: ps.particleCount, grab: p,
  sleptAfter, simAfter: +(ps.simTime - t0).toFixed(1),
  maxMove: +ps.maxMove.toExponential(2), riders: ps.ridersPending, contactsStatic: ps.contactsStatic,
};
if (sleptAfter === null && process.env.ATTR === "1") {
  const before = Float32Array.from(ps.positions);
  ps.enablePhaseProbe();
  for (let f = 0; f < 50; f++) ps.step(0.04, tuning); // 2 sim-s, direct ps (host gate no longer used)
  const phases: Record<string, number> = {};
  for (const [k, v] of ps.readPhaseProbe()) phases[k] = +v.toExponential(2);
  const pos = ps.positions; const n = ps.particleCount;
  const mv: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) mv.push([Math.hypot(pos[i * 2] - before[i * 2], pos[i * 2 + 1] - before[i * 2 + 1]), i]);
  mv.sort((a, b) => b[0] - a[0]);
  const chains = ps.chains as number[][];
  const slotOf = new Map<number, [number, number]>();
  chains.forEach((ch, c) => ch.forEach((q, s) => slotOf.set(q, [c, s])));
  const jx = (ps.fusedJunctions as number[][]).map((g, id) => {
    let x = 0, y = 0; for (const m of g) { x += pos[m * 2]; y += pos[m * 2 + 1]; }
    return { id, x: x / g.length, y: y / g.length, members: g.map((m) => slotOf.get(m)) };
  });
  const at = (c: number, f: number): [number, number] => {
    const ch = chains[c]; const m = ch.length; const i0 = Math.floor(f); const t = f - i0;
    const a = ch[((i0 % m) + m) % m], b = ch[(((i0 + 1) % m) + m) % m];
    return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
  };
  type Pass = { chain: number; ctrl: number; clampLag?: number; jnPrevCtrl?: number; jnNextCtrl?: number };
  const crossings = ps.crossings as Array<{ over: Pass; under: Pass }>;
  const xs = crossings.map((X, id) => {
    const a = at(X.over.chain, X.over.ctrl), b = at(X.under.chain, X.under.ctrl);
    return { id, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  });
  const near = (arr: Array<{ id: number; x: number; y: number }>, x: number, y: number): [number, number] => {
    let best = -1, bd = 1e9;
    for (const q of arr) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q.id; } }
    return [best, +bd.toFixed(2)];
  };
  const passesByChain = new Map<number, Array<{ x: number; side: string; ctrl: number; lag: number; jnP?: number; jnN?: number }>>();
  crossings.forEach((X, xi) => {
    for (const [side, P] of [["over", X.over], ["under", X.under]] as Array<[string, Pass]>) {
      if (!passesByChain.has(P.chain)) passesByChain.set(P.chain, []);
      passesByChain.get(P.chain)!.push({ x: xi, side, ctrl: P.ctrl, lag: P.clampLag ?? 0, jnP: P.jnPrevCtrl, jnN: P.jnNextCtrl });
    }
  });
  out.phases = phases;
  out.nMoving1e3 = mv.filter(([d]) => d > 1e-3).length;
  out.jnSep = +(ps.jnSep as number).toFixed(3);
  out.emergent = (ps.emergentCrossings as unknown[]).length;
  out.movers = mv.slice(0, 10).map(([d, i]) => {
    const [c, s] = slotOf.get(i) ?? [-1, -1];
    const len = c >= 0 ? chains[c].length : 0;
    const nearPasses = (passesByChain.get(c) ?? [])
      .map((pp) => ({ ...pp, ctrl: +pp.ctrl.toFixed(2), lag: +pp.lag.toFixed(2), dCtrl: +Math.min(Math.abs(pp.ctrl - s), len - Math.abs(pp.ctrl - s)).toFixed(2) }))
      .sort((a, b) => a.dCtrl - b.dCtrl).slice(0, 3);
    return {
      p: i, chain: c, slot: s, move2s: +d.toExponential(2), x: +pos[i * 2].toFixed(2), y: +pos[i * 2 + 1].toFixed(2),
      junc: near(jx, pos[i * 2], pos[i * 2 + 1]), xing: near(xs, pos[i * 2], pos[i * 2 + 1]), nearPasses,
    };
  });
  out.joints = jx.map((j) => `J${j.id}=${JSON.stringify(j.members)}`).join(" ");
  const vl = (ps as unknown as { violationList: { data: Float32Array; n: number } }).violationList;
  out.riderRows = [];
  for (let k = 0; k < vl.n; k++) {
    const x = vl.data[k * 3], y = vl.data[k * 3 + 1];
    const dists: Array<[number, number]> = [];
    for (let q = 0; q < n; q++) dists.push([Math.hypot(pos[q * 2] - x, pos[q * 2 + 1] - y), q]);
    dists.sort((a, b) => a[0] - b[0]);
    (out.riderRows as unknown[]).push({
      at: [+x.toFixed(2), +y.toFixed(2)], depth: +vl.data[k * 3 + 2].toFixed(3),
      nearJ: near(jx, x, y), nearX: near(xs, x, y),
      nearP: dists.slice(0, 6).map(([d, q]) => { const sl = slotOf.get(q); return `p${q}=c${sl?.[0]}:${sl?.[1]}@${d.toFixed(2)}`; }),
    });
  }
}
console.log(JSON.stringify(out));

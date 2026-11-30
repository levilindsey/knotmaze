// K1638 step 1: each A maze to sim 60 from load, no gesture (Node, ps.step 0.1 + SleepGate,
// the sleep.regression recipe). If awake at 60: particles still moving over a 2 sim-s window,
// the phase probe's per-phase maxima over that window, and each top mover's nearest fused
// junction / crossing plus the passes on its chain near it (ctrl, clampLag, jn gaps).
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/a_sleep.ts [name=query ...]
import { ParticleSystem } from "../../../src/physics/particle_system";
import { SleepGate, physicsQuiet } from "../../../src/physics/sleep_gate";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import { parseParams } from "../../../src/ui/url_state";

const A = "FGH1HtvQeDjm6e4BII";
const DEFAULT: Array<[string, string]> = [
  ["A_3", `?3.${A}`], ["A_4", `?4.${A}`], ["A_6", `?6.${A}`], ["A_9", `?9.${A}`], ["A_c", `?c.${A}`],
];
const jobs: Array<[string, string]> = process.argv.slice(2).length
  ? process.argv.slice(2).map((p) => { const i = p.indexOf("="); return [p.slice(0, i), p.slice(i + 1)] as [string, string]; })
  : DEFAULT;
const CAP = +(process.env.CAP ?? 60);

type PS = InstanceType<typeof ParticleSystem> & Record<string, unknown>;

for (const [name, query] of jobs) {
  const p = parseParams(query);
  const params = { ...p, title: "", glyphs2: "" };
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = buildSceneGraph(params).graph;
  const ps = new ParticleSystem(graph) as PS;
  const gate = new SleepGate();
  const t0 = performance.now();
  let slept = Infinity;
  while (ps.simTime < CAP) {
    const s0 = ps.simTime;
    ps.step(0.1, tuning);
    if (gate.frame(physicsQuiet(ps), ps.simTime - s0)) { slept = ps.simTime; break; }
  }
  const wall = ((performance.now() - t0) / 1000).toFixed(1);
  const base = {
    name, query, particles: ps.particleCount, crossings: (ps.crossings as unknown[]).length,
    junctions: (ps.fusedJunctions as unknown[]).length, tw: p.threadWidth,
    sleptAt: Number.isFinite(slept) ? +slept.toFixed(2) : null, wallS: +wall,
    maxMove: +ps.maxMove.toExponential(2), riders: ps.ridersPending, contactsStatic: ps.contactsStatic,
  };
  if (Number.isFinite(slept)) { console.log(JSON.stringify(base)); continue; }
  // Attribution window: 2 sim-s with the phase probe on.
  const before = Float32Array.from(ps.positions);
  ps.enablePhaseProbe();
  for (let f = 0; f < 20; f++) ps.step(0.1, tuning);
  const phases: Record<string, number> = {};
  for (const [k, v] of ps.readPhaseProbe()) phases[k] = +v.toExponential(2);
  const pos = ps.positions;
  const n = ps.particleCount;
  const mv: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) mv.push([Math.hypot(pos[i * 2] - before[i * 2], pos[i * 2 + 1] - before[i * 2 + 1]), i]);
  mv.sort((a, b) => b[0] - a[0]);
  const chains = ps.chains as number[][];
  const slotOf = new Map<number, [number, number]>();
  chains.forEach((ch, c) => ch.forEach((q, s) => slotOf.set(q, [c, s])));
  const jx = (ps.fusedJunctions as number[][]).map((g, id) => {
    let x = 0, y = 0; for (const m of g) { x += pos[m * 2]; y += pos[m * 2 + 1]; }
    return { id, x: x / g.length, y: y / g.length };
  });
  const at = (c: number, f: number): [number, number] => {
    const ch = chains[c]; const m = ch.length; const i0 = Math.floor(f); const t = f - i0;
    const a = ch[((i0 % m) + m) % m], b = ch[(((i0 + 1) % m) + m) % m];
    return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
  };
  type Pass = { chain: number; ctrl: number; clampLag?: number; jnPrevCtrl?: number; jnNextCtrl?: number };
  const xs = (ps.crossings as Array<{ over: Pass; under: Pass }>).map((X, id) => {
    const a = at(X.over.chain, X.over.ctrl), b = at(X.under.chain, X.under.ctrl);
    return { id, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  });
  const near = (arr: Array<{ id: number; x: number; y: number }>, x: number, y: number): [number, number] => {
    let best = -1, bd = 1e9;
    for (const q of arr) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q.id; } }
    return [best, +bd.toFixed(2)];
  };
  const passesByChain = new Map<number, Array<{ x: number; side: string; ctrl: number; lag: number; jnP?: number; jnN?: number }>>();
  (ps.crossings as Array<{ over: Pass; under: Pass }>).forEach((X, xi) => {
    for (const [side, P] of [["over", X.over], ["under", X.under]] as Array<[string, Pass]>) {
      if (!passesByChain.has(P.chain)) passesByChain.set(P.chain, []);
      passesByChain.get(P.chain)!.push({ x: xi, side, ctrl: P.ctrl, lag: P.clampLag ?? 0, jnP: P.jnPrevCtrl, jnN: P.jnNextCtrl });
    }
  });
  const movers = mv.slice(0, 10).map(([d, i]) => {
    const [c, s] = slotOf.get(i) ?? [-1, -1];
    const len = c >= 0 ? chains[c].length : 0;
    const nearPasses = (passesByChain.get(c) ?? [])
      .map((pp) => ({ ...pp, dCtrl: +Math.min(Math.abs(pp.ctrl - s), len - Math.abs(pp.ctrl - s)).toFixed(2) }))
      .sort((a, b) => a.dCtrl - b.dCtrl).slice(0, 3);
    return {
      p: i, chain: c, slot: s, move2s: +d.toExponential(2), x: +pos[i * 2].toFixed(2), y: +pos[i * 2 + 1].toFixed(2),
      junc: near(jx, pos[i * 2], pos[i * 2 + 1]), xing: near(xs, pos[i * 2], pos[i * 2 + 1]), nearPasses,
    };
  });
  console.log(JSON.stringify({
    ...base, simAtEnd: +ps.simTime.toFixed(1), nMoving1e4: mv.filter(([d]) => d > 1e-4).length,
    nMoving1e3: mv.filter(([d]) => d > 1e-3).length, phases, movers,
    jnSep: +(ps.jnSep as number).toFixed(3),
  }));
}

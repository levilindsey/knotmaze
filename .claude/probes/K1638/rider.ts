// K1638: where are the standing riders (violationList rows) on an A maze, and when do they appear?
// Settle in 0.1 frames; print riders + maxMove each sim second; at the end, for each rider row:
// the 6 nearest particles (chain:slot, junctionOf), nearest fused joint and crossing, and the
// passes on those chains near the row.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/K1638/rider.ts <name=query> [capSim=20]
import { ParticleSystem } from "../../../src/physics/particle_system";
import { SleepGate, physicsQuiet } from "../../../src/physics/sleep_gate";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import { parseParams } from "../../../src/ui/url_state";

const [pair, cap0] = process.argv.slice(2);
const i = pair.indexOf("=");
const name = pair.slice(0, i), query = pair.slice(i + 1);
const CAP = +(cap0 ?? 20);
const p = parseParams(query);
const params = { ...p, title: "", glyphs2: "" };
const tuning = {
  temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
  smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
};
const graph = buildSceneGraph(params).graph;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = new ParticleSystem(graph) as any;
const gate = new SleepGate();
let lastSec = -1;
while (ps.simTime < CAP) {
  const s0 = ps.simTime;
  ps.step(0.1, tuning);
  if (gate.frame(physicsQuiet(ps), ps.simTime - s0)) { console.log(`${name} slept at ${ps.simTime.toFixed(2)}`); break; }
  const s = Math.floor(ps.simTime);
  if (s !== lastSec) {
    lastSec = s;
    const vl = ps.violationList;
    const rows: string[] = [];
    for (let k = 0; k < vl.n; k++) rows.push(`(${vl.data[k * 3].toFixed(1)},${vl.data[k * 3 + 1].toFixed(1)},d${vl.data[k * 3 + 2].toFixed(3)})`);
    console.log(`${name} t${s} riders ${vl.n} maxMove ${ps.maxMove.toExponential(2)} static ${ps.contactsStatic} ${rows.join(" ")}`);
  }
}
const pos: Float32Array = ps.positions;
const chains: number[][] = ps.chains;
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
const vl = ps.violationList;
for (let k = 0; k < vl.n; k++) {
  const x = vl.data[k * 3], y = vl.data[k * 3 + 1], dep = vl.data[k * 3 + 2];
  const dists: Array<[number, number]> = [];
  for (let q = 0; q < ps.particleCount; q++) dists.push([Math.hypot(pos[q * 2] - x, pos[q * 2 + 1] - y), q]);
  dists.sort((a, b) => a[0] - b[0]);
  const nearP = dists.slice(0, 6).map(([d, q]) => {
    const sl = slotOf.get(q);
    return `p${q}=c${sl?.[0]}:${sl?.[1]}@${d.toFixed(2)} juncOf=${ps.topology?.junctionOf?.[q] ?? "?"}`;
  });
  const nj = near(jx, x, y); const nx = near(xs, x, y);
  const X = crossings[nx[0]];
  console.log(`${name} RIDER${k} (${x.toFixed(2)},${y.toFixed(2)}) depth ${dep.toFixed(3)} tw ${p.threadWidth} nearJ J${nj[0]}@${nj[1]} nearX X${nx[0]}@${nx[1]} Xover c${X?.over.chain}:${X?.over.ctrl.toFixed(2)} lag${(X?.over.clampLag ?? 0).toFixed(2)} jn ${X?.over.jnPrevCtrl}/${X?.over.jnNextCtrl} Xunder c${X?.under.chain}:${X?.under.ctrl.toFixed(2)} lag${(X?.under.clampLag ?? 0).toFixed(2)} jn ${X?.under.jnPrevCtrl}/${X?.under.jnNextCtrl}`);
  console.log(`   nearParticles ${nearP.join(" ")}`);
  console.log(`   J${nj[0]} members ${JSON.stringify(jx[nj[0]]?.members)}`);
}
console.log(`${name} end t=${ps.simTime.toFixed(1)} riders ${ps.ridersPending} maxMove ${ps.maxMove.toExponential(2)}`);

// K1637 s1 arm census WITH CHECKPOINTS (arms_t): settled arcW at sim 10/20/30/40/50/60 s (no sleep stop), to see whether the under-1 w set is stable.
// K1637 s1 arm census: per junction arm, the LATTICE distance along the arm (build positions, which are the
// graph's lattice points) to the first crossing, against the SETTLED arc to the first crossing pass (centreline,
// in thread widths; K1626 s6_census's arm measure and settle: ps.step(0.1) to sleep or CAP sim-s).
//   node scripts/run_node.mjs .claude/probes/K1637/arms.mts <tag> [mazes=A_3,...]   (env CAP=40)
// Writes .claude/probes/K1637/out/<tag>/<maze>.json and prints one line per maze + the lattice-distance table.
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build, MAZES } from "../K1636/common.mts";
import { ParticleSystem } from "../../../src/physics/particle_system";
import { SleepGate, physicsQuiet } from "../../../src/physics/sleep_gate";
import { NODE_TYPE } from "../../../src/core/types";

const HERE = dirname(fileURLToPath(import.meta.url));
const tag = process.argv[2] ?? "base";
const names = process.argv[3] ? process.argv[3].split(",") : Object.keys(MAZES);
const CAP = +(process.env.CAP ?? 40);
const OUT = join(HERE, "out", tag);
mkdirSync(OUT, { recursive: true });

type Pass = { chain: number; ctrl: number };
type Arm = {
  j: number; node: string; at: [number, number]; kind: string; src: string; chain: number; slot: number; dir: number;
  latX: number | null; latDist: number | null; latEnd: string; latOther: number | null;
  x: number | null; arcW: number | null; ctrlDist: number | null; sameX: boolean | null;
};

for (const name of names) {
  const t0 = Date.now();
  const { p, plan, graph, pre } = build(MAZES[name]);
  const tuning: any = { temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend, smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth };
  const tw = p.threadWidth;
  const ps: any = new ParticleSystem(graph);
  const init: Float32Array = new Float32Array(ps.positions);
  const chains: number[][] = ps.chains;
  const brk: number[] = ps.chainBreakAfter;
  const slotOf = new Map<number, [number, number]>();
  chains.forEach((ch, c) => ch.forEach((q, s) => slotOf.set(q, [c, s])));
  const juncs = (ps.fusedJunctions as number[][]).map((g, id) => ({ id, members: g.map((m) => slotOf.get(m)!) }));
  // build-time crossing passes per chain (integer slots)
  const passAt = (list: Array<{ over: Pass; under: Pass }>): Map<number, Array<{ ctrl: number; x: number; side: number; other: Pass }>> => {
    const m = new Map<number, Array<{ ctrl: number; x: number; side: number; other: Pass }>>();
    list.forEach((X, xi) => {
      for (const [side, P, O] of [[0, X.over, X.under], [1, X.under, X.over]] as Array<[number, Pass, Pass]>) {
        if (!m.has(P.chain)) m.set(P.chain, []);
        m.get(P.chain)!.push({ ctrl: P.ctrl, x: xi, side, other: { chain: O.chain, ctrl: O.ctrl } });
      }
    });
    return m;
  };
  const passes0 = passAt(ps.crossings.map((X: any) => ({ over: { ...X.over }, under: { ...X.under } })));
  const jointSlots = new Map<number, Map<number, number>>();
  for (const J of juncs) for (const [c, s] of J.members) {
    if (!jointSlots.has(c)) jointSlots.set(c, new Map());
    jointSlots.get(c)!.set(s, J.id);
  }
  // plan source of each junction lattice point
  const key = (x: number, y: number): string => `${x.toFixed(3)},${y.toFixed(3)}`;
  const src = new Map<string, string>();
  for (const s of plan.spanningSplices) { src.set(key(s.a[0], s.a[1]), "span" + (s.strandA === s.strandB ? "S" : "")); src.set(key(s.b[0], s.b[1]), "span" + (s.strandA === s.strandB ? "S" : "")); }
  for (const s of plan.choiceSplices) { src.set(key(s.a[0], s.a[1]), "choice" + (s.strandA === s.strandB ? "S" : "")); src.set(key(s.b[0], s.b[1]), "choice" + (s.strandA === s.strandB ? "S" : "")); }
  for (const id of plan.spanningMerges) { const n = pre.nodes.get(id)!; src.set(key(n.latticePos[0], n.latticePos[1]), "spanMerge"); }
  for (const id of plan.fourWayMerges) { const n = pre.nodes.get(id)!; src.set(key(n.latticePos[0], n.latticePos[1]), "fourWay"); }
  for (const cut of [plan.entrance, plan.exit, ...plan.deadEndCuts]) if (cut.trim) { const n = pre.nodes.get(cut.trim.mergeCrossing); if (n) src.set(key(n.latticePos[0], n.latticePos[1]), "trim"); }

  // walk an arm on positions `pos` with passes `pm`: first pass (fractional ctrl) from slot s in dir d
  const walk = (pos: Float32Array, pm: Map<number, Array<{ ctrl: number; x: number; side: number; other: Pass }>>, c: number, s: number, d: number) => {
    const ch = chains[c]; const n = ch.length; const b = brk[c];
    let arc = 0; let k = s;
    for (let step = 0; step < n; step++) {
      const segSlot = d > 0 ? k : (k - 1 + n) % n;
      if (b >= 0 && segSlot === b) return { x: null, arc, end: "end", ctrlDist: null, other: null };
      const k2 = (k + d + n) % n;
      const a0x = pos[ch[k] * 2], a0y = pos[ch[k] * 2 + 1], a1x = pos[ch[k2] * 2], a1y = pos[ch[k2] * 2 + 1];
      const L = Math.hypot(a1x - a0x, a1y - a0y);
      let best: { t: number; x: number; other: Pass } | null = null;
      for (const q of pm.get(c) ?? []) {
        let t = q.ctrl - segSlot; if (t < 0) t += n; if (t >= n) t -= n;
        if (t < 0 || t > 1) continue;
        const tt = d > 0 ? t : 1 - t;
        if (step === 0 && tt < 1e-9) continue;
        if (!best || tt < best.t) best = { t: tt, x: q.x, other: q.other };
      }
      if (best) return { x: best.x, arc: arc + L * best.t, end: "x", ctrlDist: step + best.t, other: best.other.chain };
      arc += L; k = k2;
      const js = jointSlots.get(c)?.get(k);
      if (js !== undefined) return { x: null, arc, end: `J${js}`, ctrlDist: null, other: null };
      if (arc > 12) return { x: null, arc, end: "far", ctrlDist: null, other: null };
    }
    return { x: null, arc, end: "loop", ctrlDist: null, other: null };
  };
  const arms: Arm[] = [];
  for (const J of juncs) {
    const [c0, s0] = J.members[0];
    const at: [number, number] = [+init[chains[c0][s0] * 2].toFixed(3), +init[chains[c0][s0] * 2 + 1].toFixed(3)];
    const nodeId = graph.strands[c0].nodes[s0 / 2];
    const live: Array<[number, number, number]> = [];
    for (const [c, s] of J.members) for (const d of [1, -1]) {
      const n = chains[c].length; const segSlot = d > 0 ? s : (s - 1 + n) % n;
      if (brk[c] >= 0 && segSlot === brk[c]) continue;
      live.push([c, s, d]);
    }
    const kind = live.length === 3 ? "T" : live.length === 4 ? "X" : `${live.length}`;
    for (const [c, s, d] of live) {
      const w0 = walk(init, passes0, c, s, d);
      const isTerm = J.members.length >= 2 && (s === 0 || s === chains[c].length - 1) && brk[c] >= 0;
      arms.push({
        j: J.id, node: nodeId, at, kind: kind + (kind === "T" ? (isTerm ? "b" : "h") : ""), src: src.get(key(at[0], at[1])) ?? "?",
        chain: c, slot: s, dir: d, latX: w0.x, latDist: w0.x !== null ? +w0.arc.toFixed(3) : null, latEnd: w0.end, latOther: w0.other,
        x: null, arcW: null, ctrlDist: null, sameX: null,
      });
    }
  }
  // settle (s6_census recipe)
  const gate = new SleepGate(); const st0 = ps.simTime; let slept = Infinity; const CKS = [10, 20, 30, 40, 50, 60]; let ci = 0;
  const hist = arms.map(() => [] as Array<number | null>);
  while (ps.simTime < st0 + CAP) {
    const s0 = ps.simTime; ps.step(0.1, tuning);
    if (slept === Infinity && gate.frame(physicsQuiet(ps), ps.simTime - s0)) slept = ps.simTime - st0;
    if (ci < CKS.length && ps.simTime >= st0 + CKS[ci]) { const pp = passAt(ps.crossings); arms.forEach((a, i) => { const w = walk(ps.positions, pp, a.chain, a.slot, a.dir); hist[i].push(w.x === null ? null : +(w.arc / tw).toFixed(3)); }); ci++; }
  }
  arms.forEach((a: any, i) => { a.hist = hist[i]; });
  const pos: Float32Array = ps.positions;
  const passes1 = passAt(ps.crossings);
  for (const a of arms) {
    const w1 = walk(pos, passes1, a.chain, a.slot, a.dir);
    if (w1.x === null) continue;
    a.x = w1.x; a.arcW = +(w1.arc / tw).toFixed(3); a.ctrlDist = +w1.ctrlDist!.toFixed(3); a.sameX = w1.x === a.latX;
  }
  const withX = arms.filter((a) => a.arcW !== null);
  const u1 = withX.filter((a) => a.arcW! < 1);
  console.log(`${name} tw=${tw} J=${juncs.length} arms=${arms.length} withX=${withX.length} <1w:${u1.length} min=${Math.min(...withX.map((a) => a.arcW!)).toFixed(3)} sleep=${slept.toFixed(2)} ${Date.now() - t0}ms`);
  writeFileSync(join(OUT, `t_${name}.json`), JSON.stringify({ name, tw, slept, arms }, null, 0));
}

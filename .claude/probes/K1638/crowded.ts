// K1626 s6 census: settle a link in Node (census.ts's recipe), then measure
// (1) every fused junction's arms: the arc (world, along the particle
//     polyline) from the junction to the first crossing pass on that arm;
// (2) crowded pass pairs: two thread pieces within one thread width (2D,
//     centrelines) that neither cross there (proper intersection, or one on
//     each pass of one registered crossing within XWIN ctrl) nor meet at a
//     junction there (both within MEETW widths of arc of one junction),
//     within 3 widths of a junction. Pairs cluster into places.
// For each place it reports what the step does there: the 2D anti-riding
// floor's scale (angle ramp x pass cover x junction cover) and the depth
// difference the 3D capsule allows.
//
//   node scripts/run_node.mjs .claude/probes/K1626/s6_census.ts <outDir> [root] [name=query ...]
//
// Env: CAP (sim-s cap, 40), CLEAR (clear distance in widths, 1.5), XWIN (2.5),
// MEETW (1.0), S6 (json: globalThis.__K1626S6 from the start), S6F (json: set
// after a plain settle to sleep, then step to a re-sleep; measures both),
// VERB=1 (print every place).
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const [, , outDir, rootArg, ...rest] = process.argv;
const root = resolve(rootArg && !rootArg.includes("=") ? rootArg : process.cwd());
const pairs = (rootArg && rootArg.includes("=") ? [rootArg, ...rest] : rest).filter(Boolean);
const CAP = +(process.env.CAP ?? 40);
const CLEAR = +(process.env.CLEAR ?? 1.5);
const XWIN = +(process.env.XWIN ?? 2.5);
const MEETW = +(process.env.MEETW ?? 1.0);
const VERB = process.env.VERB === "1";
mkdirSync(outDir, { recursive: true });

const A = "FGH1HtvQeDjm6e4BII";
const DEFAULT: Array<[string, string]> = [
  ["A_3", `?3.${A}`], ["A_4", `?4.${A}`], ["A_6", `?6.${A}`], ["L", "?3.FCBQ1H6L4-6NPbeg8HHN09w"],
];
const jobs: Array<[string, string]> = pairs.length
  ? pairs.map((p) => { const i = p.indexOf("="); return [p.slice(0, i), p.slice(i + 1)] as [string, string]; })
  : DEFAULT;

const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
import { ParticleSystem } from "../../../src/physics/particle_system";
import { SleepGate, physicsQuiet } from "../../../src/physics/sleep_gate";
import { buildSceneGraph } from "../../../src/core/scene_graph";
import { parseParams } from "../../../src/ui/url_state";
const G = globalThis as unknown as { __K1626S6?: unknown };

type Pass = { chain: number; ctrl: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PS = any;

function measure(ps: PS, tw: number, tag: string): Record<string, unknown> {
  const pos: Float32Array = ps.positions;
  const zp: Float32Array = ps.zPos;
  const chains: number[][] = ps.chains;
  const brk: number[] = ps.chainBreakAfter;
  const slotOf = new Map<number, [number, number]>();
  chains.forEach((ch, c) => ch.forEach((p, s) => slotOf.set(p, [c, s])));
  const juncs = (ps.fusedJunctions as number[][]).map((g, id) => {
    let x = 0, y = 0; for (const m of g) { x += pos[m * 2]; y += pos[m * 2 + 1]; }
    return { id, x: x / g.length, y: y / g.length, members: g.map((m) => slotOf.get(m)!) };
  });
  const crossings = ps.crossings as Array<{ over: Pass; under: Pass }>;
  const passesOn = new Map<number, Array<{ ctrl: number; x: number; side: number }>>();
  crossings.forEach((X, xi) => {
    for (const [side, P] of [[0, X.over], [1, X.under]] as Array<[number, Pass]>) {
      if (!passesOn.has(P.chain)) passesOn.set(P.chain, []);
      passesOn.get(P.chain)!.push({ ctrl: P.ctrl, x: xi, side });
    }
  });
  const jointSlots = new Map<number, Map<number, number>>(); // chain -> slot -> junction
  for (const J of juncs) for (const [c, s] of J.members) {
    if (!jointSlots.has(c)) jointSlots.set(c, new Map());
    jointSlots.get(c)!.set(s, J.id);
  }
  const P2 = (p: number): [number, number] => [pos[p * 2], pos[p * 2 + 1]];
  // (1) arms
  const arms: Array<Record<string, unknown>> = [];
  // per particle: arc to each junction it is an arm particle of (within 4 w)
  const armArc = new Map<number, Array<[number, number]>>(); // particle -> [junction, arc]
  const addArc = (p: number, j: number, a: number): void => {
    if (!armArc.has(p)) armArc.set(p, []);
    const l = armArc.get(p)!; const e = l.find((q) => q[0] === j);
    if (e) e[1] = Math.min(e[1], a); else l.push([j, a]);
  };
  for (const J of juncs) {
    for (const [c, s] of J.members) {
      const ch = chains[c]; const n = ch.length; const b = brk[c];
      for (const d of [1, -1]) {
        let arc = 0; let k = s; let first: Record<string, unknown> | null = null; let endKind = "max";
        addArc(ch[s], J.id, 0);
        for (let step = 0; step < n; step++) {
          const segSlot = d > 0 ? k : (k - 1 + n) % n;
          if (b >= 0 && segSlot === b) { endKind = "end"; break; }
          const k2 = (k + d + n) % n;
          const a0 = P2(ch[k]); const a1 = P2(ch[k2]);
          const L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
          // passes on this segment
          let best: { t: number; x: number; side: number; ctrl: number } | null = null;
          for (const q of passesOn.get(c) ?? []) {
            const lo = segSlot, f = q.ctrl;
            let t = f - lo; if (t < 0) t += n; if (t >= n) t -= n;
            if (t < 0 || t > 1) continue;
            const tt = d > 0 ? t : 1 - t;
            if (step === 0 && tt < 1e-9) continue;
            if (!best || tt < best.t) best = { t: tt, x: q.x, side: q.side, ctrl: f };
          }
          if (best) {
            const X = crossings[best.x];
            const o = best.side === 0 ? X.under : X.over;
            const ochain = chains[o.chain];
            const oi = Math.floor(o.ctrl); const ot = o.ctrl - oi; const on = ochain.length;
            const pa = P2(ochain[((oi % on) + on) % on]); const pb = P2(ochain[(((oi + 1) % on) + on) % on]);
            const xp = [a0[0] + (a1[0] - a0[0]) * best.t, a0[1] + (a1[1] - a0[1]) * best.t];
            const op = [pa[0] + (pb[0] - pa[0]) * ot, pa[1] + (pb[1] - pa[1]) * ot];
            const cx = (xp[0] + op[0]) / 2, cy = (xp[1] + op[1]) / 2;
            first = { j: J.id, chain: c, slot: s, dir: d, x: best.x, side: best.side ? "under" : "over",
              ctrlDist: +Math.abs(arc === 0 && step === 0 ? best.t : step + best.t).toFixed(3),
              arcW: +((arc + L * best.t) / tw).toFixed(3), eucW: +(Math.hypot(cx - J.x, cy - J.y) / tw).toFixed(3),
              otherChain: o.chain, otherCtrl: +o.ctrl.toFixed(3) };
            break;
          }
          arc += L; k = k2;
          if (arc < 4 * tw) addArc(ch[k], J.id, arc);
          const js = jointSlots.get(c)?.get(k);
          if (js !== undefined) { endKind = `J${js}`; break; }
          if (arc > 8 * tw) { endKind = "far"; break; }
        }
        arms.push(first ?? { j: J.id, chain: c, slot: s, dir: d, x: null, end: endKind, arcW: null });
      }
    }
  }
  const armX = arms.filter((a) => a.x !== null) as Array<{ arcW: number; eucW: number; j: number; x: number }>;
  const under = armX.filter((a) => a.arcW < CLEAR);
  // (2) crowded pairs near junctions
  const next: Int32Array = ps.topology.next;
  const chainOf: Int32Array = ps.topology.chainOf;
  const ctrlOf: Int32Array = ps.topology.ctrlOf;
  const segs: number[] = [];
  const R = 3 * tw + 1.5 * tw;
  for (let c = 0; c < chains.length; c++) {
    const ch = chains[c];
    for (let s = 0; s < ch.length; s++) {
      if (brk[c] >= 0 && s === brk[c]) continue;
      const p = ch[s]; const x = pos[p * 2], y = pos[p * 2 + 1];
      if (juncs.some((J) => Math.hypot(J.x - x, J.y - y) < R)) segs.push(p);
    }
  }
  // registered crossing membership within XWIN ctrl
  const memb = (p: number): Array<[number, number]> => {
    const c = chainOf[p]; const k = ctrlOf[p]; const n = chains[c].length; const out: Array<[number, number]> = [];
    for (const q of passesOn.get(c) ?? []) {
      let d = Math.abs(k + 0.5 - q.ctrl) % n; d = Math.min(d, n - d);
      if (d <= XWIN) out.push([q.x, q.side]);
    }
    return out;
  };
  const collisionDist = tw * 1.16;
  const pcSlot: Int32Array = ps.passCoverSlot; const pcCov: Float32Array = ps.passCoverCov;
  const jcId: Int32Array = ps.jnCoverId; const jcCov: Float32Array = ps.jnCoverCov;
  type Hit = { i: number; j: number; d: number; jn: number; dz: number; sin: number; par: number; pcov: number; jcov: number };
  const hits: Hit[] = [];
  for (let a = 0; a < segs.length; a++) {
    const i = segs[a]; const i2 = next[i];
    for (let bb = a + 1; bb < segs.length; bb++) {
      const j = segs[bb]; const j2 = next[j];
      if (chainOf[i] === chainOf[j]) {
        const n = chains[chainOf[i]].length; let d = Math.abs(ctrlOf[i] - ctrlOf[j]); d = Math.min(d, n - d);
        if (d <= 4) continue;
      }
      const p1x = pos[i * 2], p1y = pos[i * 2 + 1], d1x = pos[i2 * 2] - p1x, d1y = pos[i2 * 2 + 1] - p1y;
      const p2x = pos[j * 2], p2y = pos[j * 2 + 1], d2x = pos[j2 * 2] - p2x, d2y = pos[j2 * 2 + 1] - p2y;
      if (Math.abs(p1x - p2x) > 3 * tw || Math.abs(p1y - p2y) > 3 * tw) continue;
      const rx = p1x - p2x, ry = p1y - p2y;
      const aa = d1x * d1x + d1y * d1y, e = d2x * d2x + d2y * d2y, f = d2x * rx + d2y * ry, c0 = d1x * rx + d1y * ry, b = d1x * d2x + d1y * d2y;
      const den = aa * e - b * b;
      let s = den > 1e-12 ? (b * f - c0 * e) / den : 0; s = Math.max(0, Math.min(1, s));
      let t = e > 1e-12 ? (b * s + f) / e : 0; t = Math.max(0, Math.min(1, t));
      if (t === 0 || t === 1) s = Math.max(0, Math.min(1, aa > 1e-12 ? (b * t - c0) / aa : 0));
      const qx = p1x + d1x * s, qy = p1y + d1y * s, rx2 = p2x + d2x * t, ry2 = p2y + d2y * t;
      const d2 = Math.hypot(qx - rx2, qy - ry2);
      if (d2 >= tw) continue;
      const mx = (qx + rx2) / 2, my = (qy + ry2) / 2;
      let jn = -1, jd = Infinity;
      for (const J of juncs) { const dd = Math.hypot(J.x - mx, J.y - my); if (dd < jd) { jd = dd; jn = J.id; } }
      if (jd > 3 * tw) continue;
      const denom2 = d1x * d2y - d1y * d2x;
      if (Math.abs(denom2) > 1e-12) {
        const u = (-rx * d2y + ry * d2x) / denom2, v = (-rx * d1y + ry * d1x) / denom2;
        if (u > 0 && u < 1 && v > 0 && v < 1) continue; // they cross here
      }
      const mi = memb(i), mj = memb(j);
      if (mi.some(([x, sd]) => mj.some(([y, se]) => x === y && sd !== se))) continue; // one registered crossing's two passes
      const ai = armArc.get(i) ?? [], aj = armArc.get(j) ?? [];
      const ai2 = armArc.get(i2) ?? [], aj2 = armArc.get(j2) ?? [];
      const arcI = (q: number): number => Math.min(...[...ai, ...ai2].filter((z) => z[0] === q).map((z) => z[1]), Infinity);
      const arcJ = (q: number): number => Math.min(...[...aj, ...aj2].filter((z) => z[0] === q).map((z) => z[1]), Infinity);
      const meet = juncs.some((J) => arcI(J.id) <= MEETW * tw && arcJ(J.id) <= MEETW * tw);
      if (meet) continue;
      // what the step does here
      const lp = Math.sqrt(aa * e); const sin = lp > 1e-12 ? Math.abs(denom2) / lp : 1;
      const par = Math.max(0, Math.min(1, (0.8 - sin) / 0.25));
      let pcov = 0;
      for (const ea of [i, i2]) for (const eb of [j, j2]) for (let u = 0; u < 4; u++) {
        const va = pcSlot[ea * 4 + u]; if (va < 0) break;
        for (let v = 0; v < 4; v++) { const vb = pcSlot[eb * 4 + v]; if (vb < 0) break;
          if ((va >> 1) === (vb >> 1) && (va & 1) !== (vb & 1)) pcov = Math.max(pcov, Math.min(pcCov[ea * 4 + u], pcCov[eb * 4 + v])); }
      }
      let jcov = 0;
      if (jcId.length) for (const ea of [i, i2]) for (const eb of [j, j2]) for (let u = 0; u < 2; u++) {
        const va = jcId[ea * 2 + u]; if (va < 0) break;
        for (let v = 0; v < 2; v++) { const vb = jcId[eb * 2 + v]; if (vb < 0) break;
          if (va === vb) jcov = Math.max(jcov, Math.min(jcCov[ea * 2 + u], jcCov[eb * 2 + v])); }
      }
      const dz = (zp[i] * (1 - s) + zp[i2] * s) - (zp[j] * (1 - t) + zp[j2] * t);
      hits.push({ i, j, d: d2, jn, dz, sin, par, pcov, jcov });
    }
  }
  // cluster: same chain pair, slots within 3 on both
  const cl: Array<{ ci: number; cj: number; si: number[]; sj: number[]; min: Hit; n: number }> = [];
  for (const h of hits) {
    const ci = chainOf[h.i], cj = chainOf[h.j], si = ctrlOf[h.i], sj = ctrlOf[h.j];
    let g = cl.find((q) => q.ci === ci && q.cj === cj && q.si.some((x) => Math.abs(x - si) <= 3) && q.sj.some((x) => Math.abs(x - sj) <= 3));
    if (!g) { g = { ci, cj, si: [], sj: [], min: h, n: 0 }; cl.push(g); }
    g.si.push(si); g.sj.push(sj); g.n++; if (h.d < g.min.d) g.min = h;
  }
  const places = cl.map((g) => ({ j: g.min.jn, ci: g.ci, cj: g.cj, si: [Math.min(...g.si), Math.max(...g.si)], sj: [Math.min(...g.sj), Math.max(...g.sj)],
    n: g.n, dW: +(g.min.d / tw).toFixed(3), dzW: +(g.min.dz / tw).toFixed(3), sin: +g.min.sin.toFixed(2), par: +g.min.par.toFixed(2),
    pcov: +g.min.pcov.toFixed(2), jcov: +g.min.jcov.toFixed(2),
    floor2dW: +((1.16 * g.min.par * (1 - Math.max(g.min.pcov, g.min.jcov)))).toFixed(3),
    x: +((pos[g.min.i * 2] + pos[g.min.j * 2]) / 2).toFixed(3), y: +((pos[g.min.i * 2 + 1] + pos[g.min.j * 2 + 1]) / 2).toFixed(3) }));
  places.sort((p, q) => p.dW - q.dW);
  const minArm = armX.length ? Math.min(...armX.map((a) => a.arcW)) : Infinity;
  const line = `${tag} arms=${arms.length} withX=${armX.length} min=${minArm.toFixed(3)}w <${CLEAR}w:${under.length} <1w:${armX.filter((a) => a.arcW < 1).length} <2w:${armX.filter((a) => a.arcW < 2).length} | crowded places=${places.length} minD=${places.length ? places[0].dW : "-"}w <0.75w:${places.filter((p) => p.dW < 0.75).length}`;
  console.log(line);
  if (VERB) {
    for (const a of armX.filter((a) => a.arcW < CLEAR).sort((p, q) => p.arcW - q.arcW)) console.log("  arm", JSON.stringify(a));
    for (const p of places) console.log("  place", JSON.stringify(p));
  }
  void collisionDist;
  return { line, arms, places };
}

for (const [name, q0] of jobs) {
  const p = parseParams(q0);
  const params = { ...p, title: "", glyphs2: "" };
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = buildSceneGraph(params).graph;
  G.__K1626S6 = process.env.S6 ? JSON.parse(process.env.S6) : undefined;
  const ps = new ParticleSystem(graph);
  // K1638: RAW=1 restores the pre-K1638 ridersPending getter on this instance (master census).
  if (process.env.RAW === "1") {
    Object.defineProperty(ps, "ridersPending", { get() { return (this as { violationList: { n: number } }).violationList.n; } });
  }
  const settle = (cap: number): number => {
    const gate = new SleepGate(); const t0 = ps.simTime;
    while (ps.simTime < t0 + cap) {
      const s0 = ps.simTime; ps.step(0.1, tuning);
      if (gate.frame(physicsQuiet(ps), ps.simTime - s0)) return ps.simTime - t0;
    }
    return Infinity;
  };
  const w0 = performance.now();
  const slept = settle(CAP);
  const wall = performance.now() - w0;
  const tw = p.threadWidth;
  console.log(`${name} tw=${tw} parts=${ps.particleCount} X=${ps.crossings.length} J=${ps.fusedJunctions.length} sleep=${slept.toFixed(2)} wall=${wall.toFixed(0)}ms riders=${ps.ridersPending} maxMove=${ps.maxMove.toExponential(2)} settled=${ps.settleComplete}`);
  const m0 = measure(ps, tw, `${name}`);
  let m1: Record<string, unknown> | null = null; let reslept = NaN;
  if (process.env.S6F) {
    G.__K1626S6 = JSON.parse(process.env.S6F);
    reslept = settle(+(process.env.CAP2 ?? 20));
    console.log(`${name} frozen+S6F re-sleep=${reslept.toFixed(2)}`);
    m1 = measure(ps, tw, `${name}+F`);
  }
  const pos: Float32Array = ps.positions;
  const chains: number[][] = ps.chains;
  const slotOf = new Map<number, [number, number]>();
  chains.forEach((ch, c) => ch.forEach((pp, s) => slotOf.set(pp, [c, s])));
  const juncs = (ps.fusedJunctions as number[][]).map((g, id) => {
    let x = 0, y = 0; for (const m of g) { x += pos[m * 2]; y += pos[m * 2 + 1]; }
    return { id, x: x / g.length, y: y / g.length, members: g.map((m) => slotOf.get(m)!) };
  });
  const at = (c: number, f: number): [number, number] => {
    const ch = chains[c]; const n = ch.length; const i0 = Math.floor(f); const t = f - i0;
    const a = ch[((i0 % n) + n) % n]; const b = ch[(((i0 + 1) % n) + n) % n];
    return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
  };
  const xs = (ps.crossings as Array<{ over: Pass; under: Pass }>).map((X, id) => {
    const a = at(X.over.chain, X.over.ctrl); const b = at(X.under.chain, X.under.ctrl);
    return { id, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, over: { chain: X.over.chain, ctrl: X.over.ctrl }, under: { chain: X.under.chain, ctrl: X.under.ctrl } };
  });
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ name, query: q0, tw, sleep: slept, reslept, wall, positions: Array.from(pos), zPos: Array.from(ps.zPos as Float32Array), chains, brk: ps.chainBreakAfter, juncs, xs, m0, m1, viol: Array.from(((ps as any).violationList.data as Float32Array).slice(0, (ps as any).violationList.n * 3)) }));
}

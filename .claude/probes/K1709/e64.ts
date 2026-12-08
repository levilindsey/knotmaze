// K1709 stage 3: a load settle stepped like scripts/fold_census.ts (ps.step(1/60) frames, the sleep
// gate's physicsQuiet), for eyes-census rows that sleep late. Reports the sleep time and, at sim T,
// the fastest-moving particles over the next second (chain:ctrl, mean step) with the emergent rows
// and held rows (K1709 s3 hold) within 2 of them.
//   node scripts/run_node.mjs .claude/probes/K1709/e64.ts <query> [T] [CAP]
// Env as the hooks read them: HOLDON / HOLDOFF / OWN0E / SLOT4E (hooks.ps1 -On).
import { ParticleSystem } from "../../../src/physics/particle_system";
import { generateLatticeKnotwork } from "../../../src/core/lattice_grower";
import { buildMazePlan, DEFAULT_MAZE_PARAMS } from "../../../src/core/maze_plan";
import { planAnchors } from "../../../src/core/shapes";
import { applyMazePlan, applyMazeCuts } from "../../../src/core/maze_apply";
import { parseParams } from "../../../src/ui/url_state";
import { physicsQuiet, QUIET_WINDOW } from "../../../src/physics/sleep_gate";


const [, , query, ta, capa] = process.argv;
const T = +(ta ?? 10);
const CAP = +(capa ?? 40);
// the scene and tuning exactly as scripts/fold_census.ts builds them (no host, no scene graph)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const params: any = parseParams(query);
const graph = generateLatticeKnotwork({ gridSize: params.gridSize, weaveDensity: params.weaveDensity, turnBias: params.turnBias, randSeed: params.seed, shape: params.shape });
if (params.mazeFabric) {
  const plan = buildMazePlan(graph, { ...DEFAULT_MAZE_PARAMS, branchDensity: params.branchDensity, fourWayFraction: params.fourWayFraction, deadEndDensity: params.deadEnds ? params.deadEndDensity : 0, entranceClearance: params.entranceClearance, exitClearance: params.exitClearance, junctionSpacing: params.junctionSpacing, ...planAnchors(params.shape, params.gridSize, params.startAnchor, params.exitAnchor) });
  applyMazeCuts(graph, plan, applyMazePlan(graph, plan));
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps: any = new ParticleSystem(graph);
const tuning = { temperature: 0, slack: params.slack, drag: params.drag, repulsion: params.repulsion, bend: params.bend, smooth: params.smooth, stiffness: params.stiffness, gridAlign: params.gridAlign, threadWidth: params.threadWidth };
const n: number = ps.particleCount;
const where = (p: number): string => `c${ps.topology.chainOf[p]}:${ps.topology.ctrlOf[p]}`;
// Env PAIRP=<particle>: log every floor (kind 0) / capsule (1) push on a pair touching it over [T, T+1)
// and print the top pairs by summed |push|, split by substep parity. SKIPP=<particle>: switch those
// pairs' collision off from sim T (needs the S3HOOK lines).
// K1709 s3b: PAIRP / SKIPP / PHASEP also take <chain>:<ctrl>.
const pIdx = (s: string | undefined): number => s === undefined ? -1 : s.includes(":") ? ps.chains[+s.split(":")[0]][+s.split(":")[1]] : +s;
const pairP = pIdx(process.env.PAIRP);
const skipP = pIdx(process.env.SKIPP);
const pairW = new Map<string, number[]>();
let subN = 0;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).__s3 = {
  skip(i: number, j: number): boolean {
    if (skipP < 0 || ps.simTime < T) return false;
    const nx = ps.topology.next;
    return i === skipP || j === skipP || nx[i] === skipP || nx[j] === skipP;
  },
  log(i: number, i2: number, j: number, j2: number, kind: number, dx: number, dy: number, s: number, tt: number, def: number) {
    if (pairP < 0 || ps.simTime < T || ps.simTime >= T + 1) return;
    if (i !== pairP && i2 !== pairP && j !== pairP && j2 !== pairP) return;
    const key = `${where(i)}-${where(i2)} x ${where(j)}-${where(j2)} k${kind}`;
    const w = pairW.get(key) ?? [0, 0, 0, 0, 0];
    w[Math.round(ps.simTime * 120) & 1] += Math.hypot(dx, dy); w[2]++; w[3] = Math.max(w[3], def); w[4] = s * 10 + tt;
    pairW.set(key, w);
  },
};
// Env PHASEP=<particle>: that particle's displacement per solver phase over [T, T+1), summed by substep
// parity (signed x,y; mean per substep), through ps.probe / ps.runSubstep wrappers.
const phaseP = pIdx(process.env.PHASEP);
const phase = new Map<string, number[]>();
if (phaseP >= 0) {
  let lx = 0, ly = 0, par = 0, subK = 0;
  const orig = ps.runSubstep.bind(ps);
  ps.runSubstep = function (tt: unknown): void { lx = ps.positions[phaseP * 2]; ly = ps.positions[phaseP * 2 + 1]; par = subK++ & 1; orig(tt); };
  ps.probe = function (label: string): void {
    if (label === "slide+transversality") par = subK++ & 1;
    const x = ps.positions[phaseP * 2], y = ps.positions[phaseP * 2 + 1];
    if (ps.simTime >= T && ps.simTime < T + 1) { const w = phase.get(label) ?? [0, 0, 0, 0, 0, 0]; w[par * 2] += x - lx; w[par * 2 + 1] += y - ly; w[4 + par]++; phase.set(label, w); }
    lx = x; ly = y;
  };
}
// Env OWNOFFAT=<t>: the ownership rule off from sim t; OWNONAT=<t>: off until sim t (the __s3own hook;
// leave OWN0E unset).
const ownOffAt = process.env.OWNOFFAT !== undefined ? +process.env.OWNOFFAT : -1;
const ownOnAt = process.env.OWNONAT !== undefined ? +process.env.OWNONAT : -1;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
if (ownOnAt >= 0) (globalThis as any).__s3own = false;
// Env ROWOFF=<ca>:<ka>:<cb>:<kb> (K1709 s3b): that emergent / held row (either order, both ctrls within 1.5)
// adds no PassCover windows from sim ROWOFFAT (default T). Needs the S3HOOK lines (hooks.ps1 -On).
if (process.env.ROWOFF !== undefined) {
  const [rca, rka, rcb, rkb] = process.env.ROWOFF.split(":").map(Number);
  const rAt = process.env.ROWOFFAT !== undefined ? +process.env.ROWOFFAT : T;
  const cl = (c: number, a: number, b: number): boolean => { const L = ps.chains[c].length; const d = Math.abs(a - b) % L; return Math.min(d, L - d) < 1.5; };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).__s3row = (ca: number, ka: number, cb: number, kb: number, t: number): boolean =>
    t >= rAt && ((ca === rca && cb === rcb && cl(ca, ka, rka) && cl(cb, kb, rkb)) || (ca === rcb && cb === rca && cl(ca, ka, rkb) && cl(cb, kb, rka)));
}
let still = 0;
let slept: number | null = null;
let reported = false;
const acc = new Float64Array(n);
let accN = 0;
const prev = new Float32Array(n * 2);
const vN: number[] = [];
const vRows = new Map<string, { n: number; lo: number; hi: number }>();
let parked = 0;
const loud: string[] = [];
while (ps.simTime < CAP) {
  const before: number = ps.simTime;
  prev.set(ps.positions.subarray(0, n * 2));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (ownOffAt >= 0 && ps.simTime >= ownOffAt) (globalThis as any).__s3own = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (ownOnAt >= 0 && ps.simTime >= ownOnAt) (globalThis as any).__s3own = undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (process.env.HOWNONAT !== undefined) (globalThis as any).__s3lag = ps.simTime < +process.env.HOWNONAT ? "nohown" : undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (process.env.LAGONAT !== undefined) (globalThis as any).__s3lag = ps.simTime < +process.env.LAGONAT ? false : undefined;
  ps.step(1 / 60, tuning); subN++;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (process.env.XLOG !== undefined && ps.simTime >= T && ps.simTime < T + 0.25) { const X: any = (ps as any).crossings[+process.env.XLOG]; console.log(`  XL t ${ps.simTime.toFixed(3)} o ${X.over.ctrl.toFixed(3)} ${X.over.intersected} ${(X.over.clampLag ?? 0).toFixed(3)} u ${X.under.ctrl.toFixed(3)} ${X.under.intersected} ${(X.under.clampLag ?? 0).toFixed(3)} c (${(ps as any).contacts[+process.env.XLOG * 2].toFixed(2)},${(ps as any).contacts[+process.env.XLOG * 2 + 1].toFixed(2)}) rows ${(() => { const col = ps.emergentCollector; const cx = (ps as any).contacts[+process.env.XLOG * 2], cy = (ps as any).contacts[+process.env.XLOG * 2 + 1]; const r: string[] = []; for (let k = 0; k < col.n; k++) { const pi = col.data[k * 4] | 0, pj = col.data[k * 4 + 2] | 0, u = col.data[k * 4 + 1]; const nx = (ps as any).next ? 0 : 0; const ix = ps.positions[pi * 2], iy = ps.positions[pi * 2 + 1]; const d = Math.hypot(ix - cx, iy - cy); if (d < 1.5) r.push(`${where(pi)}+${u.toFixed(2)}x${where(pj)}+${col.data[k * 4 + 3].toFixed(2)}@${d.toFixed(2)}`); } return r.join(" "); })()}`); }
  if (ps.simTime >= T && ps.simTime < T + 1) {
    for (let p = 0; p < n; p++) acc[p] += Math.hypot(ps.positions[p * 2] - prev[p * 2], ps.positions[p * 2 + 1] - prev[p * 2 + 1]);
    accN++;
    const vl = ps.violationList; vN.push(vl.n);
    for (let v = 0; v < vl.n; v++) { const key = `,`; const r = vRows.get(key) ?? { n: 0, lo: 9, hi: 0 }; r.n++; r.lo = Math.min(r.lo, vl.data[v * 3 + 2]); r.hi = Math.max(r.hi, vl.data[v * 3 + 2]); vRows.set(key, r); }
    if (ps.ridersParked) parked++;
    if (!physicsQuiet(ps) && loud.length < 8) { let bp = 0, bd = 0; for (let p = 0; p < n; p++) { const dd = Math.hypot(ps.positions[p * 2] - prev[p * 2], ps.positions[p * 2 + 1] - prev[p * 2 + 1]); if (dd > bd) { bd = dd; bp = p; } } let sp = 0, sd = 0; for (let p = 0; p < n; p++) { const dd = Math.max(Math.abs(ps.positions[p * 2] - ps.prev[p * 2]), Math.abs(ps.positions[p * 2 + 1] - ps.prev[p * 2 + 1])); if (dd > sd) { sd = dd; sp = p; } } loud.push(`sub ${sd.toExponential(2)} at ${where(sp)} (${(ps.positions[sp * 2] - ps.prev[sp * 2]).toFixed(3)},${(ps.positions[sp * 2 + 1] - ps.prev[sp * 2 + 1]).toFixed(3)}) t ${ps.simTime.toFixed(3)} maxMove ${ps.maxMove.toExponential(2)} settle ${ps.settleComplete} riders ${ps.ridersPending} frameMax ${bd.toExponential(2)} at ${where(bp)}`); }
  } else if (ps.simTime >= T + 1 && !reported) {
    reported = true;
    const idx = Array.from({ length: n }, (_, p) => p).sort((a, b) => acc[b] - acc[a]).slice(0, 12);
    console.log(`at ${T}..${T + 1}: frames ${accN}, parked ${parked}, violation rows per frame ${Math.min(...vN)}-${Math.max(...vN)}`);
    for (const [k, r] of vRows) { const [vx, vy] = k.split(',').map(Number); let bp = -1, bd = 9; for (let p = 0; p < n; p++) { const dd = Math.hypot(ps.positions[p * 2] - vx, ps.positions[p * 2 + 1] - vy); if (dd < bd) { bd = dd; bp = p; } } console.log(`  V ${k} frames ${r.n} depth ${r.lo.toFixed(3)}-${r.hi.toFixed(3)} near ${where(bp)}`); }
    for (const l of loud) console.log('  L ' + l);
    for (const [k, w] of phase) console.log(`  F ${k.padEnd(22)} even (${(w[0] / w[4]).toFixed(4)},${(w[1] / w[4]).toFixed(4)}) odd (${(w[2] / w[5]).toFixed(4)},${(w[3] / w[5]).toFixed(4)}) n ${w[4]}/${w[5]}`);
    if (pairP >= 0) { const rows = [...pairW].sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 10); for (const [k, w] of rows) console.log(`  P ${k} even ${w[0].toExponential(2)} odd ${w[1].toExponential(2)} n ${w[2]} maxDef ${w[3].toFixed(3)}`); }
    console.log(`at ${T}..${T + 1}: top movers (mean per frame)`);
    for (const p of idx) console.log(`  ${where(p)} p${p} ${(acc[p] / accN).toExponential(2)} at ${ps.positions[p * 2].toFixed(2)},${ps.positions[p * 2 + 1].toFixed(2)}`);
    const top = idx[0];
    const tx = ps.positions[top * 2], ty = ps.positions[top * 2 + 1];
    const col = ps.emergentCollector;
    for (let k = 0; k < col.n; k++) {
      const pi = col.data[k * 4] | 0, pj = col.data[k * 4 + 2] | 0;
      const d = Math.hypot(ps.positions[pi * 2] - tx, ps.positions[pi * 2 + 1] - ty);
      if (d < 3) console.log(`  E${k} ${where(pi)}+${col.data[k * 4 + 1].toFixed(2)} x ${where(pj)}+${col.data[k * 4 + 3].toFixed(2)} (${d.toFixed(2)} away)`);
    }
    // K1709 s3b: env SITE=<chain>:<k0>:<k1> - that stretch's points, the crossings on it (pass ctrls, bound
    // points, contact) and the emergent rows on it (intersection point), at T+1.
    if (process.env.SITE !== undefined) {
      const [sc, k0, k1] = process.env.SITE.split(":").map(Number);
      const ch: number[] = ps.chains[sc];
      const at = (c: number, k: number): [number, number] => { const cc: number[] = ps.chains[c]; const L = cc.length; const b = Math.floor(k); const fr = k - b; const a = cc[((b % L) + L) % L], d = cc[(((b + 1) % L) + L) % L]; return [ps.positions[a * 2] + fr * (ps.positions[d * 2] - ps.positions[a * 2]), ps.positions[a * 2 + 1] + fr * (ps.positions[d * 2 + 1] - ps.positions[a * 2 + 1])]; };
      console.log(`  S c${sc} ${k0}..${k1}: ` + Array.from({ length: k1 - k0 + 1 }, (_, i) => { const p = ch[(k0 + i) % ch.length]; return `${k0 + i}(${ps.positions[p * 2].toFixed(2)},${ps.positions[p * 2 + 1].toFixed(2)})`; }).join(' '));
      (ps.crossings as Array<{ over: { chain: number; ctrl: number }; under: { chain: number; ctrl: number } }>).forEach((X, c) => {
        const on = (P: { chain: number; ctrl: number }): boolean => P.chain === sc && P.ctrl >= k0 - 1 && P.ctrl <= k1 + 1;
        if (!on(X.over) && !on(X.under)) return;
        const a = at(X.over.chain, X.over.ctrl), b = at(X.under.chain, X.under.ctrl);
        console.log(`  SX${c} over c${X.over.chain}:${X.over.ctrl.toFixed(3)} (${a[0].toFixed(2)},${a[1].toFixed(2)}) under c${X.under.chain}:${X.under.ctrl.toFixed(3)} (${b[0].toFixed(2)},${b[1].toFixed(2)}) torn ${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(3)} contact (${ps.contacts[c * 2].toFixed(2)},${ps.contacts[c * 2 + 1].toFixed(2)})`);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const pf = (P: any): string => `int ${P.intersected} lag ${(P.clampLag ?? 0).toFixed(3)} dF ${P.displayF?.toFixed(3)} jn ${P.jnPrevCtrl?.toFixed(2)}/${P.jnNextCtrl?.toFixed(2)} prev ${ps.passPrev.get(P)?.ctrl.toFixed(2)} next ${ps.passNext.get(P)?.ctrl.toFixed(2)} brk ${ps.chainBreakAfter[P.chain]} len ${ps.chains[P.chain].length}`;
        console.log(`    over: ${pf(X.over)}`); console.log(`    under: ${pf(X.under)}`);
      });
      for (let k = 0; k < col.n; k++) {
        const pi = col.data[k * 4] | 0, pj = col.data[k * 4 + 2] | 0;
        if (ps.topology.chainOf[pi] !== sc && ps.topology.chainOf[pj] !== sc) continue;
        const ka = ps.topology.ctrlOf[pi] + col.data[k * 4 + 1], kb = ps.topology.ctrlOf[pj] + col.data[k * 4 + 3];
        if (!((ka >= k0 && ka <= k1) || (kb >= k0 && kb <= k1))) continue;
        const q = at(ps.topology.chainOf[pi], ka);
        console.log(`  SE c${ps.topology.chainOf[pi]}:${ka.toFixed(3)} x c${ps.topology.chainOf[pj]}:${kb.toFixed(3)} at (${q[0].toFixed(2)},${q[1].toFixed(2)})`);
      }
    }    for (let h = 0; h < ps.heldN; h++) {
      const o = h * 5; const r = ps.heldRows;
      console.log(`  H${h} c${r[o]}:${r[o + 1].toFixed(2)} x c${r[o + 2]}:${r[o + 3].toFixed(2)} age ${r[o + 4]}`);
    }
    (ps.crossings as Array<{ over: { chain: number; ctrl: number }; under: { chain: number; ctrl: number } }>).forEach((X, c) => {
      for (const P of [X.over, X.under]) {
        const ch = ps.chains[P.chain]; const a = ch[Math.floor(P.ctrl) % ch.length];
        if (Math.hypot(ps.positions[a * 2] - tx, ps.positions[a * 2 + 1] - ty) < 1.5) { console.log(`  X${c} over c${X.over.chain}:${X.over.ctrl.toFixed(2)} under c${X.under.chain}:${X.under.ctrl.toFixed(2)}`); break; }
      }
    });
  }
  still = physicsQuiet(ps) ? still + (ps.simTime - before) : 0;
  if (still >= QUIET_WINDOW - 1e-9) { slept = +ps.simTime.toFixed(3); break; }
}
console.log(JSON.stringify({ query, T, slept, sim: +ps.simTime.toFixed(2) }));

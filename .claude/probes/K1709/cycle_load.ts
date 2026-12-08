// K1709: diag1206's cycle.ts (the phase picture of one never-sleeping gesture), with F=0 = no
// gesture at all (a load: frames from the build). The rest is unchanged:
//   node scripts/run_node.mjs .claude/probes/K1709/cycle_load.ts <query> 0 0 <out> [SETTLE frames] [NSUB]
// Builds K1638's s6_circle gesture state (grid.ts recipe), runs host frames to
// SETTLE frames after release (or sleep), then NSUB substeps directly on the
// ParticleSystem with its private probe() hook replaced, recording per substep:
//   - the per-phase displacement of every particle (integration split out),
//   - the outgoing Verlet velocity v_out = x_end - prev_end,
//   - an exact energy split |v_out|^2 = sum_phase v_out . D_phase,
//   - crossing state (ctrl, clampLag, weld, contact speed) near the site.
// Writes <out>.json (summary) and <out>.sub.tsv (per-substep site table).
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/diag1206/sleepers/cycle.ts <query> <R> <F> <out> [SETTLE=1500] [NSUB=1200]
// Env: SITE=<particle> forces the site particle; VARIANT=<name> applies a same-state
// switch after the settle (see VARIANTS below).
import { writeFileSync } from "node:fs";
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, r0, f0, outBase, s0, n0] = process.argv;
const SETTLE = +(s0 ?? 1500);
const NSUB = +(n0 ?? 1200);
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const dt = 0.04;
const frame = (): void => { if (!host.asleep) { host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false); } };
for (let f = 0; f < 10; f++) frame();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
let cx = 0, cy = 0;
for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
cx /= ps.particleCount; cy /= ps.particleCount;
const gp = ps.nearest(cx, cy, 5);
const gx = ps.positions[gp * 2], gy = ps.positions[gp * 2 + 1];
const GR = +(r0 ?? 3), GF = +(f0 ?? 40);
if (GF > 0) {
  host.grab(gp, gx, gy);
  frame();
  for (let f = 0; f < GF; f++) {
    const a = (f / GF) * Math.PI * 4; const r = GR * Math.min(1, f / (GF / 4));
    host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
  }
  host.release();
}
const t0 = ps.simTime;
if (process.env.ANNEAL) { // ANNEAL=t0:t1 - grid_var.ts's weld floor after release
  const [a0, a1] = process.env.ANNEAL.split(":").map(Number);
  const orig = Object.getPrototypeOf(ps).weldFactor as (ci: number, t: number) => number;
  ps.weldFactor = function (ci: number, t: number): number {
    return Math.max(orig.call(this, ci, t), Math.max(0, Math.min(1, (ps.simTime - t0 - a0) / (a1 - a0))));
  };
}
let sleptAfter: number | null = null;
for (let f = 0; f < SETTLE; f++) {
  frame();
  if (host.asleep) { sleptAfter = +(ps.simTime - t0).toFixed(2); break; }
}
const summary: Record<string, unknown> = { query, R: GR, F: GF, sleptAfter, simAfter: +(ps.simTime - t0).toFixed(2) };
if (sleptAfter !== null) { writeFileSync(`${outBase}.json`, JSON.stringify(summary)); console.log(JSON.stringify(summary)); process.exit(0); }

// ---- same-state variants (applied once, after the settle) ----
const variant = process.env.VARIANT ?? "";
summary.variant = variant;

const n = ps.particleCount as number;
const N2 = n * 2;
const chains = ps.chains as number[][];
const slotOf = new Map<number, [number, number]>();
chains.forEach((ch, c) => ch.forEach((q, s) => slotOf.set(q, [c, s])));
type Pass = { chain: number; ctrl: number; clampLag?: number; jnPrevCtrl?: number; jnNextCtrl?: number; displayF?: number };
const crossings = ps.crossings as Array<{ over: Pass; under: Pass }>;

// ---- phase hook ----
const labels = ["integrate", "slide+transversality", "structural", "bending", "repulsion", "collision", "coupling",
  "twist-spacing", "fairing+align+center", "final-collision", "fusion-snap", "prevEdit"];
const D = new Map<string, Float64Array>(labels.map((l) => [l, new Float64Array(N2)]));
const snap = new Float64Array(N2);
let firstLabel = true;
const damping = 0.995 + (0.8 - 0.995) * tuning.drag;
const x0 = new Float64Array(N2), p0 = new Float64Array(N2);
ps.probe = function (label: string): void {
  const pos = this.positions as Float32Array;
  const acc = D.get(label) ?? (D.set(label, new Float64Array(N2)), D.get(label)!);
  if (!labels.includes(label)) labels.splice(labels.length - 1, 0, label);
  for (let i = 0; i < N2; i++) {
    let d = pos[i] - snap[i];
    if (firstLabel) {
      const integ = (x0[i] - p0[i]) * damping; // Verlet step (temperature 0)
      D.get("integrate")![i] += integ;
      d -= integ;
    }
    acc[i] += d;
    snap[i] = pos[i];
  }
  firstLabel = false;
};

// ---- recording ----
const posHist = new Float32Array(NSUB * N2);
const vHist = new Float32Array(NSUB * N2);
const energy: Record<string, number> = Object.fromEntries(labels.map((l) => [l, 0]));
let vOutSqTotal = 0;
const perSub: Array<{ k: number; Dsite: Record<string, [number, number]>; vout: [number, number]; xing: unknown[]; sticky: boolean; viol: number; E: Record<string, number> }> = [];
let site = process.env.SITE ? +process.env.SITE : -1;
let siteXings: number[] = [];
const bindingPt = (P: Pass): [number, number] => {
  const ch = chains[P.chain]; const m = ch.length; const i0 = Math.floor(P.ctrl); const t = P.ctrl - i0;
  const a = ch[((i0 % m) + m) % m], b = ch[(((i0 + 1) % m) + m) % m];
  const pos = ps.positions as Float32Array;
  return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
};
const weldOf = (c: number): number => {
  const sp = ps.contactSpeedEma[c];
  return Math.max(0, Math.min(1, (3e-2 - sp) / (3e-2 - 5e-3))) * ps.grabGate[c];
};
const siteEnergy: Record<string, number> = Object.fromEntries(labels.map((l) => [l, 0]));
let siteSet = new Set<number>();

// pass A (NSUB/2 substeps): find the site (largest max |v_out|) unless forced; pass B: record the site.
const vmax = new Float64Array(n);
let k = 0;
const runOne = (record: boolean): void => {
  const pos = ps.positions as Float32Array, prev = ps.prev as Float32Array;
  for (let i = 0; i < N2; i++) { x0[i] = pos[i]; p0[i] = prev[i]; snap[i] = pos[i]; }
  for (const arr of D.values()) arr.fill(0);
  firstLabel = true;
  ps.runSubstep(tuning);
  // prev edits by phases (prev_end != x0 means a phase rewrote velocity)
  const pe = D.get("prevEdit")!;
  for (let i = 0; i < N2; i++) pe[i] = x0[i] - prev[i];
  // v_out = x_end - prev_end = sum of all D
  const E: Record<string, number> = {};
  for (const l of labels) E[l] = 0;
  for (let i = 0; i < N2; i++) {
    // Work per phase: |v_out|^2 - |v_in|^2 = sum_l D_l.(v_in+v_out) + (damping-1) v_in.(v_in+v_out).
    // "integrate" is reported as the damping loss (its D is damping*v_in); a cycle sums to 0, so
    // the phases with net positive work over the window are the energy sources.
    const v = pos[i] - prev[i];
    const vin = x0[i] - p0[i];
    const w = v + vin;
    vHist[k * N2 + i] = v;
    posHist[k * N2 + i] = pos[i];
    vOutSqTotal += v * v;
    for (const l of labels) {
      const c = l === "integrate" ? (damping - 1) * vin * w : w * D.get(l)![i];
      energy[l] += c;
      E[l] += c;
      if (siteSet.has(i >> 1)) siteEnergy[l] += c;
    }
  }
  for (let p = 0; p < n; p++) {
    const v = Math.hypot(pos[p * 2] - prev[p * 2], pos[p * 2 + 1] - prev[p * 2 + 1]);
    if (v > vmax[p]) vmax[p] = v;
  }
  if (record && site >= 0) {
    const Dsite: Record<string, [number, number]> = {};
    for (const l of labels) { const a = D.get(l)!; Dsite[l] = [a[site * 2], a[site * 2 + 1]]; }
    perSub.push({
      k, Dsite, vout: [pos[site * 2] - prev[site * 2], pos[site * 2 + 1] - prev[site * 2 + 1]],
      xing: siteXings.map((c) => {
        const X = crossings[c];
        return [c, +X.over.ctrl.toFixed(4), +(X.over.clampLag ?? 0).toFixed(3), +X.under.ctrl.toFixed(4), +(X.under.clampLag ?? 0).toFixed(3), +weldOf(c).toFixed(3), +ps.contactSpeedEma[c].toExponential(2)];
      }),
      sticky: ps.stickyContacts, viol: ps.violationList.n, E,
    });
  }
  k++;
};
const nA = Math.floor(NSUB / 2);
for (let s = 0; s < nA; s++) { if (s % 12 === 0) ps.beginFrame(0.04); runOne(false); }
if (site < 0) { let b = 0; for (let p = 1; p < n; p++) if (vmax[p] > vmax[b]) b = p; site = b; }
{
  const pos = ps.positions as Float32Array;
  const sx = pos[site * 2], sy = pos[site * 2 + 1];
  siteXings = [];
  crossings.forEach((X, c) => {
    const a = bindingPt(X.over), b = bindingPt(X.under);
    const d = Math.min(Math.hypot(a[0] - sx, a[1] - sy), Math.hypot(b[0] - sx, b[1] - sy));
    if (d < 2.5) siteXings.push(c);
  });
  siteSet = new Set<number>();
  for (let p = 0; p < n; p++) if (Math.hypot(pos[p * 2] - sx, pos[p * 2 + 1] - sy) < 3) siteSet.add(p);
}
for (const l of labels) { energy[l] = 0; siteEnergy[l] = 0; }
vOutSqTotal = 0;
for (let s = nA; s < NSUB; s++) { if (s % 12 === 0) ps.beginFrame(0.04); runOne(true); }

// ---- period detection over pass B ----
let period = -1, periodResid = 1e9;
for (let P = 1; P <= Math.floor((NSUB - nA) / 2); P++) {
  let m = 0;
  for (let kk = nA; kk + P < NSUB && m < 1e-3; kk++) {
    for (let i = 0; i < N2; i++) { const d = Math.abs(posHist[kk * N2 + i] - posHist[(kk + P) * N2 + i]); if (d > m) m = d; }
  }
  if (m < periodResid) periodResid = m;
  if (m < 1e-5) { period = P; periodResid = m; break; }
}
// net drift over pass B
let drift = 0;
for (let i = 0; i < N2; i++) drift = Math.max(drift, Math.abs(posHist[(NSUB - 1) * N2 + i] - posHist[nA * N2 + i]));

const top = Array.from(vmax.keys()).sort((a, b) => vmax[b] - vmax[a]).slice(0, 12);
const pos = ps.positions as Float32Array;
summary.site = site;
summary.siteSlot = slotOf.get(site);
summary.siteXY = [+pos[site * 2].toFixed(2), +pos[site * 2 + 1].toFixed(2)];
summary.period = period; summary.periodResidMin = +periodResid.toExponential(2); summary.driftB = +drift.toExponential(2);
summary.vOutSqTotal = +vOutSqTotal.toExponential(3);
summary.energy = Object.fromEntries(Object.entries(energy).map(([l, v]) => [l, +v.toExponential(3)]));
summary.siteEnergy = Object.fromEntries(Object.entries(siteEnergy).map(([l, v]) => [l, +v.toExponential(3)]));
summary.siteN = siteSet.size;
summary.top = top.map((p) => ({ p, slot: slotOf.get(p), vmax: +vmax[p].toExponential(2), xy: [+pos[p * 2].toFixed(2), +pos[p * 2 + 1].toFixed(2)] }));
summary.siteXings = siteXings.map((c) => {
  const X = crossings[c];
  const f = (P: Pass): unknown => ({ ch: P.chain, ctrl: +P.ctrl.toFixed(3), lag: +(P.clampLag ?? 0).toFixed(3), jnP: P.jnPrevCtrl, jnN: P.jnNextCtrl, disp: P.displayF === undefined ? null : +P.displayF.toFixed(3) });
  return { c, over: f(X.over), under: f(X.under), weld: +weldOf(c).toFixed(3), speed: +ps.contactSpeedEma[c].toExponential(2) };
});
summary.jnSep = ps.jnSep; summary.violN = ps.violationList.n; summary.sticky = ps.stickyContacts;
summary.ridersPending = ps.ridersPending; summary.maxMove = ps.maxMove;
summary.emergent = (ps.emergentCrossings as unknown[]).length;
summary.joints = (ps.fusedJunctions as number[][]).map((g, id) => {
  let x = 0, y = 0; for (const m of g) { x += pos[m * 2]; y += pos[m * 2 + 1]; }
  x /= g.length; y /= g.length;
  return { id, d: +Math.hypot(x - pos[site * 2], y - pos[site * 2 + 1]).toFixed(2), members: g.map((m) => slotOf.get(m)) };
}).filter((j) => j.d < 3);
// riders (hard anti-riding violations: midpoint + depth) and the site's close non-neighbour particles
{
  const vl = ps.violationList as { data: Float32Array; n: number };
  const rows: unknown[] = [];
  for (let r = 0; r < vl.n; r++) rows.push([+vl.data[r * 3].toFixed(2), +vl.data[r * 3 + 1].toFixed(2), +vl.data[r * 3 + 2].toFixed(3),
    +Math.hypot(vl.data[r * 3] - pos[site * 2], vl.data[r * 3 + 1] - pos[site * 2 + 1]).toFixed(2)]);
  summary.riders = rows;
  const z = ps.zPos as Float32Array; const [sc, ss] = slotOf.get(site)!;
  const near: unknown[] = [];
  for (let q = 0; q < n; q++) {
    const [qc, qs] = slotOf.get(q) ?? [-1, -1];
    if (qc === sc) { const L = chains[sc].length; const d = Math.abs(qs - ss) % L; if (Math.min(d, L - d) <= 1) continue; }
    const d = Math.hypot(pos[q * 2] - pos[site * 2], pos[q * 2 + 1] - pos[site * 2 + 1]);
    if (d < 0.9) near.push(`c${qc}:${qs} d${d.toFixed(3)} dz${(z[q] - z[site]).toFixed(3)}`);
  }
  summary.siteNear = near;
}
writeFileSync(`${outBase}.json`, JSON.stringify(summary, null, 1));
// per-substep site table: k |v| then per phase the component along the site's principal axis
let ax = 1, ay = 0;
{
  let sxx = 0, sxy = 0, syy = 0, mx = 0, my = 0; const m = perSub.length;
  for (const r of perSub) { mx += r.vout[0] / m; my += r.vout[1] / m; }
  for (const r of perSub) { const dx = r.vout[0] - mx, dy = r.vout[1] - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy); ax = Math.cos(th); ay = Math.sin(th);
}
const head = ["k", "v_axis", "|v|", ...labels.map((l) => l.slice(0, 10)), "sticky", "viol", "xing(c,oC,oLag,uC,uLag,weld,spd)"];
const lines = [head.join("\t")];
for (const r of perSub) {
  lines.push([r.k, (r.vout[0] * ax + r.vout[1] * ay).toExponential(2), Math.hypot(r.vout[0], r.vout[1]).toExponential(2),
    ...labels.map((l) => (r.Dsite[l][0] * ax + r.Dsite[l][1] * ay).toExponential(2)), r.sticky ? 1 : 0, r.viol, JSON.stringify(r.xing)].join("\t"));
}
writeFileSync(`${outBase}.sub.tsv`, lines.join("\n"));
const elines = [["k", ...labels.map((l) => l.slice(0, 10))].join("\t")];
for (const r of perSub) elines.push([r.k, ...labels.map((l) => r.E[l].toExponential(2))].join("\t"));
writeFileSync(`${outBase}.energy.tsv`, elines.join("\n"));
console.log(JSON.stringify({ site, slot: summary.siteSlot, period, drift: summary.driftB, maxMove: ps.maxMove, viol: ps.violationList.n }));

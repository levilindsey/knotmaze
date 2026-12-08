// K1709 stage 3: the two drags that never rest. Same-state attribution + switches.
//   node scripts/run_node.mjs .claude/probes/K1709/s3.ts <query> <T1> <mode> [T2|NSUB]
// Env GEST=<R>:<F> plays the grid gesture first (switch.ts's recipe); T1/T2 are sim seconds after
// its release. Needs the S3HOOK lines in src/physics/forces.ts (globalThis.__s3: skip + log).
// Modes:
//   pairs [NSUB=1200] [SITE=c:s] - per collision PAIR work at the site (w.D over NSUB substeps,
//                                 kind 0 = 2D floor, 1 = 3D capsule), with mean push/def/dist.
//   sw:<switch>[;<switch>] T2   - apply switches at T1, run to T2: sleep time or null, mv.
//     skip:<c>:<a>-<b>x<c>:<a>-<b>[:k] - no collision for pairs of those slot ranges (k 0|1|-1 all)
//     poff:<label>[@r]          - undo that phase's displacement within r (default 2) of the site
//     none                      - control
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, t1a, mode, t2a] = process.argv;
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
const frame = (): void => { if (!host.asleep) { host.frame(0.04, tuning, performance.now(), true, 0); host.gateFrame(false); } };
let base = 0;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).__s3own = process.env.OWN0 ? false : undefined; // OWN0=1: the s3 ownership test off until an own switch
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).__s3lim = process.env.SLOT4 ? 4 : undefined; // SLOT4=1: PassCover marks capped at 4 slots until a slots switch (S3HOOK in particle_system mark)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).__s3hold = process.env.HOLD0 ? 0 : undefined; // HOLD0=1: no emergent cover hold until a hold switch (S3HOOK in updatePassCover)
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
const chains = ps.chains as number[][];
const slotOf = new Map<number, string>();
chains.forEach((ch, c) => ch.forEach((q, s) => slotOf.set(q, `${c}:${s}`)));
const P = (cs: string): number => { const [c, s] = cs.split(":").map(Number); return chains[c][s]; };
const run = (T: number): number | null => {
  while (ps.simTime < T) { if (host.asleep) return +(ps.simTime - base).toFixed(2); frame(); }
  return host.asleep ? +(ps.simTime - base).toFixed(2) : null;
};
const T1 = base + +t1a;
const s1 = run(T1);
if (s1 !== null) { console.log(JSON.stringify({ query, sleptBeforeT1: s1 })); process.exit(0); }
const n = ps.particleCount as number, N2 = n * 2;
const pos = ps.positions as Float32Array, prev = ps.prev as Float32Array;
// site: fastest particle over 48 substeps unless SITE given
let site = process.env.SITE ? P(process.env.SITE) : -1;
const range = (spec: string): Set<number> => {
  const [c, ab] = spec.split(":"); const [a, b] = ab.split("-").map(Number);
  const out = new Set<number>(); for (let s = a; s <= (b ?? a); s++) out.add(chains[+c][s]); return out;
};

if (mode === "pairs") {
  const NSUB = +(t2a ?? 1200);
  const vmax = new Float64Array(n);
  for (let s = 0; s < 48; s++) {
    if (s % 12 === 0) ps.beginFrame(0.04);
    ps.runSubstep(tuning);
    for (let p = 0; p < n; p++) { const v = Math.hypot(pos[p * 2] - prev[p * 2], pos[p * 2 + 1] - prev[p * 2 + 1]); if (v > vmax[p]) vmax[p] = v; }
  }
  if (site < 0) { let b = 0; for (let p = 1; p < n; p++) if (vmax[p] > vmax[b]) b = p; site = b; }
  const sx = pos[site * 2], sy = pos[site * 2 + 1];
  const R = +(process.env.R ?? 2);
  const near = new Uint8Array(n);
  for (let p = 0; p < n; p++) if (Math.hypot(pos[p * 2] - sx, pos[p * 2 + 1] - sy) < R) near[p] = 1;
  type Acc = { W: number; cnt: number; push: number; def: number; dist: number; Ws: number };
  const acc = new Map<string, Acc>();
  let cur = new Map<string, Array<[number, number, number]>>();
  const meta = new Map<string, [number, number, number]>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).__s3 = {
    log(i: number, i2: number, j: number, j2: number, kind: number, dx: number, dy: number, s: number, t: number, def: number, dist: number) {
      if (!(near[i] || near[i2] || near[j] || near[j2])) return;
      if (dx === 0 && dy === 0) return;
      const a = Math.min(i, j), b = Math.max(i, j);
      const key = `${slotOf.get(a)}x${slotOf.get(b)}#${kind}`;
      let L = cur.get(key); if (!L) { L = []; cur.set(key, L); }
      L.push([i, dx * (1 - s), dy * (1 - s)], [i2, dx * s, dy * s], [j, -dx * (1 - t), -dy * (1 - t)], [j2, -dx * t, -dy * t]);
      const m = meta.get(key) ?? [0, 0, 1e9];
      m[0] += Math.hypot(dx, dy); m[1] += def; m[2] = Math.min(m[2], dist); meta.set(key, m);
    },
  };
  const x0 = new Float64Array(N2), p0 = new Float64Array(N2);
  const damping = 0.995 + (0.8 - 0.995) * tuning.drag;
  let Wtot = 0;
  for (let k = 0; k < NSUB; k++) {
    if (k % 12 === 0) ps.beginFrame(0.04);
    for (let i = 0; i < N2; i++) { x0[i] = pos[i]; p0[i] = prev[i]; }
    cur = new Map();
    ps.runSubstep(tuning);
    for (const [key, L] of cur) {
      let W = 0, Ws = 0;
      for (const [p, dx, dy] of L) {
        const wx = (pos[p * 2] - prev[p * 2]) + (x0[p * 2] - p0[p * 2]);
        const wy = (pos[p * 2 + 1] - prev[p * 2 + 1]) + (x0[p * 2 + 1] - p0[p * 2 + 1]);
        W += wx * dx + wy * dy;
        if (p === site) Ws += wx * dx + wy * dy;
      }
      const a = acc.get(key) ?? { W: 0, cnt: 0, push: 0, def: 0, dist: 1e9, Ws: 0 };
      a.W += W; a.Ws += Ws; a.cnt++; acc.set(key, a);
      Wtot += W;
    }
  }
  void damping;
  for (const [key, m] of meta) { const a = acc.get(key)!; a.push = m[0]; a.def = m[1]; a.dist = m[2]; }
  const rows = [...acc.entries()].sort((x, y) => y[1].W - x[1].W);
  console.log(JSON.stringify({ query, gest: process.env.GEST ?? null, T1: +t1a, site: slotOf.get(site), siteXY: [+sx.toFixed(2), +sy.toFixed(2)], NSUB, Wtot: +Wtot.toExponential(3), mv: +ps.maxMove.toExponential(3), riders: ps.ridersPending }));
  const fmt = (r: [string, Acc]): string => `${r[0]} W=${r[1].W.toExponential(2)} Wsite=${r[1].Ws.toExponential(2)} n=${r[1].cnt} push=${(r[1].push / r[1].cnt).toExponential(2)} def=${(r[1].def / r[1].cnt).toExponential(2)} dmin=${r[1].dist.toFixed(3)}`;
  console.log("TOP+"); rows.slice(0, 12).forEach((r) => console.log(fmt(r)));
  console.log("TOP-"); rows.slice(-6).forEach((r) => console.log(fmt(r)));
} else if (mode === "trace") {
  // env KEY=<c:s>x<c:s> (segment starts): every collision push of that pair for NSUB substeps.
  const NSUB = +(t2a ?? 16);
  const [ka, kb] = (process.env.KEY ?? "").split("x").map(P);
  const topo = ps.topology;
  const ra = topo.restAt as Float64Array, rs = topo.restSeg as Float64Array;
  const zPos = ps.zPos as Float32Array;
  const lo = Math.min(ka, kb), hi = Math.max(ka, kb);
  console.log(JSON.stringify({ floor: +topo.sameChainRest.toFixed(3), span: +(ra[hi] - ra[lo]).toFixed(3), ahead: +(ra[hi] - ra[lo] - rs[lo]).toFixed(3), restSegs: chains[+(process.env.KEY ?? "0").split(":")[0]].slice(0, 0) }));
  const f3 = (v: number): string => v.toFixed(3);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).__s3 = {
    log(i: number, i2: number, j: number, j2: number, kind: number, dx: number, dy: number, s: number, t: number, def: number, dist: number) {
      if (!((i === ka && j === kb) || (i === kb && j === ka))) return;
      const pp = (q: number): string => `${f3(pos[q * 2])},${f3(pos[q * 2 + 1])},${f3(zPos[q])}`;
      console.log(`  k${kind} i=${slotOf.get(i)} dist=${f3(dist)} def=${f3(def)} push=${f3(dx)},${f3(dy)} s=${f3(s)} t=${f3(t)} | ${pp(i)} ${pp(i2)} | ${pp(j)} ${pp(j2)}`);
    },
  };
  const CW = new Set((process.env.CW ?? "").split(",").filter((x) => x).map(P));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).__s3.coll = (i: number, j: number, u: number, v: number, nr: boolean): void => {
    if (CW.has(i) && CW.has(j)) console.log(`  C ${slotOf.get(i)}x${slotOf.get(j)} u=${u.toFixed(3)} v=${v.toFixed(3)} nearReg=${nr}`);
  };
  for (let k = 0; k < NSUB; k++) {
    if (k % 12 === 0) ps.beginFrame(0.04);
    console.log(`sub ${k}`);
    ps.runSubstep(tuning);
    const ec = ps.emergentCollector as { data: Float32Array; n: number };
    const em: string[] = [];
    for (let r = 0; r < ec.n; r++) {
      const a = ec.data[r * 4] | 0, b = ec.data[r * 4 + 2] | 0;
      const near = (q: number): boolean => Math.hypot(pos[q * 2] - pos[ka * 2], pos[q * 2 + 1] - pos[ka * 2 + 1]) < 1.5;
      if (near(a) || near(b)) em.push(`${slotOf.get(a)}@${ec.data[r * 4 + 1].toFixed(2)}x${slotOf.get(b)}@${ec.data[r * 4 + 3].toFixed(2)}`);
    }
    console.log(`  emergent: ${em.join(" ")}`);
  if (process.env.COV) { const cv: string[] = []; for (const q of process.env.COV.split(",").map(P)) { const sl: string[] = []; for (let u = 0; u < 8; u++) { const v = ps.passCoverSlot[q * 8 + u]; if (v >= 0) sl.push(`${v}:${ps.passCoverCov[q * 8 + u].toFixed(2)}`); } cv.push(`${slotOf.get(q)}[${sl.join(",")}]`); } console.log(`  cov ${cv.join(" ")}`); }
  }
  const cr = ps.crossings as Array<{ over: { chain: number; ctrl: number; clampLag?: number }; under: { chain: number; ctrl: number; clampLag?: number } }>;
  cr.forEach((c, x) => {
    const at = (pp: { chain: number; ctrl: number }): number[] => { const ch = chains[pp.chain]; const b = Math.floor(pp.ctrl), f = pp.ctrl - b; const q0 = ch[b % ch.length], q1 = ch[(b + 1) % ch.length]; return [pos[q0 * 2] * (1 - f) + pos[q1 * 2] * f, pos[q0 * 2 + 1] * (1 - f) + pos[q1 * 2 + 1] * f]; };
    const o = at(c.over), u = at(c.under);
    if (Math.hypot(o[0] - pos[ka * 2], o[1] - pos[ka * 2 + 1]) < 2) console.log(`X${x} over ${c.over.chain}:${c.over.ctrl.toFixed(2)} (${o.map((v) => v.toFixed(2))}) lag ${(c.over.clampLag ?? 0).toFixed(2)} under ${c.under.chain}:${c.under.ctrl.toFixed(2)} (${u.map((v) => v.toFixed(2))}) lag ${(c.under.clampLag ?? 0).toFixed(2)}`);
  });
  const row: string[] = [];
  for (let s = -6; s <= 6; s++) { const ch = chains[slotOf.get(ka)!.split(":").map(Number)[0]]; const sl = +slotOf.get(ka)!.split(":")[1] + s; const q = ch[(sl + ch.length) % ch.length]; row.push(`${sl}:${pos[q * 2].toFixed(2)},${pos[q * 2 + 1].toFixed(2)},${zPos[q].toFixed(2)}`); }
  console.log(row.join(" "));
} else if (mode.startsWith("sw:")) {
  const T2 = base + +(t2a ?? 30);
  const skips: Array<[Set<number>, Set<number>, number]> = [];
  const poffs: Array<[string, number]> = [];
  for (const part of mode.slice(3).split(";")) {
    if (part.startsWith("skip:")) {
      const [A, B] = part.slice(5).split("x");
      const bParts = B.split(":"); const k = bParts.length > 2 ? +bParts[2] : -1;
      skips.push([range(A), range(bParts.slice(0, 2).join(":")), k]);
    } else if (part.startsWith("kick:")) {
      // a tiny deterministic jitter of every particle within 2 of the fastest one: the cycle's robustness control
      const eps = +part.slice(5); let b = 0; for (let p = 1; p < n; p++) if (Math.hypot(pos[p * 2] - prev[p * 2], pos[p * 2 + 1] - prev[p * 2 + 1]) > Math.hypot(pos[b * 2] - prev[b * 2], pos[b * 2 + 1] - prev[b * 2 + 1])) b = p;
      let seed = 12345; const rnd = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 - 0.5; };
      for (let p = 0; p < n; p++) if (Math.hypot(pos[p * 2] - pos[b * 2], pos[p * 2 + 1] - pos[b * 2 + 1]) < 2) { const dx = eps * rnd(), dy = eps * rnd(); pos[p * 2] += dx; pos[p * 2 + 1] += dy; prev[p * 2] += dx; prev[p * 2 + 1] += dy; }
    } else if (part === "slots") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (globalThis as any).__s3lim = undefined;
    } else if (part === "hold") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (globalThis as any).__s3hold = undefined;
    } else if (part === "own") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (globalThis as any).__s3own = true;
    } else if (part.startsWith("poff:")) {
      const [l, r] = part.slice(5).split("@"); poffs.push([l, +(r ?? 2)]);
    }
  }
  if (skips.length) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).__s3 = {
      skip(i: number, j: number, kind: number): boolean {
        for (const [A, B, k] of skips) {
          if (k !== -1 && kind !== k && kind !== -1) continue;
          if (k !== -1 && kind === -1) continue;
          if ((A.has(i) && B.has(j)) || (A.has(j) && B.has(i))) return true;
        }
        return false;
      },
    };
  }
  if (poffs.length) {
    if (site < 0) site = P(process.env.SITE ?? "0:0");
    const sx = pos[site * 2], sy = pos[site * 2 + 1];
    const masks = poffs.map(([l, r]) => { const m = new Uint8Array(n); for (let p = 0; p < n; p++) if (Math.hypot(pos[p * 2] - sx, pos[p * 2 + 1] - sy) < r) m[p] = 1; return [l, m] as [string, Uint8Array]; });
    const snap = new Float32Array(N2);
    const zs = new Float32Array(n);
    const zPos = ps.zPos as Float32Array;
    const orig = ps.runSubstep.bind(ps);
    ps.runSubstep = function (t: unknown): void { snap.set(pos); zs.set(zPos); orig(t); };
    ps.probe = function (label: string): void {
      for (const [l, m] of masks) if (l === label) for (let p = 0; p < n; p++) if (m[p]) { pos[p * 2] = snap[p * 2]; pos[p * 2 + 1] = snap[p * 2 + 1]; zPos[p] = zs[p]; }
      snap.set(pos); zs.set(zPos);
    };
  }
  const s2 = run(T2);
  console.log(JSON.stringify({ query, gest: process.env.GEST ?? null, mode, T1: +t1a, sleptAt: s2, sim: +(ps.simTime - base).toFixed(2), mvEnd: +ps.maxMove.toFixed(4), riders: ps.ridersPending }));
  // K1709 s3b: env LOUD=1 - an awake run's loudest particles over 25 more frames (mean per-substep move),
  // with the emergent / held rows and the registered crossings near the loudest (substeps present).
  if (process.env.LOUD && s2 === null) {
    const NP = ps.positions.length / 2; const acc = new Float64Array(NP); const pre = new Float64Array(NP * 2); let ns = 0;
    const rows = new Map<string, number>();
    const w = (p: number): string => `c${ps.topology.chainOf[p]}:${ps.topology.ctrlOf[p]}`;
    const orig2 = ps.substep.bind(ps);
    ps.substep = function (t: unknown): void {
      pre.set(ps.positions.subarray(0, NP * 2)); orig2(t); ns++;
      for (let p = 0; p < NP; p++) acc[p] += Math.hypot(ps.positions[p * 2] - pre[p * 2], ps.positions[p * 2 + 1] - pre[p * 2 + 1]);
      const col = ps.emergentCollector;
      for (let k = 0; k < col.n; k++) { const pi = col.data[k * 4] | 0, pj = col.data[k * 4 + 2] | 0; const key = `E ${w(pi)} x ${w(pj)}`; rows.set(key, (rows.get(key) ?? 0) + 1); }
      for (let h = 0; h < ps.heldN; h++) { const o = h * 5; const r = ps.heldRows; const key = `H c${r[o]}:${Math.round(r[o + 1])} x c${r[o + 2]}:${Math.round(r[o + 3])}`; rows.set(key, (rows.get(key) ?? 0) + 1); }
    };
    for (let f = 0; f < 25; f++) frame();
    const idx = [...acc.keys()].sort((a, b) => acc[b] - acc[a]).slice(0, 4);
    for (const p of idx) console.log(`  M ${w(p)} ${(acc[p] / ns).toExponential(2)} at ${ps.positions[p * 2].toFixed(2)},${ps.positions[p * 2 + 1].toFixed(2)}`);
    const tx = ps.positions[idx[0] * 2], ty = ps.positions[idx[0] * 2 + 1];
    const near = (c: number, k: number): boolean => { const ch = ps.chains[c]; const p = ch[((Math.round(k) % ch.length) + ch.length) % ch.length]; return Math.hypot(ps.positions[p * 2] - tx, ps.positions[p * 2 + 1] - ty) < 2.5; };
    for (const [k, v] of rows) { const m = k.match(/c(\d+):(\d+) x c(\d+):(\d+)/); if (m && (near(+m[1], +m[2]) || near(+m[3], +m[4]))) console.log(`  ${k} ${v}/${ns}`); }
    (ps.crossings as Array<any>).forEach((X, c) => { const cx = ps.contacts[c * 2], cy = ps.contacts[c * 2 + 1]; if (Math.hypot(cx - tx, cy - ty) < 2) console.log(`  X${c} o c${X.over.chain}:${X.over.ctrl.toFixed(2)} lag ${(X.over.clampLag ?? 0).toFixed(2)} u c${X.under.chain}:${X.under.ctrl.toFixed(2)} lag ${(X.under.clampLag ?? 0).toFixed(2)} int ${X.over.intersected} c (${cx.toFixed(2)},${cy.toFixed(2)})`); });
  }
}

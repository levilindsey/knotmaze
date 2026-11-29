// K1626 s5: the joint eyes' TIP measure, from census.ts states. Per eye
// (s4_meas.py's law: first-pass eyes, MAXC 8), the threads are drawn as the
// renderer's centripetal Catmull-Rom splines (src/geometry/spline_generator)
// of half-width tw/2, the eye's paper (inside the polygon arm A + arm B,
// farther than tw/2 from every chain) rasterised at H = 0.02 widths, and per
// arm the tip at its APEX (the arm sample farthest from the joint-pass chord,
// when over 0.3 widths): T = the paper pixel nearest the apex; the axis runs
// from T to the paper's centroid; w(d) = the paper's width across the axis at
// d widths in from T. A round tip of radius r gives w(d) = 2 sqrt(2 r d - d^2)
// (d < r); a slit of half-angle phi, 2 d tan(phi). r25 = the radius a round
// tip with this w(0.25) would have. An eye's tip = its narrower apex.
//
//   node scripts/run_node.mjs .claude/probes/K1626/s5_tip.ts <root> <outJson> <stateDir> [maze ...]
//
// root: the checkout whose spline_generator to load (the measure only).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [, , root, outJson, stateDir, ...names0] = process.argv;
const names = names0.length ? names0 : ["L"];
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { sampleClosedSpline, sampleOpenSpline } = await import(/* @vite-ignore */ fsUrl("src/geometry/spline_generator.ts"));

type Pass = { chain: number; ctrl: number };
type State = {
  tw: number; positions: number[]; chains: number[][]; brk: number[];
  juncs: Array<{ id: number; x: number; y: number; members: Array<[number, number]> }>;
  xs: Array<{ id: number; x: number; y: number; over: Pass; under: Pass }>;
};
const H = 0.02;
const MAXC = 8;
const out: Record<string, Record<string, unknown>> = {};

for (const nm of names) {
  const S: State = JSON.parse(readFileSync(resolve(stateDir, `${nm}.json`), "utf8"));
  const tw = S.tw;
  const pos = S.positions;
  // Spline samples per chain (arc spacing ~ tw/20).
  const spl = S.chains.map((ch, c) => {
    const ctr = new Float64Array(ch.length * 2);
    ch.forEach((p, k) => { ctr[k * 2] = pos[p * 2]; ctr[k * 2 + 1] = pos[p * 2 + 1]; });
    let L = 0;
    for (let k = 0; k < ch.length; k++) {
      const a = ch[k]; const b = ch[(k + 1) % ch.length];
      L += Math.hypot(pos[b * 2] - pos[a * 2], pos[b * 2 + 1] - pos[a * 2 + 1]);
    }
    const count = Math.max(16, Math.ceil(L / (tw / 20)));
    return S.brk[c] >= 0 ? sampleOpenSpline(ctr, count, S.brk[c]) : sampleClosedSpline(ctr, count);
  });
  // Bucket grid over every sample, cell = tw.
  const cell = tw;
  const buckets = new Map<string, number[]>(); // flat [x, y, ...]
  for (const s of spl) {
    for (let i = 0; i < s.count; i++) {
      const x = s.positions[i * 2]; const y = s.positions[i * 2 + 1];
      const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
      let b = buckets.get(key); if (!b) { b = []; buckets.set(key, b); }
      b.push(x, y);
    }
  }
  const nearest = (x: number, y: number): number => {
    const cx = Math.floor(x / cell); const cy = Math.floor(y / cell);
    let m = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const b = buckets.get(`${cx + dx},${cy + dy}`); if (!b) continue;
      for (let i = 0; i < b.length; i += 2) { const d = (b[i] - x) ** 2 + (b[i + 1] - y) ** 2; if (d < m) m = d; }
    }
    return Math.sqrt(m);
  };
  // An arm's spline section from slot s to pass f (direction sign(f - s)).
  const armPts = (c: number, s: number, f: number): Array<[number, number]> => {
    const sp = spl[c]; const n = S.chains[c].length; const arcs: number[] = sp.controlArcLengths;
    const tot: number = sp.totalLength;
    const arcAt = (v: number): number => {
      const k = Math.floor(v); const t = v - k;
      const a0 = arcs[((k % n) + n) % n]; let a1 = arcs[(((k + 1) % n) + n) % n];
      if (a1 < a0) a1 += tot;
      return a0 + (a1 - a0) * t;
    };
    const A0 = arcAt(s); let A1 = arcAt(f);
    const d = f > s ? 1 : -1;
    if (d > 0 && A1 < A0) A1 += tot;
    if (d < 0 && A1 > A0) A1 -= tot;
    const m = Math.max(8, Math.ceil(Math.abs(A1 - A0) / (tw / 20)));
    const pts: Array<[number, number]> = [];
    const step = tot / (sp.closed ? sp.count : sp.count - 1);
    for (let k = 0; k <= m; k++) {
      let a = A0 + ((A1 - A0) * k) / m;
      a = ((a % tot) + tot) % tot;
      const u = a / step; const i0 = Math.floor(u); const t = u - i0;
      const cnt = sp.count;
      const i1 = sp.closed ? (i0 + 1) % cnt : Math.min(i0 + 1, cnt - 1);
      const j0 = sp.closed ? i0 % cnt : Math.min(i0, cnt - 1);
      pts.push([sp.positions[j0 * 2] * (1 - t) + sp.positions[i1 * 2] * t, sp.positions[j0 * 2 + 1] * (1 - t) + sp.positions[i1 * 2 + 1] * t]);
    }
    return pts;
  };
  const passes = new Map<number, number[]>();
  for (const X of S.xs) for (const P of [X.over, X.under]) { if (!passes.has(P.chain)) passes.set(P.chain, []); passes.get(P.chain)!.push(P.ctrl); }
  const clear = (c: number, s: number, f: number): boolean => !(passes.get(c) ?? []).some((v) => Math.abs(v - f) > 1e-9 && (v - s) * (f - v) > 0);
  const eyes: Record<string, unknown> = {};
  for (const J of S.juncs) for (const X of S.xs) {
    const ends: Array<number | null> = [X.over, X.under].map((P) => {
      let best: number | null = null;
      for (const [c, s] of J.members) if (c === P.chain && Math.abs(P.ctrl - s) <= MAXC && (best === null || Math.abs(P.ctrl - s) < Math.abs(P.ctrl - best))) best = s;
      return best;
    });
    const [sa, sb] = ends;
    if (sa === null || sb === null || (X.over.chain === X.under.chain && sa === sb)) continue;
    const ca = X.over.chain; const cb = X.under.chain; const fa = X.over.ctrl; const fb = X.under.ctrl;
    if (!clear(ca, sa, fa) || !clear(cb, sb, fb)) continue;
    const A = armPts(ca, sa, fa); const B = armPts(cb, sb, fb);
    const poly = A.concat(B.slice().reverse());
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const h = H * tw;
    const nx = Math.ceil((x1 - x0) / h) + 1; const ny = Math.ceil((y1 - y0) / h) + 1;
    if (nx * ny > 4e6) continue;
    const inside = (x: number, y: number): boolean => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const paper = new Uint8Array(nx * ny);
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      const x = x0 + ix * h; const y = y0 + iy * h;
      if (inside(x, y) && nearest(x, y) > tw / 2) paper[iy * nx + ix] = 1;
    }
    // Largest 4-connected component.
    const lab = new Int32Array(nx * ny).fill(-1);
    let bestL = -1, bestN = 0, nl = 0;
    for (let i = 0; i < nx * ny; i++) {
      if (!paper[i] || lab[i] >= 0) continue;
      const st = [i]; lab[i] = nl; let cnt = 0;
      while (st.length) {
        const q = st.pop()!; cnt++;
        const qx = q % nx, qy = (q / nx) | 0;
        for (const [ddx, ddy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ux = qx + ddx, uy = qy + ddy;
          if (ux < 0 || uy < 0 || ux >= nx || uy >= ny) continue;
          const r = uy * nx + ux;
          if (paper[r] && lab[r] < 0) { lab[r] = nl; st.push(r); }
        }
      }
      if (cnt > bestN) { bestN = cnt; bestL = nl; }
      nl++;
    }
    const name = `J${J.id}xX${X.id}`;
    // DUMP=<dir>: the eye's paper (255 largest component, 128 other paper,
    // 60 thread, 0 else) as a binary PGM, 1 px = H widths, y down.
    if (process.env.DUMP) {
      // With a 2.5-width margin of context: other paper 190, thread 60.
      const m = Math.round((2.5 * tw) / h);
      const NX = nx + 2 * m; const NY = ny + 2 * m;
      const img = Buffer.alloc(NX * NY);
      for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
        const ex = ix - m, ey = iy - m;
        const i = ey * nx + ex;
        const inE = ex >= 0 && ey >= 0 && ex < nx && ey < ny;
        img[iy * NX + ix] = inE && paper[i] && lab[i] === bestL ? 255
          : nearest(x0 + ex * h, y0 + ey * h) <= tw / 2 ? 60 : 190;
      }
      writeFileSync(resolve(process.env.DUMP, `${nm}_${name}.pgm`), Buffer.concat([Buffer.from(`P5\n${NX} ${NY}\n255\n`), img]));
    }
    if (bestL < 0) { eyes[name] = { area: 0 }; continue; }
    const px: Array<[number, number]> = [];
    let gx = 0, gy = 0;
    for (let i = 0; i < nx * ny; i++) if (lab[i] === bestL) { const x = x0 + (i % nx) * h; const y = y0 + ((i / nx) | 0) * h; px.push([x, y]); gx += x; gy += y; }
    gx /= px.length; gy /= px.length;
    const arms: Array<Record<string, number>> = [];
    for (const arm of [A, B]) {
      const [jx, jy] = arm[0]; const [qx, qy] = arm[arm.length - 1];
      const L = Math.hypot(qx - jx, qy - jy) || 1;
      let am = 0, ai = -1;
      arm.forEach(([x, y], i) => { const d = Math.abs((x - jx) * (qy - jy) - (y - jy) * (qx - jx)) / L; if (d > am) { am = d; ai = i; } });
      if (am < 0.3 * tw || ai < 0) continue;
      const [axp, ayp] = arm[ai];
      let T: [number, number] = px[0]; let tm = Infinity;
      for (const p of px) { const d = (p[0] - axp) ** 2 + (p[1] - ayp) ** 2; if (d < tm) { tm = d; T = p; } }
      let ux = gx - T[0], uy = gy - T[1]; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      const w = (d: number): number => {
        let lo = Infinity, hi = -Infinity;
        for (const p of px) {
          const rx = p[0] - T[0], ry = p[1] - T[1];
          if (rx * rx + ry * ry > (2 * tw) ** 2) continue;
          const a = rx * ux + ry * uy;
          if (Math.abs(a - d * tw) > h * 0.75) continue;
          const b = -rx * uy + ry * ux;
          lo = Math.min(lo, b); hi = Math.max(hi, b);
        }
        return hi >= lo ? (hi - lo + h) / tw : 0;
      };
      const w25 = w(0.25), w50 = w(0.5);
      arms.push({ apex: am / tw, w25, w50, r25: (w25 * w25 / 4 + 0.0625) / 0.5, Tx: T[0], Ty: T[1] });
    }
    let tip = Infinity;
    for (const a of arms) tip = Math.min(tip, a.w25);
    eyes[name] = { area: (px.length * h * h) / (tw * tw), arms, tip: Number.isFinite(tip) ? tip : null };
  }
  out[nm] = eyes;
}
writeFileSync(outJson, JSON.stringify(out));
for (const nm of names) {
  const E = out[nm] as Record<string, { tip: number | null; arms?: Array<Record<string, number>> }>;
  const list = Object.entries(E).filter(([, e]) => e.tip !== null && e.tip !== undefined).sort((a, b) => (a[1].tip as number) - (b[1].tip as number));
  console.log(`${nm}: ${Object.keys(E).length} eyes, ${list.length} with an apex; narrowest tips (w25 / w50 widths):`);
  for (const [k, e] of list.slice(0, 12)) console.log(`  ${k.padEnd(12)} ${e.arms!.map((a) => `${a.w25.toFixed(2)}/${a.w50.toFixed(2)} (apex ${a.apex.toFixed(2)})`).join("  ")}`);
}

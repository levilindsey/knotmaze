// K1637 copy of K1636's s1 census (imports K1636/common.mts, writes K1637/out/<tag>/census.json):
// K1636 s1 census: every splice piece on the census mazes, its lattice measures and whether a face beside its bridge
// keeps any paper after the settle (the face's inscribed radius vs half a thread width).
//   npx tsx census.mts <tag> [frames=900] [mazes=A_3,...]   writes out/<tag>/census.json and prints a table
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build, MAZES } from "../K1636/common.mts";
import { ParticleSystem } from "../../../src/physics/particle_system";
const HERE = dirname(fileURLToPath(import.meta.url));
const tag = process.argv[2] ?? "base";
const FR = Number(process.argv[3] ?? 900);
const names = process.argv[4] ? process.argv[4].split(",") : Object.keys(MAZES);
const OUT = join(HERE, "out", tag);
mkdirSync(OUT, { recursive: true });

type Seg = [number, number, number, number];
function segsOf(ps: ParticleSystem, pos: Float32Array): Seg[] {
  const s: Seg[] = [];
  ps.chains.forEach((ch, c) => {
    const n = ch.length, closed = ps.chainClosed[c];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = ch[i], b = ch[(i + 1) % n];
      s.push([pos[2 * a], pos[2 * a + 1], pos[2 * b], pos[2 * b + 1]]);
    }
  });
  return s;
}
// The face beside a bridge: flood from mid + side*n*delta inside walls (every centreline polyline); the face's
// inscribed radius = the largest distance-to-centreline in it (exact EDT on a 0.025-unit raster).
const H = 3.0, HIN = 2.5, h = 0.025, N = Math.round((2 * H) / h);
function edt1(f: Float64Array, n: number): Float64Array {
  const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      const r = v[k];
      s = (f[q] + q * q - (f[r] + r * r)) / (2 * q - 2 * r);
      if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break;
    }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
  return d;
}
export function faces(segs: Seg[], mx: number, my: number, dx: number, dy: number): Array<{ r: number; open: boolean }> {
  const x0 = mx - H, y0 = my - H;
  const wall = new Uint8Array(N * N);
  for (const [ax, ay, bx, by] of segs) {
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x0 + 2 * H || Math.max(ay, by) < y0 || Math.min(ay, by) > y0 + 2 * H) continue;
    const L = Math.hypot(bx - ax, by - ay), st = Math.max(1, Math.ceil(L / (h / 3)));
    for (let i = 0; i <= st; i++) {
      const x = ax + ((bx - ax) * i) / st, y = ay + ((by - ay) * i) / st;
      const cx = Math.floor((x - x0) / h), cy = Math.floor((y - y0) / h);
      if (cx >= 0 && cy >= 0 && cx < N && cy < N) wall[cy * N + cx] = 1;
    }
  }
  const f = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) f[i] = wall[i] ? 0 : 1e12;
  const col = new Float64Array(N);
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) col[y] = f[y * N + x];
    const d = edt1(col, N);
    for (let y = 0; y < N; y++) f[y * N + x] = d[y];
  }
  for (let y = 0; y < N; y++) {
    const d = edt1(Float64Array.from(f.subarray(y * N, y * N + N)), N);
    f.set(d, y * N);
  }
  const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const res: Array<{ r: number; open: boolean }> = [];
  const lo = Math.round((H - HIN) / h), hi = N - lo;
  for (const side of [1, -1]) {
    let seed = -1;
    for (const del of [0.08, 0.05, 0.12, 0.03, 0.16]) {
      const cx = Math.floor((mx + side * nx * del - x0) / h), cy = Math.floor((my + side * ny * del - y0) / h);
      if (!wall[cy * N + cx]) { seed = cy * N + cx; break; }
    }
    if (seed < 0) { res.push({ r: 0, open: false }); continue; }
    const seen = new Uint8Array(N * N);
    const st = [seed];
    seen[seed] = 1;
    let best = 0, open = false;
    while (st.length) {
      const c = st.pop()!;
      const x = c % N, y = (c - x) / N;
      if (x < lo || y < lo || x >= hi || y >= hi) { open = true; continue; }
      if (f[c] > best) best = f[c];
      for (const nb of [c - 1, c + 1, c - N, c + N]) if (!seen[nb] && !wall[nb]) { seen[nb] = 1; st.push(nb); }
    }
    res.push({ r: Math.sqrt(best) * h, open });
  }
  return res;
}

const rows: any[] = [];
const summary: any[] = [];
for (const name of names) {
  const t0 = Date.now();
  const { p, plan, graph, pre } = build(MAZES[name]);
  const tuning = { temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend, smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth };
  const ps = new ParticleSystem(graph);
  const init = new Float32Array(ps.positions);
  for (let i = 0; i < FR; i++) ps.step(1 / 60, tuning as any);
  const segI = segsOf(ps, init), segS = segsOf(ps, ps.positions);
  const w = p.threadWidth;
  const at = new Map<string, { c: number; i: number }>();
  graph.strands.forEach((s, c) => s.edgeIds.forEach((e, i) => at.set(e, { c, i })));
  const sp = [...plan.spanningSplices.map((s) => ["span", s] as const), ...plan.choiceSplices.map((s) => ["choice", s] as const)];
  // First non-TURN node from an edge's end along its pre-plan strand (dir -1: from the edge's start backward).
  const preNext = (strand: number, idx: number, dir: 1 | -1): string => {
    const st = pre.strands[strand];
    const nn = st.isClosed ? st.nodes.length - 1 : st.nodes.length;
    let k = dir > 0 ? idx + 1 : idx;
    for (let g = 0; g < nn + 2; g++) {
      if (!st.isClosed && (k < 0 || k >= nn)) return "open";
      const id = st.nodes[((k % nn) + nn) % nn];
      if (pre.nodes.get(id)!.type !== "turn") return id;
      k += dir;
    }
    return "none";
  };
  let crowded = 0, tri = 0;
  for (const [kind, s] of sp) {
    let be = "";
    for (const [eid, e] of graph.edges) {
      const q = e.latticePoints;
      if (q.length !== 2) continue;
      const fw = q[0][0] === s.a[0] && q[0][1] === s.a[1] && q[1][0] === s.b[0] && q[1][1] === s.b[1];
      const bw = q[0][0] === s.b[0] && q[0][1] === s.b[1] && q[1][0] === s.a[0] && q[1][1] === s.a[1];
      if (fw || bw) { be = eid; break; }
    }
    const loc = at.get(be);
    if (!loc) { rows.push({ name, kind, missing: true }); continue; }
    const ch = ps.chains[loc.c];
    const m = ch[2 * loc.i + 1], u = ch[2 * loc.i], v = ch[(2 * loc.i + 2) % ch.length];
    const fI = faces(segI, init[2 * m], init[2 * m + 1], init[2 * v] - init[2 * u], init[2 * v + 1] - init[2 * u + 1]);
    const P = ps.positions;
    const fS = faces(segS, P[2 * m], P[2 * m + 1], P[2 * v] - P[2 * u], P[2 * v + 1] - P[2 * u + 1]);
    const ia = pre.strands[s.strandA].edgeIds.indexOf(s.edgeA), ib = pre.strands[s.strandB].edgeIds.indexOf(s.edgeB);
    const A = [preNext(s.strandA, ia, -1), preNext(s.strandA, ia, 1)], B = [preNext(s.strandB, ib, -1), preNext(s.strandB, ib, 1)];
    const shared = A.filter((x) => x !== "open" && x !== "none" && B.includes(x));
    const bs = graph.strands[loc.c];
    const typeA = graph.nodes.get(bs.nodes[loc.i])!.type, typeB = graph.nodes.get(bs.nodes[(loc.i + 1) % bs.nodes.length])!.type;
    const minI = Math.min(fI[0].r, fI[1].r), minS = Math.min(fS[0].r, fS[1].r);
    const row = {
      name, kind, same: s.strandA === s.strandB, len: +Math.hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]).toFixed(3),
      ends: `${typeA[0]}${typeB[0]}`, bridgeChainEdges: bs.edgeIds.length,
      shared: shared.length, sharedX: shared.map((x) => `${x}:${pre.nodes.get(x)!.type}`).join(","),
      latR: fI.map((f) => +f.r.toFixed(3) + (f.open ? "o" : "")), setR: fS.map((f) => +f.r.toFixed(3) + (f.open ? "o" : "")),
      minLatR: +minI.toFixed(3), minSetR: +minS.toFixed(3), w, crowded: minS < w / 2,
      a: s.a, b: s.b, edgeA: s.edgeA, edgeB: s.edgeB, settledMid: [+P[2 * m].toFixed(3), +P[2 * m + 1].toFixed(3)],
    };
    rows.push(row);
    if (row.crowded) crowded++;
    if (row.shared) tri++;
  }
  summary.push({ name, splices: sp.length, tri, crowded, ms: Date.now() - t0 });
  console.log(`${name} splices ${sp.length} shared-node ${tri} crowded ${crowded} (${Date.now() - t0} ms)`);
  for (const r of rows.filter((r) => r.name === name && (r.crowded || r.shared))) {
    console.log(`   ${r.kind} same=${r.same} len=${r.len} ends=${r.ends} shared=${r.sharedX} latR=${r.latR} setR=${r.setR} w/2=${w / 2} at ${r.a}|${r.b}`);
  }
}
writeFileSync(join(OUT, "census.json"), JSON.stringify({ rows, summary }, null, 1));

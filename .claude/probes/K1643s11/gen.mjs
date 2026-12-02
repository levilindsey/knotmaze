// K1643 s11: writes the branch's src/physics/forces.ts = master's forces.ts plus the probe-only pair-list and
// stale-grid schemes, selected per call by globalThis.__k1643s11 (or env K1643S11; default S11_DEFAULT).
//   node .claude/probes/K1643s11/gen.mjs <masterForces.ts> <outForces.ts> [default="none"]
// The list pass's solve is master's own text (closest points .. 3D push), with the s8/s9 box bookkeeping
// (afterPush + the iBox re-reads) cut out: a list pass tests current positions directly.
import { readFileSync, writeFileSync } from "node:fs";

const [, , src, out, def = "none"] = process.argv;
const text = readFileSync(src, "utf8").replace(/\r\n/g, "\n");
const lines = text.split("\n");
const startIdx = lines.findIndex((l) => l.includes("// Closest points between segment (i -> next[i]) and"));
const endIdx = lines.findIndex((l, n) => n > startIdx && l.includes("zPos[j2] -= nz * push * t;"));
if (startIdx < 0 || endIdx < 0) throw new Error("body markers not found");
let body = lines.slice(startIdx, endIdx + 1);
// Drop the box bookkeeping after each push: afterPush(...) and the four iBox re-reads.
const cut = [];
for (let n = 0; n < body.length; n++) {
  if (body[n].includes("afterPush(positions, next, particleCount")) { n += 4; continue; }
  cut.push(body[n]);
}
// r=1's body: afterPush cut, the four iBox re-reads kept (i's box is cached per run of i and refreshed after a push).
const cutR = [];
for (let n = 0; n < body.length; n++) {
  if (body[n].includes("afterPush(positions, next, particleCount")) continue;
  cutR.push(body[n]);
}
const bodyR = cutR.map((l) => l.replace(/^ {10}/, "      "));
if (bodyR.some((l) => l.includes("afterPush"))) throw new Error("afterPush left in bodyR");
body = cut.map((l) => l.replace(/^ {10}/, "    "));
if (body.some((l) => l.includes("iBox") || l.includes("afterPush"))) throw new Error("bookkeeping left in body");

const helper = `
// ---------------------------------------------------------------------------------------------------------------
// K1643 s11 PROBE ONLY (not for master): physics-changing collision schemes, measured against master.
//   "none"            master's walk, untouched.
//   "list,k=K,m=M"    a candidate pair list (master's walk order at build time, topology filters applied, the
//                     AABB gap widened by M*minDist) built at the first pass of every K-th substep and reused
//                     by every pass until the next build; each pass tests current positions, in the list's order.
//   "skin,m=M[,k=K]"  the same list, rebuilt when any particle has moved more than M*minDist/2 on an axis since
//                     the build (a Verlet list: no pair within gapMax is ever missing), or after K substeps.
//   "grid,k=K"        master's walk, but the grid (cells, entries) is rebuilt only every K-th substep.
// State is per particle system (keyed by its positions array). 4 passes a substep (2 in-loop, 2 final).
// r=1: the pass caches i's box over i's run of pairs (refreshed after each push, as master does): same bits as r=0.
interface S11Cfg { scheme: string; k: number; m: number; f: number; c: number; r: number; w: number }
const S11_DEFAULT = ${JSON.stringify(def)};
const s11Parsed = new Map<string, S11Cfg>();
function s11Cfg(): S11Cfg {
  const g = globalThis as unknown as { __k1643s11?: string; process?: { env?: Record<string, string | undefined> } };
  const raw = g.__k1643s11 ?? g.process?.env?.K1643S11 ?? S11_DEFAULT;
  let c = s11Parsed.get(raw);
  if (!c) {
    const parts = raw.split(",");
    c = { scheme: parts[0], k: 1, m: 0.25, f: 0, c: 0, r: 0, w: 0 };
    for (const p of parts.slice(1)) {
      const [key, v] = p.split("=");
      if (key === "k") c.k = +v;
      if (key === "m") c.m = +v;
      if (key === "f") c.f = +v;
      if (key === "c") c.c = +v;
      if (key === "r") c.r = +v;
      if (key === "w") c.w = +v;
    }
    s11Parsed.set(raw, c);
  }
  return c;
}
interface S11State {
  n: number; next: Int32Array; minDist: number; built: boolean; pass: number;
  pairs: Int32Array; count: number; buildPos: Float32Array;
  builds: number; passes: number;
  // "grid": the cached grid.
  gStart: Int32Array; gEntries: Int32Array; gCols: number; gRows: number; gMinX: number; gMinY: number;
  // c=2: master's grid cells of every particle at this pass's start.
  cxs: Int32Array; cys: Int32Array;
}
const s11States = new WeakMap<Float32Array, S11State>();
export const s11Stats = { builds: 0, passes: 0, pairs: 0 };
function s11State(positions: Float32Array, particleCount: number, next: Int32Array, minDist: number): S11State {
  let st = s11States.get(positions);
  if (!st || st.n !== particleCount || st.next !== next || st.minDist !== minDist) {
    st = {
      n: particleCount, next, minDist, built: false, pass: 0, pairs: new Int32Array(1024), count: 0,
      buildPos: new Float32Array(particleCount * 2), builds: 0, passes: 0,
      gStart: new Int32Array(0), gEntries: new Int32Array(0), gCols: 0, gRows: 0, gMinX: 0, gMinY: 0, cxs: new Int32Array(0), cys: new Int32Array(0),
    };
    s11States.set(positions, st);
  }
  return st;
}

// c>=2: master's grid cells (buildGrid's minX/minY and cellSize, the same floors) of every particle, into st.
function s11Cells(positions: Float32Array, particleCount: number, minDist: number, st: S11State): void {
  let mnX = Infinity, mnY = Infinity;
  for (let i = 0; i < particleCount; i++) {
    const x = positions[i * 2], y = positions[i * 2 + 1];
    if (x < mnX) mnX = x;
    if (y < mnY) mnY = y;
  }
  const cs = Math.max(1, minDist * 2);
  if (st.cxs.length < particleCount) { st.cxs = new Int32Array(particleCount); st.cys = new Int32Array(particleCount); }
  const cxs = st.cxs, cys = st.cys;
  for (let i = 0; i < particleCount; i++) {
    cxs[i] = Math.floor((positions[i * 2] - mnX) / cs);
    cys[i] = Math.floor((positions[i * 2 + 1] - mnY) / cs);
  }
}
function s11Key(mx: Int32Array, my: Int32Array, i: number, j: number): number {
  const kx = mx[j] - mx[i], ky = my[j] - my[i];
  return kx < -1 || kx > 1 || ky < -1 || ky > 1 ? 9 : (kx + 1) * 3 + (ky + 1);
}

// The list: master's walk at the current positions (i ascending; ox, then oy around i's cell; ascending j > i
// in a cell), the topology filters, and the AABB gap test widened by \`widen\`. False when the grid fails.
function s11Build(
  positions: Float32Array, particleCount: number, topology: SegmentTopology, minDist: number, widen: number,
  st: S11State, lineFilter: number, cellMode: number, lim: number
): boolean {
  const complete = cellMode === 1;
  const { next, chainOf, ctrlOf, chainLen, junctionOf } = topology;
  const g = minDist + 1e-6 + widen;
  // The 3x3 walk finds every j whose start lies within cellSize of i's on each axis; a pair within box gap g has
  // its starts within g + 2 maxLen. Master's cellSize covers g = minDist; the widened gap may need bigger cells.
  // c=0 keeps master's cells (and its blind spot for long segments); c=1 sizes them to the widened gap.
  let maxLen = 0;
  if (complete) for (let i = 0; i < particleCount; i++) {
    const i2 = next[i];
    maxLen = Math.max(maxLen, Math.abs(positions[i2 * 2] - positions[i * 2]), Math.abs(positions[i2 * 2 + 1] - positions[i * 2 + 1]));
  }
  // c=2: every pair whose starts master's cells (size cs) could make adjacent before the skin breaks: |d| < 2 cs +
  // 2 lim per axis; each pass then keeps only the pairs whose cells ARE adjacent (master's exact candidate set).
  const cellSize = cellMode >= 2 ? 2 * Math.max(1, minDist * 2) + 2 * lim + 1e-6
    : complete ? Math.max(1, minDist * 2, g + 2 * maxLen + 1e-6) : Math.max(1, minDist * 2);
  st.count = 0;
  if (!buildGrid(positions, particleCount, cellSize)) return false;
  const { cols, rows, minX, minY, entries, cellStart } = grid;
  const cells = cols * rows;
  if (walk.cur.length < cells) {
    const cap = Math.ceil(cells * 1.5);
    walk.cur = new Int32Array(cap);
    walk.cellBox = new Float32Array(cap * 4);
  }
  const cur = walk.cur;
  for (let c = 0; c < cells; c++) cur[c] = cellStart[c];
  let pairs = st.pairs;
  let n = 0;
  if (cellMode === 3) s11Cells(positions, particleCount, minDist, st);
  for (let i = 0; i < particleCount; i++) {
    const nStart = n;
    const cx = Math.floor((positions[i * 2] - minX) / cellSize);
    const cy = Math.floor((positions[i * 2 + 1] - minY) / cellSize);
    const i2 = next[i];
    const ib0 = Math.min(positions[i * 2], positions[i2 * 2]);
    const ib1 = Math.max(positions[i * 2], positions[i2 * 2]);
    const ib2 = Math.min(positions[i * 2 + 1], positions[i2 * 2 + 1]);
    const ib3 = Math.max(positions[i * 2 + 1], positions[i2 * 2 + 1]);
    const jnI = junctionOf[i];
    const chI = chainOf[i];
    for (let ox = -1; ox <= 1; ox++) {
      const ncx = cx + ox;
      if (ncx < 0 || ncx >= cols) continue;
      for (let oy = -1; oy <= 1; oy++) {
        const ncy = cy + oy;
        if (ncy < 0 || ncy >= rows) continue;
        const cell = ncx + ncy * cols;
        const kEnd = cellStart[cell + 1];
        let k0 = cur[cell];
        while (k0 < kEnd && entries[k0] <= i) k0++;
        cur[cell] = k0;
        for (let k = k0; k < kEnd; k++) {
          const j = entries[k];
          if (cellMode >= 2 && (Math.abs(positions[j * 2] - positions[i * 2]) >= cellSize || Math.abs(positions[j * 2 + 1] - positions[i * 2 + 1]) >= cellSize)) continue;
          const jn = next[j];
          const x0 = positions[j * 2], x1 = positions[jn * 2], y0 = positions[j * 2 + 1], y1 = positions[jn * 2 + 1];
          if (Math.min(x0, x1) - ib1 > g || ib0 - Math.max(x0, x1) > g) continue;
          if (Math.min(y0, y1) - ib3 > g || ib2 - Math.max(y0, y1) > g) continue;
          if (lineFilter) {
            // f=1: master's separating-line reject at the widened gap (exact: a rejected pair is farther than g).
            const p1x = positions[i * 2], p1y = positions[i * 2 + 1];
            const d1x = positions[i2 * 2] - p1x, d1y = positions[i2 * 2 + 1] - p1y;
            const d2x = x1 - x0, d2y = y1 - y0;
            const rx = p1x - x0, ry = p1y - y0;
            const lim1 = g * g * (d1x * d1x + d1y * d1y);
            const w0 = d1y * rx - d1x * ry;
            const w1 = w0 + (d1x * d2y - d1y * d2x);
            if (w0 * w0 > lim1 && w1 * w1 > lim1 && (w0 > 0) === (w1 > 0)) continue;
            const lim2 = g * g * (d2x * d2x + d2y * d2y);
            const v0 = d2x * ry - d2y * rx;
            const v1 = v0 + (d2x * d1y - d2y * d1x);
            if (v0 * v0 > lim2 && v1 * v1 > lim2 && (v0 > 0) === (v1 > 0)) continue;
            if (lineFilter === 2 && (w0 > 0) === (w1 > 0) || lineFilter === 2 && (v0 > 0) === (v1 > 0)) {
              // f=2: not crossing, so the segment distance is the least endpoint-to-segment distance; keep the pair
              // only within g (exact: a dropped pair cannot close below minDist before the skin rebuilds).
              const ex = positions[i2 * 2], ey = positions[i2 * 2 + 1];
              const pd = (px: number, py: number, sx: number, sy: number, tx: number, ty: number): number => {
                const ux = tx - sx, uy = ty - sy, L = ux * ux + uy * uy;
                let t = L > 0 ? ((px - sx) * ux + (py - sy) * uy) / L : 0;
                t = t < 0 ? 0 : t > 1 ? 1 : t;
                const qx = sx + ux * t - px, qy = sy + uy * t - py;
                return qx * qx + qy * qy;
              };
              const gg = g * g;
              if (pd(p1x, p1y, x0, y0, x1, y1) > gg && pd(ex, ey, x0, y0, x1, y1) > gg &&
                  pd(x0, y0, p1x, p1y, ex, ey) > gg && pd(x1, y1, p1x, p1y, ex, ey) > gg) continue;
            }
          }
          if (jnI >= 0 && jnI === junctionOf[j]) continue;
          if (chI === chainOf[j]) {
            const len = chainLen[i];
            const d = Math.abs(ctrlOf[i] - ctrlOf[j]);
            if (Math.min(d, len - d) <= 2) continue;
          }
          if (n * 2 + 2 > pairs.length) {
            const grown = new Int32Array(pairs.length * 2);
            grown.set(pairs);
            pairs = grown;
            st.pairs = grown;
          }
          pairs[n * 2] = i;
          pairs[n * 2 + 1] = j;
          n++;
        }
      }
    }
    if (cellMode === 3 && n - nStart > 1) {
      // c=3: i's pairs in master's walk order at the build: j's master cell (ox, then oy) around i's, then j.
      const mx = st.cxs, my = st.cys;
      for (let a = nStart + 1; a < n; a++) {
        const ja = pairs[a * 2 + 1];
        const ka = s11Key(mx, my, i, ja);
        let b = a - 1;
        while (b >= nStart) {
          const jb = pairs[b * 2 + 1];
          const kb = s11Key(mx, my, i, jb);
          if (kb < ka || (kb === ka && jb < ja)) break;
          pairs[(b + 1) * 2 + 1] = jb;
          b--;
        }
        pairs[(b + 1) * 2 + 1] = ja;
      }
    }
  }
  st.count = n;
  st.buildPos.set(positions.subarray(0, particleCount * 2));
  st.builds++;
  s11Stats.builds++;
  s11Stats.pairs += n;
  return true;
}

function s11ListPass(
  positions: Float32Array, zPos: Float32Array, particleCount: number, topology: SegmentTopology, minDist: number,
  renderWidth: number, stiffness: number, contacts: Float32Array, passCover: PassCover | undefined,
  collector: EmergentCollector | undefined, violations: ViolationList | undefined, jnCover: JunctionCover | undefined,
  anchored: Uint8Array | undefined, cfg: S11Cfg
): void {
  const { next, chainOf } = topology;
  const st = s11State(positions, particleCount, next, minDist);
  const widen = Math.max(cfg.m * minDist, cfg.w); // w: an absolute floor (thin threads rebuild less)
  // skin: any particle past lim on an axis since the build rebuilds (NaN rebuilds). f>=1 filters on distance, so
  // the bound is Euclidean: two ends each within lim*sqrt2.
  const lim = cfg.f >= 1 ? widen / (2 * Math.SQRT2) : widen * 0.5;
  let rebuild = !st.built;
  if (!rebuild) {
    if (cfg.scheme === "list") {
      rebuild = st.pass >= 4 * cfg.k;
    } else {
      // skin: any particle past half the skin on an axis since the build (NaN rebuilds).
      // (f=1 filters on distance, so the bound is Euclidean: two ends each within lim*sqrt2.)
      const bp = st.buildPos;
      for (let q = 0, qn = particleCount * 2; q < qn; q++) {
        const d = Math.abs(positions[q] - bp[q]);
        if (!(d <= lim)) { rebuild = true; break; }
      }
      if (!rebuild && cfg.k > 0 && st.pass >= 4 * cfg.k) rebuild = true;
    }
  }
  if (rebuild) {
    st.pass = 0;
    st.built = s11Build(positions, particleCount, topology, minDist, widen, st, cfg.f, cfg.c, lim);
    if (!st.built) return;
  }
  st.pass++;
  st.passes++;
  s11Stats.passes++;
  const gapMax = minDist + 1e-6;
  const gapMaxSq = gapMax * gapMax;
  const pairs = st.pairs;
  let cxs = st.cxs, cys = st.cys;
  if (cfg.c >= 2) {
    // master's grid at this pass's start: buildGrid's minX/minY and cellSize, the same floors.
    let mnX = Infinity, mnY = Infinity;
    for (let i = 0; i < particleCount; i++) {
      const x = positions[i * 2], y = positions[i * 2 + 1];
      if (x < mnX) mnX = x;
      if (y < mnY) mnY = y;
    }
    const cs = Math.max(1, minDist * 2);
    if (cxs.length < particleCount) { cxs = st.cxs = new Int32Array(particleCount); cys = st.cys = new Int32Array(particleCount); }
    for (let i = 0; i < particleCount; i++) {
      cxs[i] = Math.floor((positions[i * 2] - mnX) / cs);
      cys[i] = Math.floor((positions[i * 2 + 1] - mnY) / cs);
    }
  }
  if (cfg.r === 1) {
    let lastI = -1;
    let iBox0 = 0, iBox1 = 0, iBox2 = 0, iBox3 = 0;
    for (let q = 0, qn = st.count * 2; q < qn; q += 2) {
      const i = pairs[q];
      const j = pairs[q + 1];
      const i2 = next[i];
      if (i !== lastI) {
        lastI = i;
        iBox0 = Math.min(positions[i * 2], positions[i2 * 2]);
        iBox1 = Math.max(positions[i * 2], positions[i2 * 2]);
        iBox2 = Math.min(positions[i * 2 + 1], positions[i2 * 2 + 1]);
        iBox3 = Math.max(positions[i * 2 + 1], positions[i2 * 2 + 1]);
      }
      {
        const jn = next[j];
        const x0 = positions[j * 2], x1 = positions[jn * 2], y0 = positions[j * 2 + 1], y1 = positions[jn * 2 + 1];
        if (Math.min(x0, x1) - iBox1 > gapMax || iBox0 - Math.max(x0, x1) > gapMax) continue;
        if (Math.min(y0, y1) - iBox3 > gapMax || iBox2 - Math.max(y0, y1) > gapMax) continue;
      }
${bodyR.join("\n")}
    }
    return;
  }
  for (let q = 0, qn = st.count * 2; q < qn; q += 2) {
    const i = pairs[q];
    const j = pairs[q + 1];
    const i2 = next[i];
    if (cfg.c >= 2 && (Math.abs(cxs[i] - cxs[j]) > 1 || Math.abs(cys[i] - cys[j]) > 1)) continue;
    {
      // The exact AABB reject on current positions (master's s8 test).
      const jn = next[j];
      const ax0 = positions[i * 2], ax1 = positions[i2 * 2], ay0 = positions[i * 2 + 1], ay1 = positions[i2 * 2 + 1];
      const bx0 = positions[j * 2], bx1 = positions[jn * 2], by0 = positions[j * 2 + 1], by1 = positions[jn * 2 + 1];
      if (Math.min(bx0, bx1) - Math.max(ax0, ax1) > gapMax || Math.min(ax0, ax1) - Math.max(bx0, bx1) > gapMax) continue;
      if (Math.min(by0, by1) - Math.max(ay0, ay1) > gapMax || Math.min(ay0, ay1) - Math.max(by0, by1) > gapMax) continue;
    }
${body.join("\n")}
  }
}

// "grid": the cached grid, restored into \`grid\` on the passes between builds. Returns buildGrid's verdict.
function s11Grid(positions: Float32Array, particleCount: number, cellSize: number, next: Int32Array, minDist: number, cfg: S11Cfg): boolean {
  const st = s11State(positions, particleCount, next, minDist);
  if (!st.built || st.pass >= 4 * cfg.k) {
    st.pass = 0;
    st.built = buildGrid(positions, particleCount, cellSize);
    if (!st.built) return false;
    const cells = grid.cols * grid.rows;
    if (st.gStart.length < cells + 1) st.gStart = new Int32Array(Math.ceil((cells + 1) * 1.5));
    if (st.gEntries.length < particleCount) st.gEntries = new Int32Array(particleCount);
    st.gStart.set(grid.cellStart.subarray(0, cells + 1));
    st.gEntries.set(grid.entries.subarray(0, particleCount));
    st.gCols = grid.cols; st.gRows = grid.rows; st.gMinX = grid.minX; st.gMinY = grid.minY;
    st.builds++;
    s11Stats.builds++;
  } else {
    const cells = st.gCols * st.gRows;
    if (grid.cellStart.length < cells + 1) {
      grid.cellStart = new Int32Array(Math.ceil((cells + 1) * 1.5));
      grid.cellCursor = new Int32Array(Math.ceil((cells + 1) * 1.5));
    }
    if (grid.entries.length < particleCount) grid.entries = new Int32Array(particleCount);
    grid.cellStart.set(st.gStart.subarray(0, cells + 1));
    grid.entries.set(st.gEntries.subarray(0, particleCount));
    grid.cols = st.gCols; grid.rows = st.gRows; grid.minX = st.gMinX; grid.minY = st.gMinY;
  }
  st.pass++;
  st.passes++;
  s11Stats.passes++;
  return true;
}
// ---------------------------------------------------------------------------------------------------------------

`;

// Insert the helpers before applySegmentCollision, and the dispatch at its top.
const fnIdx = lines.findIndex((l) => l.startsWith("export function applySegmentCollision("));
const gridIdx = lines.findIndex((l, n) => n > fnIdx && l.includes("if (!buildGrid(positions, particleCount, cellSize)) return;"));
if (fnIdx < 0 || gridIdx < 0) throw new Error("fn markers not found");
const outLines = [
  ...lines.slice(0, fnIdx),
  ...helper.split("\n"),
  ...lines.slice(fnIdx, gridIdx),
  "  const s11 = s11Cfg();",
  "  if (s11.scheme === \"list\" || s11.scheme === \"skin\") {",
  "    s11ListPass(positions, zPos, particleCount, topology, minDist, renderWidth, stiffness, contacts, passCover,",
  "      collector, violations, jnCover, anchored, s11);",
  "    return;",
  "  }",
  "  if (s11.scheme === \"grid\") {",
  "    if (!s11Grid(positions, particleCount, cellSize, topology.next, minDist, s11)) return;",
  "  } else if (!buildGrid(positions, particleCount, cellSize)) return;",
  ...lines.slice(gridIdx + 1),
];
writeFileSync(out, outLines.join("\n"));
console.log(`wrote ${out}: body ${body.length} lines, default ${def}`);

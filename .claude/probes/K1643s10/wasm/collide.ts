// K1643 s10: applySegmentCollision (src/physics/forces.ts as of 0fc842ce0) ported to AssemblyScript, line for
// line: buildGrid, the walk's boxes / cells / cursors, the rejects, the 2D floor, the 3D capsule, the pushes,
// afterPush / settleBoxes / refreshSegBox / buildPrev. Every float op is an f64 add, sub, mul, div, sqrt, min,
// max, abs or floor in the JS order and association, positions are f32 loads promoted to f64 and f32 stores
// demoted from f64 (round to nearest even, as a Float32Array store). Raw linear memory, no AS runtime: the
// JS glue lays the arrays out and copies them in and out (see forces_wasm_glue.ts).
//   asc collide.ts -O3 --runtime stub --noAssert -o collide.wasm

// Layout (byte offsets), set by the glue.
let P_POS: u32 = 0;
let P_Z: u32 = 0;
let P_NEXT: u32 = 0;
let P_CHAIN: u32 = 0;
let P_CTRL: u32 = 0;
let P_CLEN: u32 = 0;
let P_JN: u32 = 0;
let P_SLOT: u32 = 0;
let P_COV: u32 = 0;
let P_JID: u32 = 0;
let P_JCV: u32 = 0;
let P_ANCH: u32 = 0;
let P_CONTACTS: u32 = 0;
let P_COLL: u32 = 0;
let P_VIOL: u32 = 0;
let P_ENTRIES: u32 = 0;
let P_BOX: u32 = 0;
let P_KOF: u32 = 0;
let P_CELLOF: u32 = 0;
let P_MOVED: u32 = 0;
let P_PREVSTART: u32 = 0;
let P_PREVLIST: u32 = 0;
let P_CELLSTART: u32 = 0;
let P_CELLCURSOR: u32 = 0;
let P_CUR: u32 = 0;
let P_CELLBOX: u32 = 0;

export function heapBase(): u32 {
  return <u32>__heap_base;
}

export function setLayoutA(
  pos: u32, z: u32, next: u32, chain: u32, ctrl: u32, clen: u32, jn: u32, slot: u32, cov: u32, jid: u32,
  jcv: u32, anch: u32, contacts: u32, coll: u32, viol: u32
): void {
  P_POS = pos; P_Z = z; P_NEXT = next; P_CHAIN = chain; P_CTRL = ctrl; P_CLEN = clen; P_JN = jn;
  P_SLOT = slot; P_COV = cov; P_JID = jid; P_JCV = jcv; P_ANCH = anch; P_CONTACTS = contacts;
  P_COLL = coll; P_VIOL = viol;
}

export function setLayoutB(
  entries: u32, box: u32, kof: u32, cellof: u32, moved: u32, prevStart: u32, prevList: u32,
  cellStart: u32, cellCursor: u32, cur: u32, cellBox: u32
): void {
  P_ENTRIES = entries; P_BOX = box; P_KOF = kof; P_CELLOF = cellof; P_MOVED = moved;
  P_PREVSTART = prevStart; P_PREVLIST = prevList; P_CELLSTART = cellStart; P_CELLCURSOR = cellCursor;
  P_CUR = cur; P_CELLBOX = cellBox;
}

// Typed-array style accessors.
@inline function f32at(base: u32, i: i32): f64 {
  return <f64>load<f32>(base + (<u32>i << 2));
}
@inline function f32set(base: u32, i: i32, v: f64): void {
  store<f32>(base + (<u32>i << 2), <f32>v);
}
@inline function i32at(base: u32, i: i32): i32 {
  return load<i32>(base + (<u32>i << 2));
}
@inline function i32set(base: u32, i: i32, v: i32): void {
  store<i32>(base + (<u32>i << 2), v);
}
@inline function f64at(base: u32, i: i32): f64 {
  return load<f64>(base + (<u32>i << 3));
}
@inline function f64set(base: u32, i: i32, v: f64): void {
  store<f64>(base + (<u32>i << 3), v);
}

// The grid of the last prepare().
let gCols: i32 = 0;
let gRows: i32 = 0;
let gMinX: f64 = 0;
let gMinY: f64 = 0;
let gCellSize: f64 = 0;
let prevReady: bool = false;

// Outputs.
let outCollN: i32 = 0;
let outViolN: i32 = 0;
export function collN(): i32 { return outCollN; }
export function violN(): i32 { return outViolN; }

const RIDE_SOFT_STIFFNESS: f64 = 0.15;
const HARD_SNAP: f64 = 0.04;
const VIOLATION_MIN_DEPTH: f64 = 0.03;
const BOX_SLACK: f64 = 0.1;

// buildGrid's bounds half: the grid's cells, or -1 when today's buildGrid returns false.
export function prepare(particleCount: i32, minDist: f64): i32 {
  const cellSize = Math.max(1, minDist * 2);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const pos = P_POS;
  for (let i = 0; i < particleCount; i++) {
    const x = f32at(pos, i * 2);
    const y = f32at(pos, i * 2 + 1);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!(minX <= maxX && minY <= maxY)) return -1;
  const cols = Math.floor((maxX - minX) / cellSize) + 1;
  const rows = Math.floor((maxY - minY) / cellSize) + 1;
  const cells = cols * rows;
  if (!(cells > 0) || cells > <f64>(1 << 20)) return -1;
  gCols = <i32>cols;
  gRows = <i32>rows;
  gMinX = minX;
  gMinY = minY;
  gCellSize = cellSize;
  return <i32>cells;
}

function refreshSegBox(s: i32): void {
  const k = i32at(P_KOF, s);
  if (k < 0) return;
  const s2 = i32at(P_NEXT, s);
  const pos = P_POS;
  const x0 = f32at(pos, s * 2), x1 = f32at(pos, s2 * 2), y0 = f32at(pos, s * 2 + 1), y1 = f32at(pos, s2 * 2 + 1);
  const mnx = Math.min(x0, x1), mxx = Math.max(x0, x1), mny = Math.min(y0, y1), mxy = Math.max(y0, y1);
  const box = P_BOX, cellBox = P_CELLBOX;
  const b = k * 4;
  f32set(box, b, mnx);
  f32set(box, b + 1, mxx);
  f32set(box, b + 2, mny);
  f32set(box, b + 3, mxy);
  const c = i32at(P_CELLOF, s) * 4;
  f32set(cellBox, c, Math.min(f32at(cellBox, c), mnx));
  f32set(cellBox, c + 1, Math.max(f32at(cellBox, c + 1), mxx));
  f32set(cellBox, c + 2, Math.min(f32at(cellBox, c + 2), mny));
  f32set(cellBox, c + 3, Math.max(f32at(cellBox, c + 3), mxy));
}

function buildPrev(particleCount: i32): void {
  const ps = P_PREVSTART, pl = P_PREVLIST, next = P_NEXT;
  for (let t = 0; t < particleCount + 1; t++) i32set(ps, t, 0);
  for (let s = 0; s < particleCount; s++) {
    const t = i32at(next, s);
    if (t != s) i32set(ps, t, i32at(ps, t) + 1);
  }
  for (let t = 1; t < particleCount; t++) i32set(ps, t, i32at(ps, t) + i32at(ps, t - 1));
  i32set(ps, particleCount, particleCount > 0 ? i32at(ps, particleCount - 1) : 0);
  for (let s = particleCount - 1; s >= 0; s--) {
    const t = i32at(next, s);
    if (t != s) {
      const q = i32at(ps, t) - 1;
      i32set(ps, t, q);
      i32set(pl, q, s);
    }
  }
}

function settleBoxes(particleCount: i32, p: i32, i: i32): void {
  if (!prevReady) {
    buildPrev(particleCount);
    prevReady = true;
  }
  if (p > i) refreshSegBox(p);
  const ps = P_PREVSTART, pl = P_PREVLIST;
  for (let q = i32at(ps, p), qEnd = i32at(ps, p + 1); q < qEnd; q++) {
    const s = i32at(pl, q);
    if (s > i) refreshSegBox(s);
  }
  f64set(P_MOVED, p, 0);
}

@inline function afterPush(particleCount: i32, i: i32, i2: i32, j: i32, j2: i32, push: f64, lim: f64): void {
  const moved = P_MOVED;
  const m = Math.abs(push);
  let a = f64at(moved, i) + m;
  f64set(moved, i, a);
  if (!(a <= lim)) settleBoxes(particleCount, i, i);
  a = f64at(moved, i2) + m;
  f64set(moved, i2, a);
  if (!(a <= lim)) settleBoxes(particleCount, i2, i);
  a = f64at(moved, j) + m;
  f64set(moved, j, a);
  if (!(a <= lim)) settleBoxes(particleCount, j, i);
  a = f64at(moved, j2) + m;
  f64set(moved, j2, a);
  if (!(a <= lim)) settleBoxes(particleCount, j2, i);
}

// The pass after prepare() returned cells >= 0 (and the glue made room for them). nContacts is
// contacts.length (floats, NaN-padded by one); collLen / violLen are the data lengths (floats).
export function collide(
  particleCount: i32, minDist: f64, renderWidth: f64, stiffness: f64, nContacts: i32,
  hasPass: i32, hasColl: i32, collN0: i32, collLen: i32, hasViol: i32, violN0: i32, violLen: i32,
  hasJn: i32, hasAnch: i32
): void {
  const pos = P_POS, zPos = P_Z, next = P_NEXT, chainOf = P_CHAIN, ctrlOf = P_CTRL, chainLen = P_CLEN;
  const junctionOf = P_JN, entries = P_ENTRIES, cellStart = P_CELLSTART, cellCursor = P_CELLCURSOR;
  const box = P_BOX, cellBox = P_CELLBOX, cur = P_CUR, kOf = P_KOF, cellOf = P_CELLOF, moved = P_MOVED;
  const cols = gCols, rows = gRows, minX = gMinX, minY = gMinY, cellSize = gCellSize;
  const colsF = <f64>cols, rowsF = <f64>rows;
  let collNv = collN0;
  let violNv = violN0;

  // buildGrid's fill half.
  const cells = cols * rows;
  for (let c = 0; c < cells + 1; c++) i32set(cellStart, c, 0);
  for (let i = 0; i < particleCount; i++) {
    const c = Math.floor((f32at(pos, i * 2) - minX) / cellSize) + Math.floor((f32at(pos, i * 2 + 1) - minY) / cellSize) * colsF;
    if (c != c) continue; // NaN: today's typed-array write at a NaN index is a no-op.
    const ci = <i32>c;
    i32set(cellStart, ci + 1, i32at(cellStart, ci + 1) + 1);
  }
  for (let c = 0; c < cells; c++) {
    i32set(cellStart, c + 1, i32at(cellStart, c + 1) + i32at(cellStart, c));
    i32set(cellCursor, c, i32at(cellStart, c));
  }
  for (let i = 0; i < particleCount; i++) {
    const c = Math.floor((f32at(pos, i * 2) - minX) / cellSize) + Math.floor((f32at(pos, i * 2 + 1) - minY) / cellSize) * colsF;
    if (c != c) continue;
    const ci = <i32>c;
    const k = i32at(cellCursor, ci);
    i32set(cellCursor, ci, k + 1);
    i32set(entries, k, i);
  }

  // The walk's boxes, unions and cursors.
  for (let i = 0; i < particleCount; i++) {
    i32set(kOf, i, -1);
    f64set(moved, i, 0);
  }
  for (let c = 0; c < cells; c++) {
    const k0 = i32at(cellStart, c);
    const k1 = i32at(cellStart, c + 1);
    i32set(cur, c, k0);
    if (k0 == k1) continue;
    let cx0: f64 = 0, cx1: f64 = 0, cy0: f64 = 0, cy1: f64 = 0;
    for (let k = k0; k < k1; k++) {
      const s = i32at(entries, k);
      const s2 = i32at(next, s);
      const x0 = f32at(pos, s * 2), x1 = f32at(pos, s2 * 2), y0 = f32at(pos, s * 2 + 1), y1 = f32at(pos, s2 * 2 + 1);
      const mnx = Math.min(x0, x1), mxx = Math.max(x0, x1), mny = Math.min(y0, y1), mxy = Math.max(y0, y1);
      const b = k * 4;
      f32set(box, b, mnx);
      f32set(box, b + 1, mxx);
      f32set(box, b + 2, mny);
      f32set(box, b + 3, mxy);
      i32set(kOf, s, k);
      i32set(cellOf, s, c);
      if (k == k0) {
        cx0 = mnx; cx1 = mxx; cy0 = mny; cy1 = mxy;
      } else {
        cx0 = Math.min(cx0, mnx); cx1 = Math.max(cx1, mxx); cy0 = Math.min(cy0, mny); cy1 = Math.max(cy1, mxy);
      }
    }
    const cb = c * 4;
    f32set(cellBox, cb, cx0);
    f32set(cellBox, cb + 1, cx1);
    f32set(cellBox, cb + 2, cy0);
    f32set(cellBox, cb + 3, cy1);
  }
  prevReady = false;
  const gapMax = minDist + 1e-6;
  const gapMaxSq = gapMax * gapMax;
  const slack = minDist * BOX_SLACK;
  const gapBox = gapMax + slack;
  const movedLim = slack * 0.49;

  for (let i = 0; i < particleCount; i++) {
    const cx = Math.floor((f32at(pos, i * 2) - minX) / cellSize);
    const cy = Math.floor((f32at(pos, i * 2 + 1) - minY) / cellSize);
    const i2 = i32at(next, i);
    let iBox0 = Math.min(f32at(pos, i * 2), f32at(pos, i2 * 2));
    let iBox1 = Math.max(f32at(pos, i * 2), f32at(pos, i2 * 2));
    let iBox2 = Math.min(f32at(pos, i * 2 + 1), f32at(pos, i2 * 2 + 1));
    let iBox3 = Math.max(f32at(pos, i * 2 + 1), f32at(pos, i2 * 2 + 1));
    const jnI = i32at(junctionOf, i);
    const chI = i32at(chainOf, i);

    for (let ox = -1; ox <= 1; ox++) {
      const ncxF = cx + <f64>ox;
      // Today's `ncx < 0 || ncx >= cols` continue, and a NaN cell (no entries, no side effects) likewise.
      if (!(ncxF >= 0 && ncxF < colsF)) continue;
      const ncx = <i32>ncxF;
      for (let oy = -1; oy <= 1; oy++) {
        const ncyF = cy + <f64>oy;
        if (!(ncyF >= 0 && ncyF < rowsF)) continue;
        const ncy = <i32>ncyF;
        const cell = ncx + ncy * cols;
        const kEnd = i32at(cellStart, cell + 1);
        let k0 = i32at(cur, cell);
        while (k0 < kEnd && i32at(entries, k0) <= i) k0++;
        i32set(cur, cell, k0);
        if (!(k0 < kEnd)) continue;
        const cb = cell * 4;
        if (f32at(cellBox, cb) - iBox1 > gapBox || iBox0 - f32at(cellBox, cb + 1) > gapBox) continue;
        if (f32at(cellBox, cb + 2) - iBox3 > gapBox || iBox2 - f32at(cellBox, cb + 3) > gapBox) continue;

        for (let k = k0; k < kEnd; k++) {
          const bk = k * 4;
          const bx0 = f32at(box, bk), bx1 = f32at(box, bk + 1);
          if (bx0 - iBox1 > gapBox || iBox0 - bx1 > gapBox) continue;
          const by0 = f32at(box, bk + 2), by1 = f32at(box, bk + 3);
          if (by0 - iBox3 > gapBox || iBox2 - by1 > gapBox) continue;
          const j = i32at(entries, k);
          if (
            bx0 - iBox1 > gapMax || iBox0 - bx1 > gapMax ||
            by0 - iBox3 > gapMax || iBox2 - by1 > gapMax
          ) {
            const jn = i32at(next, j);
            const x0 = f32at(pos, j * 2), x1 = f32at(pos, jn * 2), y0 = f32at(pos, j * 2 + 1), y1 = f32at(pos, jn * 2 + 1);
            if (Math.min(x0, x1) - iBox1 > gapMax || iBox0 - Math.max(x0, x1) > gapMax) continue;
            if (Math.min(y0, y1) - iBox3 > gapMax || iBox2 - Math.max(y0, y1) > gapMax) continue;
          }

          if (jnI >= 0 && jnI == i32at(junctionOf, j)) continue;

          if (chI == i32at(chainOf, j)) {
            const len = i32at(chainLen, i);
            const d = abs<i32>(i32at(ctrlOf, i) - i32at(ctrlOf, j));
            if (min<i32>(d, len - d) <= 2) continue;
          }

          const j2 = i32at(next, j);
          const p1x = f32at(pos, i * 2);
          const p1y = f32at(pos, i * 2 + 1);
          const d1x = f32at(pos, i2 * 2) - p1x;
          const d1y = f32at(pos, i2 * 2 + 1) - p1y;
          const p2x = f32at(pos, j * 2);
          const p2y = f32at(pos, j * 2 + 1);
          const d2x = f32at(pos, j2 * 2) - p2x;
          const d2y = f32at(pos, j2 * 2 + 1) - p2y;
          const rx = p1x - p2x;
          const ry = p1y - p2y;
          const a = d1x * d1x + d1y * d1y;
          const e = d2x * d2x + d2y * d2y;
          const lim1 = gapMax * gapMax * a;
          const w0 = d1y * rx - d1x * ry;
          const w1 = w0 + (d1x * d2y - d1y * d2x);
          if (w0 * w0 > lim1 && w1 * w1 > lim1 && (w0 > 0) == (w1 > 0)) continue;
          const lim2 = gapMax * gapMax * e;
          const v0 = d2x * ry - d2y * rx;
          const v1 = v0 + (d2x * d1y - d2y * d1x);
          if (v0 * v0 > lim2 && v1 * v1 > lim2 && (v0 > 0) == (v1 > 0)) continue;
          const f = d2x * rx + d2y * ry;
          const c = d1x * rx + d1y * ry;
          const b = d1x * d2x + d1y * d2y;
          const denom = a * e - b * b;
          let s: f64 = denom > 1e-12 ? (b * f - c * e) / denom : 0;
          s = Math.max(0, Math.min(1, s));
          let t: f64 = e > 1e-12 ? (b * s + f) / e : 0;
          t = Math.max(0, Math.min(1, t));
          if (t == 0 || t == 1) {
            s = Math.max(
              0,
              Math.min(1, a > 1e-12 ? (b * t - c) / a : 0)
            );
          }

          const denom2 = d1x * d2y - d1y * d2x;
          let properU: f64 = -1;
          let properV: f64 = -1;
          if (Math.abs(denom2) > 1e-12) {
            const u = (-rx * d2y + ry * d2x) / denom2;
            const v = (-rx * d1y + ry * d1x) / denom2;
            if (u > 0 && u < 1 && v > 0 && v < 1) {
              properU = u;
              properV = v;
            }
          }

          if (hasColl != 0 && collNv * 4 < collLen) {
            const lenProd = Math.sqrt(a * e);
            if (properU >= 0 && Math.abs(denom2) > 0.25 * lenProd) {
              const ix = p1x + d1x * properU;
              const iy = p1y + d1y * properU;
              let nearRegistered = false;
              const contacts = P_CONTACTS;
              for (let cc = 0; cc * 2 < nContacts; cc++) {
                const ddx = ix - f32at(contacts, cc * 2);
                const ddy = iy - f32at(contacts, cc * 2 + 1);
                if (ddx * ddx + ddy * ddy < 0.64) {
                  nearRegistered = true;
                  break;
                }
              }
              if (!nearRegistered) {
                const idx = collNv * 4;
                const coll = P_COLL;
                f32set(coll, idx, <f64>i);
                f32set(coll, idx + 1, properU);
                f32set(coll, idx + 2, <f64>j);
                f32set(coll, idx + 3, properV);
                collNv++;
              }
            }
          }

          const q1x = p1x + d1x * s;
          const q1y = p1y + d1y * s;
          const q2x = p2x + d2x * t;
          const q2y = p2y + d2y * t;
          const d2dPair = Math.sqrt(
            (q1x - q2x) * (q1x - q2x) + (q1y - q2y) * (q1y - q2y)
          );
          const lenProd2 = Math.sqrt(a * e);
          const sinAngle: f64 = lenProd2 > 1e-12 ? Math.abs(denom2) / lenProd2 : 1;
          const rendersAsCrossing = properU >= 0 && sinAngle > 0.25;
          if (!rendersAsCrossing) {
            const par = Math.max(0, Math.min(1, (0.8 - sinAngle) / 0.25));
            let px = q1x - q2x;
            let py = q1y - q2y;
            const d2d = Math.sqrt(px * px + py * py);
            if (par > 0 && d2d < minDist * par && d2d > 1e-9) {
              let cover: f64 = 0;
              if (hasPass != 0) {
                const slot = P_SLOT, cov = P_COV;
                for (let ea = 0; ea < 2 && cover < 1; ea++) {
                  const sa = (ea == 0 ? i : i2) * 4;
                  for (let eb = 2; eb < 4 && cover < 1; eb++) {
                    const sb = (eb == 2 ? j : j2) * 4;
                    for (let u = 0; u < 4; u++) {
                      const va = i32at(slot, sa + u);
                      if (va < 0) break;
                      for (let v = 0; v < 4; v++) {
                        const vb = i32at(slot, sb + v);
                        if (vb < 0) break;
                        if ((va >> 1) == (vb >> 1) && (va & 1) != (vb & 1)) {
                          const cc = Math.min(f32at(cov, sa + u), f32at(cov, sb + v));
                          if (cc > cover) cover = cc;
                        }
                      }
                    }
                  }
                }
              }
              if (hasJn != 0 && cover < 1) {
                const jid = P_JID, jcv = P_JCV;
                for (let ea = 0; ea < 2 && cover < 1; ea++) {
                  const sa = (ea == 0 ? i : i2) * 2;
                  for (let eb = 2; eb < 4 && cover < 1; eb++) {
                    const sb = (eb == 2 ? j : j2) * 2;
                    for (let u = 0; u < 2; u++) {
                      const va = i32at(jid, sa + u);
                      if (va < 0) break;
                      for (let v = 0; v < 2; v++) {
                        const vb = i32at(jid, sb + v);
                        if (vb < 0) break;
                        if (va == vb) {
                          const cc = Math.min(f32at(jcv, sa + u), f32at(jcv, sb + v));
                          if (cc > cover) cover = cc;
                        }
                      }
                    }
                  }
                }
              }
              const scale = par * (1 - cover);
              const target = minDist * scale;
              if (d2d < target) {
                const hardDef = Math.max(0, renderWidth * scale - d2d);
                if (
                  hasViol != 0 &&
                  !(
                    hasAnch != 0 &&
                    load<u8>(P_ANCH + <u32>i) == 1 &&
                    load<u8>(P_ANCH + <u32>i2) == 1 &&
                    load<u8>(P_ANCH + <u32>j) == 1 &&
                    load<u8>(P_ANCH + <u32>j2) == 1
                  ) &&
                  hardDef > VIOLATION_MIN_DEPTH &&
                  violNv * 3 < violLen
                ) {
                  const o = violNv++ * 3;
                  const viol = P_VIOL;
                  f32set(viol, o, (q1x + q2x) / 2);
                  f32set(viol, o + 1, (q1y + q2y) / 2);
                  f32set(viol, o + 2, hardDef);
                }
                const push2 =
                  (Math.min(hardDef, HARD_SNAP) * stiffness +
                    Math.max(0, hardDef - HARD_SNAP) * RIDE_SOFT_STIFFNESS +
                    (target - d2d - hardDef) * RIDE_SOFT_STIFFNESS) *
                  0.5;
                px /= d2d;
                py /= d2d;
                f32set(pos, i * 2, f32at(pos, i * 2) + px * push2 * (1 - s));
                f32set(pos, i * 2 + 1, f32at(pos, i * 2 + 1) + py * push2 * (1 - s));
                f32set(pos, i2 * 2, f32at(pos, i2 * 2) + px * push2 * s);
                f32set(pos, i2 * 2 + 1, f32at(pos, i2 * 2 + 1) + py * push2 * s);
                f32set(pos, j * 2, f32at(pos, j * 2) - px * push2 * (1 - t));
                f32set(pos, j * 2 + 1, f32at(pos, j * 2 + 1) - py * push2 * (1 - t));
                f32set(pos, j2 * 2, f32at(pos, j2 * 2) - px * push2 * t);
                f32set(pos, j2 * 2 + 1, f32at(pos, j2 * 2 + 1) - py * push2 * t);
                afterPush(particleCount, i, i2, j, j2, push2, movedLim);
                iBox0 = Math.min(f32at(pos, i * 2), f32at(pos, i2 * 2));
                iBox1 = Math.max(f32at(pos, i * 2), f32at(pos, i2 * 2));
                iBox2 = Math.min(f32at(pos, i * 2 + 1), f32at(pos, i2 * 2 + 1));
                iBox3 = Math.max(f32at(pos, i * 2 + 1), f32at(pos, i2 * 2 + 1));
              }
            }
          }

          if (d2dPair >= minDist) continue;
          const a1x = f32at(pos, i * 2);
          const a1y = f32at(pos, i * 2 + 1);
          const a1z = f32at(zPos, i);
          const e1x = f32at(pos, i2 * 2) - a1x;
          const e1y = f32at(pos, i2 * 2 + 1) - a1y;
          const e1z = f32at(zPos, i2) - a1z;
          const a2x = f32at(pos, j * 2);
          const a2y = f32at(pos, j * 2 + 1);
          const a2z = f32at(zPos, j);
          const e2x = f32at(pos, j2 * 2) - a2x;
          const e2y = f32at(pos, j2 * 2 + 1) - a2y;
          const e2z = f32at(zPos, j2) - a2z;
          const wx = a1x - a2x;
          const wy = a1y - a2y;
          const wz = a1z - a2z;
          const a3 = e1x * e1x + e1y * e1y + e1z * e1z;
          const e3 = e2x * e2x + e2y * e2y + e2z * e2z;
          const cx3 = e1y * e2z - e1z * e2y;
          const cy3 = e1z * e2x - e1x * e2z;
          const cz3 = e1x * e2y - e1y * e2x;
          const cc3 = cx3 * cx3 + cy3 * cy3 + cz3 * cz3;
          if (cc3 > 1e-6 * a3 * e3) {
            const wc3 = wx * cx3 + wy * cy3 + wz * cz3;
            if (wc3 * wc3 > gapMaxSq * cc3) continue;
          }
          const f3 = e2x * wx + e2y * wy + e2z * wz;
          const c3 = e1x * wx + e1y * wy + e1z * wz;
          const b3 = e1x * e2x + e1y * e2y + e1z * e2z;
          const den3 = a3 * e3 - b3 * b3;
          s = den3 > 1e-12 ? (b3 * f3 - c3 * e3) / den3 : 0;
          s = Math.max(0, Math.min(1, s));
          t = e3 > 1e-12 ? (b3 * s + f3) / e3 : 0;
          t = Math.max(0, Math.min(1, t));
          if (t == 0 || t == 1) {
            s = Math.max(
              0,
              Math.min(1, a3 > 1e-12 ? (b3 * t - c3) / a3 : 0)
            );
          }
          const zi = a1z + e1z * s;
          const zj = a2z + e2z * t;
          let nx = a1x + e1x * s - (a2x + e2x * t);
          let ny = a1y + e1y * s - (a2y + e2y * t);
          let nz = zi - zj;
          const dist = Math.sqrt(nx * nx + ny * ny + nz * nz);
          if (dist >= minDist) continue;
          if (dist < 1e-9) {
            nx = 0;
            ny = 0;
            nz = i32at(chainOf, i) <= i32at(chainOf, j) ? 1 : -1;
          } else {
            nx /= dist;
            ny /= dist;
            nz /= dist;
          }

          const push = (minDist - dist) * stiffness * 0.5;
          f32set(pos, i * 2, f32at(pos, i * 2) + nx * push * (1 - s));
          f32set(pos, i * 2 + 1, f32at(pos, i * 2 + 1) + ny * push * (1 - s));
          f32set(pos, i2 * 2, f32at(pos, i2 * 2) + nx * push * s);
          f32set(pos, i2 * 2 + 1, f32at(pos, i2 * 2 + 1) + ny * push * s);
          f32set(pos, j * 2, f32at(pos, j * 2) - nx * push * (1 - t));
          f32set(pos, j * 2 + 1, f32at(pos, j * 2 + 1) - ny * push * (1 - t));
          f32set(pos, j2 * 2, f32at(pos, j2 * 2) - nx * push * t);
          f32set(pos, j2 * 2 + 1, f32at(pos, j2 * 2 + 1) - ny * push * t);
          f32set(zPos, i, f32at(zPos, i) + nz * push * (1 - s));
          f32set(zPos, i2, f32at(zPos, i2) + nz * push * s);
          f32set(zPos, j, f32at(zPos, j) - nz * push * (1 - t));
          f32set(zPos, j2, f32at(zPos, j2) - nz * push * t);
          afterPush(particleCount, i, i2, j, j2, push, movedLim);
          iBox0 = Math.min(f32at(pos, i * 2), f32at(pos, i2 * 2));
          iBox1 = Math.max(f32at(pos, i * 2), f32at(pos, i2 * 2));
          iBox2 = Math.min(f32at(pos, i * 2 + 1), f32at(pos, i2 * 2 + 1));
          iBox3 = Math.max(f32at(pos, i * 2 + 1), f32at(pos, i2 * 2 + 1));
        }
      }
    }
  }
  outCollN = collNv;
  outViolN = violNv;
}

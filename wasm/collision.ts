// K1773: applySegmentCollision (src/physics/forces.ts, as of 88674394d) in AssemblyScript, built to
// src/physics/collision.wasm by `npm run build:wasm` (wasm/build.mjs holds the asc flags). THE SECOND
// IMPLEMENTATION: every change to the JS function needs the same change here, then a rebuild; the agreement test
// (test/physics/collision_wasm.test.ts) fails on any drift, and on a binary older than this source.
// Every float expression is the JS one, in the same order, in f64 (every f32 array read is promoted, every f32
// store demotes with round-to-nearest-even, as a JS Float32Array store does); only add/sub/mul/div/sqrt,
// min/max/abs/floor/ceil. No FMA exists in core wasm and binaryen does not reassociate floats without --fast-math.
// K108 holds here too: no Math function the spec leaves approximated (hypot, trig, exp, log, pow) and no `**`;
// test/core/deterministic_math.test.ts scans this file and the compiled module's float ops.
// Memory: the glue (src/physics/collision_wasm.ts) copies the inputs into regions it allocates here (alloc), sets
// the exported pointer globals, calls collide(), and copies positions, zPos and the collector / violation rows
// back. The grid, walk and contact-grid scratch live here and persist like forces.ts's module scratch.

// ---- inputs (pointers into this memory; 0 = absent where optional) ----
export let P: usize = 0; // positions f32[2n]
export let Z: usize = 0; // zPos f32[n]
export let NEXT: usize = 0; // i32[n]
export let CHAIN: usize = 0; // i32[n]
export let CTRL: usize = 0; // i32[n]
export let CLEN: usize = 0; // i32[n]
export let JN: usize = 0; // i32[n]
export let RAT: usize = 0; // f64[n], restAt (0: no rest gate)
export let RSEG: usize = 0; // f64[n]
export let RLOOP: usize = 0; // f64[n]
export let CP: usize = 0; // contactPass f32[cpLen] (0: absent)
export let cpLen: i32 = 0;
export let CONT: usize = 0; // contacts f32[contLen]
export let contLen: i32 = 0;
export let PCS: usize = 0; // passCover slot i32[n*8] (0: absent)
export let PCC: usize = 0; // passCover cov f32[n*8]
export let COLL: usize = 0; // collector data f32[collCap] (collCap < 0: no collector)
export let collCap: i32 = -1;
export let collN: i32 = 0; // in: rows already there; out: rows after
export let VIOL: usize = 0; // violation data f32[violCap] (violCap < 0: none)
export let violCap: i32 = -1;
export let violN: i32 = 0;
export let JNID: usize = 0; // junction cover id i32[n*2] (0: absent)
export let JNCOV: usize = 0; // f32[n*2]
export let ANCH: usize = 0; // anchored u8[n] (0: absent)
export let KINK: usize = 0; // K1816: repulse()'s kinkOf i32[n] (0: absent)

export function alloc(bytes: i32): usize {
  return heap.alloc(<usize>((bytes + 15) & ~15));
}

const PASS_COVER_SLOTS: i32 = 8;
const CONTACT_OWN_CTRL: f64 = 3;
const CURL_CTRL: i32 = 6;
const SEAM_REST: f64 = 1e6;
const SHORT_CHAIN_FLOORS: f64 = 8;
const RIDE_SOFT_STIFFNESS: f64 = 0.15;
const HARD_SNAP: f64 = 0.04;
const VIOLATION_MIN_DEPTH: f64 = 0.03;
const BOX_SLACK: f64 = 0.1;
const CONTACT_CELL: f64 = 0.8;

// ---- scratch ----
let capN: i32 = 0;
let capCells: i32 = 0;
let capCont: i32 = 0;
let capCCells: i32 = 0;
let G_cellStart: usize = 0; // i32[capCells + 1]
let G_cellCursor: usize = 0; // i32[capCells + 1]
let G_entries: usize = 0; // i32[capN]
let G_cellOfP: usize = 0; // f64[capN]
let W_box: usize = 0; // f32[capN * 4]
let W_cellBox: usize = 0; // f32[capCells * 4]
let W_cur: usize = 0; // i32[capCells]
let W_kOf: usize = 0; // i32[capN]
let W_cellOf: usize = 0; // i32[capN]
let W_moved: usize = 0; // f64[capN]
let W_prevStart: usize = 0; // i32[capN + 1]
let W_prevList: usize = 0; // i32[capN]
let prevReady: bool = false;
let CG_cellStart: usize = 0; // i32[capCCells + 1]
let CG_cellCursor: usize = 0;
let CG_entries: usize = 0; // i32[capCont]

let gCols: i32 = 0;
let gRows: i32 = 0;
let gMinX: f64 = 0;
let gMinY: f64 = 0;
let cgCols: i32 = 0;
let cgRows: i32 = 0;
let cgMinX: f64 = 0;
let cgMinY: f64 = 0;

function ensureN(n: i32): void {
  if (capN >= n) return;
  const c = n + 16;
  G_entries = alloc(c * 4);
  G_cellOfP = alloc(c * 8);
  W_box = alloc(c * 16);
  W_kOf = alloc(c * 4);
  W_cellOf = alloc(c * 4);
  W_moved = alloc(c * 8);
  W_prevStart = alloc((c + 1) * 4);
  W_prevList = alloc(c * 4);
  capN = c;
}
function ensureCells(cells: i32): void {
  if (capCells >= cells) return;
  const c = <i32>Math.ceil(<f64>(cells + 1) * 1.5);
  G_cellStart = alloc((c + 1) * 4);
  G_cellCursor = alloc((c + 1) * 4);
  W_cellBox = alloc(c * 16);
  W_cur = alloc(c * 4);
  capCells = c;
}

// ---- accessors ----
@inline function ldf(p: usize): f64 { return <f64>load<f32>(p); }
@inline function li(base: usize, i: i32): i32 { return load<i32>(base + (<usize>i << 2)); }
@inline function si(base: usize, i: i32, v: i32): void { store<i32>(base + (<usize>i << 2), v); }
@inline function lf(base: usize, i: i32): f64 { return <f64>load<f32>(base + (<usize>i << 2)); }
@inline function sf(base: usize, i: i32, v: f64): void { store<f32>(base + (<usize>i << 2), <f32>v); }
@inline function ld(base: usize, i: i32): f64 { return load<f64>(base + (<usize>i << 3)); }
@inline function sd(base: usize, i: i32, v: f64): void { store<f64>(base + (<usize>i << 3), v); }
@inline function X(i: i32): f64 { return <f64>load<f32>(P + (<usize>i << 3)); }
@inline function Y(i: i32): f64 { return <f64>load<f32>(P + (<usize>i << 3) + 4); }
// positions[i * 2] += d (the f64 sum rounded to f32).
@inline function addX(i: i32, d: f64): void { const a = P + (<usize>i << 3); store<f32>(a, <f32>(<f64>load<f32>(a) + d)); }
@inline function addY(i: i32, d: f64): void { const a = P + (<usize>i << 3) + 4; store<f32>(a, <f32>(<f64>load<f32>(a) + d)); }
@inline function subX(i: i32, d: f64): void { const a = P + (<usize>i << 3); store<f32>(a, <f32>(<f64>load<f32>(a) - d)); }
@inline function subY(i: i32, d: f64): void { const a = P + (<usize>i << 3) + 4; store<f32>(a, <f32>(<f64>load<f32>(a) - d)); }
@inline function Zr(i: i32): f64 { return <f64>load<f32>(Z + (<usize>i << 2)); }
@inline function addZ(i: i32, d: f64): void { const a = Z + (<usize>i << 2); store<f32>(a, <f32>(<f64>load<f32>(a) + d)); }
@inline function subZ(i: i32, d: f64): void { const a = Z + (<usize>i << 2); store<f32>(a, <f32>(<f64>load<f32>(a) - d)); }

function refreshSegBox(s: i32): void {
  const k = li(W_kOf, s);
  if (k < 0) return;
  const s2 = li(NEXT, s);
  const x0 = X(s), x1 = X(s2), y0 = Y(s), y1 = Y(s2);
  const mnx = min<f64>(x0, x1), mxx = max<f64>(x0, x1), mny = min<f64>(y0, y1), mxy = max<f64>(y0, y1);
  const b = k * 4;
  sf(W_box, b, mnx);
  sf(W_box, b + 1, mxx);
  sf(W_box, b + 2, mny);
  sf(W_box, b + 3, mxy);
  const c = li(W_cellOf, s) * 4;
  sf(W_cellBox, c, min<f64>(lf(W_cellBox, c), mnx));
  sf(W_cellBox, c + 1, max<f64>(lf(W_cellBox, c + 1), mxx));
  sf(W_cellBox, c + 2, min<f64>(lf(W_cellBox, c + 2), mny));
  sf(W_cellBox, c + 3, max<f64>(lf(W_cellBox, c + 3), mxy));
}

function buildPrev(n: i32): void {
  memory.fill(W_prevStart, 0, <usize>(n + 1) * 4);
  for (let s = 0; s < n; s++) {
    const t = li(NEXT, s);
    if (t != s) si(W_prevStart, t, li(W_prevStart, t) + 1);
  }
  for (let t = 1; t < n; t++) si(W_prevStart, t, li(W_prevStart, t) + li(W_prevStart, t - 1));
  si(W_prevStart, n, n > 0 ? li(W_prevStart, n - 1) : 0);
  for (let s = n - 1; s >= 0; s--) {
    const t = li(NEXT, s);
    if (t != s) {
      const q = li(W_prevStart, t) - 1;
      si(W_prevStart, t, q);
      si(W_prevList, q, s);
    }
  }
}

function settleBoxes(n: i32, p: i32, i: i32): void {
  if (!prevReady) {
    buildPrev(n);
    prevReady = true;
  }
  if (p > i) refreshSegBox(p);
  const qEnd = li(W_prevStart, p + 1);
  for (let q = li(W_prevStart, p); q < qEnd; q++) {
    const s = li(W_prevList, q);
    if (s > i) refreshSegBox(s);
  }
  sd(W_moved, p, 0);
}

@inline function afterPush(n: i32, i: i32, i2: i32, j: i32, j2: i32, push: f64, lim: f64): void {
  const m = abs<f64>(push);
  let a = ld(W_moved, i) + m;
  sd(W_moved, i, a);
  if (!(a <= lim)) settleBoxes(n, i, i);
  a = ld(W_moved, i2) + m;
  sd(W_moved, i2, a);
  if (!(a <= lim)) settleBoxes(n, i2, i);
  a = ld(W_moved, j) + m;
  sd(W_moved, j, a);
  if (!(a <= lim)) settleBoxes(n, j, i);
  a = ld(W_moved, j2) + m;
  sd(W_moved, j2, a);
  if (!(a <= lim)) settleBoxes(n, j2, i);
}

function buildGrid(n: i32, cellSize: f64): bool {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = X(i), y = Y(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!(minX <= maxX && minY <= maxY)) return false;
  const colsF = Math.floor((maxX - minX) / cellSize) + 1;
  const rowsF = Math.floor((maxY - minY) / cellSize) + 1;
  const cellsF = colsF * rowsF;
  if (!(cellsF > 0) || cellsF > <f64>(1 << 20)) return false;
  const cols = <i32>colsF, rows = <i32>rowsF, cells = cols * rows;
  gCols = cols;
  gRows = rows;
  gMinX = minX;
  gMinY = minY;
  ensureCells(cells);
  ensureN(n);
  memory.fill(G_cellStart, 0, <usize>(cells + 1) * 4);
  for (let i = 0; i < n; i++) {
    const cF = Math.floor((X(i) - minX) / cellSize) + Math.floor((Y(i) - minY) / cellSize) * colsF;
    sd(G_cellOfP, i, cF);
    if (cF == cF) {
      const c = <i32>cF;
      si(G_cellStart, c + 1, li(G_cellStart, c + 1) + 1);
    }
  }
  for (let c = 0; c < cells; c++) {
    si(G_cellStart, c + 1, li(G_cellStart, c + 1) + li(G_cellStart, c));
    si(G_cellCursor, c, li(G_cellStart, c));
  }
  for (let i = 0; i < n; i++) {
    const cF = ld(G_cellOfP, i);
    if (cF == cF) {
      const c = <i32>cF;
      const q = li(G_cellCursor, c);
      si(G_cellCursor, c, q + 1);
      si(G_entries, q, i);
    }
  }
  return true;
}

function buildContactGrid(): bool {
  const n = contLen >> 1;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let finite = 0;
  for (let cc = 0; cc < n; cc++) {
    const x = lf(CONT, cc * 2), y = lf(CONT, cc * 2 + 1);
    if (!isFinite<f64>(x) || !isFinite<f64>(y)) continue;
    finite++;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (finite == 0) return false;
  const colsF = Math.floor((maxX - minX) / CONTACT_CELL) + 1;
  const rowsF = Math.floor((maxY - minY) / CONTACT_CELL) + 1;
  const cellsF = colsF * rowsF;
  if (!(cellsF > 0) || cellsF > <f64>(1 << 20)) return false;
  const cols = <i32>colsF, rows = <i32>rowsF, cells = cols * rows;
  cgCols = cols;
  cgRows = rows;
  cgMinX = minX;
  cgMinY = minY;
  if (capCCells < cells) {
    const c = <i32>Math.ceil(<f64>(cells + 1) * 1.5);
    CG_cellStart = alloc((c + 1) * 4);
    CG_cellCursor = alloc((c + 1) * 4);
    capCCells = c;
  }
  if (capCont < finite) {
    CG_entries = alloc((finite + 16) * 4);
    capCont = finite + 16;
  }
  memory.fill(CG_cellStart, 0, <usize>(cells + 1) * 4);
  for (let cc = 0; cc < n; cc++) {
    const x = lf(CONT, cc * 2), y = lf(CONT, cc * 2 + 1);
    if (!isFinite<f64>(x) || !isFinite<f64>(y)) continue;
    const c = <i32>(Math.floor((x - minX) / CONTACT_CELL) + Math.floor((y - minY) / CONTACT_CELL) * colsF);
    si(CG_cellStart, c + 1, li(CG_cellStart, c + 1) + 1);
  }
  for (let c = 0; c < cells; c++) {
    si(CG_cellStart, c + 1, li(CG_cellStart, c + 1) + li(CG_cellStart, c));
    si(CG_cellCursor, c, li(CG_cellStart, c));
  }
  for (let cc = 0; cc < n; cc++) {
    const x = lf(CONT, cc * 2), y = lf(CONT, cc * 2 + 1);
    if (!isFinite<f64>(x) || !isFinite<f64>(y)) continue;
    const c = <i32>(Math.floor((x - minX) / CONTACT_CELL) + Math.floor((y - minY) / CONTACT_CELL) * colsF);
    const q = li(CG_cellCursor, c);
    si(CG_cellCursor, c, q + 1);
    si(CG_entries, q, cc);
  }
  return true;
}

// contacts[idx] as JS reads it: past the end is undefined -> NaN.
@inline function contAt(idx: i32): f64 { return idx < contLen ? lf(CONT, idx) : NaN; }

function atPass(cc: i32, p: i32): i32 {
  if (CP == 0 || cc * 6 + 5 >= cpLen) return 3;
  const ch = <f64>li(CHAIN, p);
  const len = <f64>li(CLEN, p);
  const at = <f64>li(CTRL, p) + 0.5;
  const o = cc * 6;
  let mask = 0;
  for (let k = 0; k < 2; k++) {
    if (ch != lf(CP, o + k * 2)) continue;
    const d = abs<f64>(at - lf(CP, o + k * 2 + 1));
    if (min<f64>(d, len - d) <= CONTACT_OWN_CTRL + lf(CP, o + 4 + k)) mask |= 1 << k;
  }
  return mask;
}

@inline function onePerPass(mi: i32, mj: i32): bool {
  return ((mi & 1) != 0 && (mj & 2) != 0) || ((mi & 2) != 0 && (mj & 1) != 0);
}

export function collide(n: i32, minDist: f64, renderWidth: f64, stiffness: f64, sameChainRest: f64): void {
  const cellSize = max<f64>(1, minDist * 2);
  if (!buildGrid(n, cellSize)) return;
  const cols = gCols, rows = gRows;
  const colsF = <f64>cols;
  const minX = gMinX, minY = gMinY;
  const cells = cols * rows;
  const hasRest = RAT != 0 && RSEG != 0 && RLOOP != 0;

  // The walk's per-entry boxes, cell unions and cursors.
  for (let s = 0; s < n; s++) si(W_kOf, s, -1);
  memory.fill(W_moved, 0, <usize>n * 8);
  for (let c = 0; c < cells; c++) {
    const k0 = li(G_cellStart, c);
    const k1 = li(G_cellStart, c + 1);
    si(W_cur, c, k0);
    if (k0 == k1) continue;
    let cx0: f64 = 0, cx1: f64 = 0, cy0: f64 = 0, cy1: f64 = 0;
    for (let k = k0; k < k1; k++) {
      const s = li(G_entries, k);
      const s2 = li(NEXT, s);
      const x0 = X(s), x1 = X(s2), y0 = Y(s), y1 = Y(s2);
      const mnx = min<f64>(x0, x1), mxx = max<f64>(x0, x1), mny = min<f64>(y0, y1), mxy = max<f64>(y0, y1);
      const b = k * 4;
      sf(W_box, b, mnx);
      sf(W_box, b + 1, mxx);
      sf(W_box, b + 2, mny);
      sf(W_box, b + 3, mxy);
      si(W_kOf, s, k);
      si(W_cellOf, s, c);
      if (k == k0) {
        cx0 = mnx; cx1 = mxx; cy0 = mny; cy1 = mxy;
      } else {
        cx0 = min<f64>(cx0, mnx); cx1 = max<f64>(cx1, mxx); cy0 = min<f64>(cy0, mny); cy1 = max<f64>(cy1, mxy);
      }
    }
    const cb = c * 4;
    sf(W_cellBox, cb, cx0);
    sf(W_cellBox, cb + 1, cx1);
    sf(W_cellBox, cb + 2, cy0);
    sf(W_cellBox, cb + 3, cy1);
  }
  prevReady = false;
  const hasColl = collCap >= 0;
  const useContactGrid = hasColl && buildContactGrid();
  const gapMax = minDist + 1e-6;
  const gapMaxSq = gapMax * gapMax;
  const slack = minDist * BOX_SLACK;
  const gapBox = gapMax + slack;
  const movedLim = slack * 0.49;
  let cN = collN;
  let vN = violN;

  for (let i = 0; i < n; i++) {
    const cxF = Math.floor((X(i) - minX) / cellSize);
    const cyF = Math.floor((Y(i) - minY) / cellSize);
    // A NaN coordinate puts i in no cell: the JS walk reads undefined cells and does nothing.
    if (!(cxF == cxF && cyF == cyF)) continue;
    const cx = <i32>cxF, cy = <i32>cyF;
    const i2 = li(NEXT, i);
    let iBox0 = min<f64>(X(i), X(i2));
    let iBox1 = max<f64>(X(i), X(i2));
    let iBox2 = min<f64>(Y(i), Y(i2));
    let iBox3 = max<f64>(Y(i), Y(i2));
    let p1x = X(i);
    let p1y = Y(i);
    let d1x = X(i2) - p1x;
    let d1y = Y(i2) - p1y;
    let segA = d1x * d1x + d1y * d1y;
    const jnI = li(JN, i);
    const chI = li(CHAIN, i);
    const lenI = li(CLEN, i);
    const ctrlI = li(CTRL, i);

    for (let ox = -1; ox <= 1; ox++) {
      const ncx = cx + ox;
      if (ncx < 0 || ncx >= cols) continue;
      for (let oy = -1; oy <= 1; oy++) {
        const ncy = cy + oy;
        if (ncy < 0 || ncy >= rows) continue;
        const cell = ncx + ncy * cols;
        const kEnd = li(G_cellStart, cell + 1);
        let k0 = li(W_cur, cell);
        while (k0 < kEnd && li(G_entries, k0) <= i) k0++;
        si(W_cur, cell, k0);
        if (!(k0 < kEnd)) continue;
        const cb = cell * 4;
        const cb0 = lf(W_cellBox, cb), cb1 = lf(W_cellBox, cb + 1), cb2 = lf(W_cellBox, cb + 2), cb3 = lf(W_cellBox, cb + 3);
        if (cb0 - iBox1 > gapBox || iBox0 - cb1 > gapBox) continue;
        if (cb2 - iBox3 > gapBox || iBox2 - cb3 > gapBox) continue;

        for (let k = k0; k < kEnd; k++) {
          const bk = k * 4;
          const bx0 = lf(W_box, bk), bx1 = lf(W_box, bk + 1), bx2 = lf(W_box, bk + 2), bx3 = lf(W_box, bk + 3);
          const gx1 = bx0 - iBox1, gx2 = iBox0 - bx1;
          if (gx1 > gapBox || gx2 > gapBox) continue;
          const gy1 = bx2 - iBox3, gy2 = iBox2 - bx3;
          if (gy1 > gapBox || gy2 > gapBox) continue;
          const j = li(G_entries, k);
          if (gx1 > gapMax || gx2 > gapMax || gy1 > gapMax || gy2 > gapMax) {
            const jn = li(NEXT, j);
            const x0 = X(j), x1 = X(jn), y0 = Y(j), y1 = Y(jn);
            if (min<f64>(x0, x1) - iBox1 > gapMax || iBox0 - max<f64>(x0, x1) > gapMax) continue;
            if (min<f64>(y0, y1) - iBox3 > gapMax || iBox2 - max<f64>(y0, y1) > gapMax) continue;
          }

          if (jnI >= 0 && jnI == li(JN, j)) continue;

          const chJ = li(CHAIN, j);
          if (chI == chJ) {
            const ctrlJ = li(CTRL, j);
            const d = abs<i32>(ctrlI - ctrlJ);
            if (min<i32>(d, lenI - d) <= 2) continue;
            if (hasRest) {
              const lo = ctrlI < ctrlJ ? i : j;
              const loop = ld(RLOOP, lo);
              if (loop >= SEAM_REST && loop - SEAM_REST < SHORT_CHAIN_FLOORS * sameChainRest) {
                const hi = ctrlI < ctrlJ ? j : i;
                const span = ld(RAT, hi) - ld(RAT, lo);
                const ahead = span - ld(RSEG, lo);
                const round = loop - span - ld(RSEG, hi);
                if (ahead < sameChainRest || round < sameChainRest) continue;
              }
            }
          }

          const j2 = li(NEXT, j);
          let p2x = X(j);
          let p2y = Y(j);
          let d2x = X(j2) - p2x;
          let d2y = Y(j2) - p2y;

          const rx = p1x - p2x;
          const ry = p1y - p2y;
          const a = segA;
          const e = d2x * d2x + d2y * d2y;
          const lim1 = gapMax * gapMax * a;
          const w0 = d1y * rx - d1x * ry;
          const w1 = w0 + (d1x * d2y - d1y * d2x);
          if (w0 * w0 > lim1 && w1 * w1 > lim1 && (w0 > 0) == (w1 > 0)) continue;
          const lim2 = gapMax * gapMax * e;
          const v0 = d2x * ry - d2y * rx;
          const v1 = v0 + (d2x * d1y - d2y * d1x);
          if (v0 * v0 > lim2 && v1 * v1 > lim2 && (v0 > 0) == (v1 > 0)) continue;

          const denom2 = d1x * d2y - d1y * d2x;
          let properU: f64 = -1;
          let properV: f64 = -1;
          let properDone = false;

          const lenProd = Math.sqrt(a * e);
          if (hasColl && cN * 4 < collCap) {
            properDone = true;
            if (abs<f64>(denom2) > 1e-12) {
              const u = (-rx * d2y + ry * d2x) / denom2;
              const v = (-rx * d1y + ry * d1x) / denom2;
              if (u > 0 && u < 1 && v > 0 && v < 1) {
                properU = u;
                properV = v;
              }
            }
            if (properU >= 0 && abs<f64>(denom2) > 0.25 * lenProd) {
              const ix = p1x + d1x * properU;
              const iy = p1y + d1y * properU;
              let nearRegistered = false;
              let atI = 0;
              let atJ = 0;
              let curl = false;
              if (chI == chJ) {
                const dc = abs<i32>(ctrlI - li(CTRL, j));
                curl = min<i32>(dc, lenI - dc) <= CURL_CTRL;
              }
              const qcx = Math.floor((ix - cgMinX) / CONTACT_CELL);
              const qcy = Math.floor((iy - cgMinY) / CONTACT_CELL);
              if (useContactGrid && isFinite<f64>(qcx) && isFinite<f64>(qcy)) {
                const cgColsF = <f64>cgCols, cgRowsF = <f64>cgRows;
                for (let gx = qcx - 2; gx <= qcx + 2 && !nearRegistered; gx++) {
                  if (gx < 0 || gx >= cgColsF) continue;
                  for (let gy = qcy - 2; gy <= qcy + 2 && !nearRegistered; gy++) {
                    if (gy < 0 || gy >= cgRowsF) continue;
                    const cell2 = <i32>(gx + gy * cgColsF);
                    const kE = li(CG_cellStart, cell2 + 1);
                    for (let k2 = li(CG_cellStart, cell2); k2 < kE; k2++) {
                      const cc = li(CG_entries, k2);
                      const ddx = ix - lf(CONT, cc * 2);
                      const ddy = iy - lf(CONT, cc * 2 + 1);
                      if (ddx * ddx + ddy * ddy < 0.64) {
                        const mi = atPass(cc, i);
                        const mj = atPass(cc, j);
                        atI |= mi;
                        atJ |= mj;
                        if (curl ? onePerPass(mi, mj) : atI != 0 && atJ != 0) {
                          nearRegistered = true;
                          break;
                        }
                      }
                    }
                  }
                }
              } else {
                for (let cc = 0; cc * 2 < contLen; cc++) {
                  const ddx = ix - contAt(cc * 2);
                  const ddy = iy - contAt(cc * 2 + 1);
                  if (ddx * ddx + ddy * ddy < 0.64) {
                    const mi = atPass(cc, i);
                    const mj = atPass(cc, j);
                    atI |= mi;
                    atJ |= mj;
                    if (curl ? onePerPass(mi, mj) : atI != 0 && atJ != 0) {
                      nearRegistered = true;
                      break;
                    }
                  }
                }
              }
              if (!nearRegistered) {
                const idx = cN * 4;
                sf(COLL, idx, <f64>i);
                sf(COLL, idx + 1, properU);
                sf(COLL, idx + 2, <f64>j);
                sf(COLL, idx + 3, properV);
                cN++;
              }
            }
          }

          const sinAngle = lenProd > 1e-12 ? abs<f64>(denom2) / lenProd : 1;
          const par = max<f64>(0, min<f64>(1, (0.8 - sinAngle) / 0.25));
          let llDone = false;
          if (!(par > 0)) {
            const za = Zr(i);
            const zb = Zr(j);
            const ez1 = Zr(i2) - za;
            const ez2 = Zr(j2) - zb;
            const wz0 = za - zb;
            const aa3 = d1x * d1x + d1y * d1y + ez1 * ez1;
            const ee3 = d2x * d2x + d2y * d2y + ez2 * ez2;
            const kx = d1y * ez2 - ez1 * d2y;
            const ky = ez1 * d2x - d1x * ez2;
            const kz = d1x * d2y - d1y * d2x;
            const kk = kx * kx + ky * ky + kz * kz;
            if (kk > 1e-6 * aa3 * ee3) {
              const wk = rx * kx + ry * ky + wz0 * kz;
              if (wk * wk > gapMaxSq * kk) continue;
            }
            llDone = true;
          }
          const f = d2x * rx + d2y * ry;
          const c = d1x * rx + d1y * ry;
          const b = d1x * d2x + d1y * d2y;
          const denom = a * e - b * b;
          let s: f64 = denom > 1e-12 ? (b * f - c * e) / denom : 0;
          s = max<f64>(0, min<f64>(1, s));
          let t: f64 = e > 1e-12 ? (b * s + f) / e : 0;
          t = max<f64>(0, min<f64>(1, t));
          if (t == 0 || t == 1) {
            s = max<f64>(0, min<f64>(1, a > 1e-12 ? (b * t - c) / a : 0));
          }
          const q1x = p1x + d1x * s;
          const q1y = p1y + d1y * s;
          const q2x = p2x + d2x * t;
          const q2y = p2y + d2y * t;
          const d2dPair = Math.sqrt((q1x - q2x) * (q1x - q2x) + (q1y - q2y) * (q1y - q2y));
          const d2d = d2dPair;
          if (par > 0 && d2d < minDist * par && d2d > 1e-9) {
            if (!properDone && abs<f64>(denom2) > 1e-12) {
              const u = (-rx * d2y + ry * d2x) / denom2;
              const v = (-rx * d1y + ry * d1x) / denom2;
              if (u > 0 && u < 1 && v > 0 && v < 1) properU = u;
            }
            const rendersAsCrossing = properU >= 0 && sinAngle > 0.25;
            if (!rendersAsCrossing) {
              let px = q1x - q2x;
              let py = q1y - q2y;
              let cover: f64 = 0;
              if (PCS != 0 && PCC != 0) {
                for (let ea = 0; ea < 2 && cover < 1; ea++) {
                  const sa = (ea == 0 ? i : i2) * PASS_COVER_SLOTS;
                  for (let eb = 2; eb < 4 && cover < 1; eb++) {
                    const sb = (eb == 2 ? j : j2) * PASS_COVER_SLOTS;
                    for (let u = 0; u < PASS_COVER_SLOTS; u++) {
                      const va = li(PCS, sa + u);
                      if (va < 0) break;
                      for (let v = 0; v < PASS_COVER_SLOTS; v++) {
                        const vb = li(PCS, sb + v);
                        if (vb < 0) break;
                        if ((va >> 1) == (vb >> 1) && (va & 1) != (vb & 1)) {
                          const cc = min<f64>(lf(PCC, sa + u), lf(PCC, sb + v));
                          if (cc > cover) cover = cc;
                        }
                      }
                    }
                  }
                }
              }
              if (JNID != 0 && JNCOV != 0 && cover < 1) {
                for (let ea = 0; ea < 2 && cover < 1; ea++) {
                  const sa = (ea == 0 ? i : i2) * 2;
                  for (let eb = 2; eb < 4 && cover < 1; eb++) {
                    const sb = (eb == 2 ? j : j2) * 2;
                    for (let u = 0; u < 2; u++) {
                      const va = li(JNID, sa + u);
                      if (va < 0) break;
                      for (let v = 0; v < 2; v++) {
                        const vb = li(JNID, sb + v);
                        if (vb < 0) break;
                        if (va == vb) {
                          const cc = min<f64>(lf(JNCOV, sa + u), lf(JNCOV, sb + v));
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
                const hardDef = max<f64>(0, renderWidth * scale - d2d);
                if (
                  violCap >= 0 &&
                  !(
                    ANCH != 0 &&
                    load<u8>(ANCH + <usize>i) == 1 &&
                    load<u8>(ANCH + <usize>i2) == 1 &&
                    load<u8>(ANCH + <usize>j) == 1 &&
                    load<u8>(ANCH + <usize>j2) == 1
                  ) &&
                  hardDef > VIOLATION_MIN_DEPTH &&
                  vN * 3 < violCap
                ) {
                  const o = vN++ * 3;
                  sf(VIOL, o, (q1x + q2x) / 2);
                  sf(VIOL, o + 1, (q1y + q2y) / 2);
                  sf(VIOL, o + 2, hardDef);
                }
                const push2 =
                  (min<f64>(hardDef, HARD_SNAP) * stiffness +
                    max<f64>(0, hardDef - HARD_SNAP) * RIDE_SOFT_STIFFNESS +
                    (target - d2d - hardDef) * RIDE_SOFT_STIFFNESS) *
                  0.5;
                px /= d2d;
                py /= d2d;
                addX(i, px * push2 * (1 - s));
                addY(i, py * push2 * (1 - s));
                addX(i2, px * push2 * s);
                addY(i2, py * push2 * s);
                subX(j, px * push2 * (1 - t));
                subY(j, py * push2 * (1 - t));
                subX(j2, px * push2 * t);
                subY(j2, py * push2 * t);
                afterPush(n, i, i2, j, j2, push2, movedLim);
                iBox0 = min<f64>(X(i), X(i2));
                iBox1 = max<f64>(X(i), X(i2));
                iBox2 = min<f64>(Y(i), Y(i2));
                iBox3 = max<f64>(Y(i), Y(i2));
                p1x = X(i);
                p1y = Y(i);
                d1x = X(i2) - p1x;
                d1y = Y(i2) - p1y;
                segA = d1x * d1x + d1y * d1y;
                p2x = X(j);
                p2y = Y(j);
                d2x = X(j2) - p2x;
                d2y = Y(j2) - p2y;
              }
            }
          }

          if (d2dPair >= minDist) continue;
          const a1x = p1x;
          const a1y = p1y;
          const a1z = Zr(i);
          const e1x = d1x;
          const e1y = d1y;
          const e1z = Zr(i2) - a1z;
          const a2x = p2x;
          const a2y = p2y;
          const a2z = Zr(j);
          const e2x = d2x;
          const e2y = d2y;
          const e2z = Zr(j2) - a2z;
          const wx = a1x - a2x;
          const wy = a1y - a2y;
          const wz = a1z - a2z;
          const a3 = e1x * e1x + e1y * e1y + e1z * e1z;
          const e3 = e2x * e2x + e2y * e2y + e2z * e2z;
          if (!llDone) {
            const cx3 = e1y * e2z - e1z * e2y;
            const cy3 = e1z * e2x - e1x * e2z;
            const cz3 = e1x * e2y - e1y * e2x;
            const cc3 = cx3 * cx3 + cy3 * cy3 + cz3 * cz3;
            if (cc3 > 1e-6 * a3 * e3) {
              const wc3 = wx * cx3 + wy * cy3 + wz * cz3;
              if (wc3 * wc3 > gapMaxSq * cc3) continue;
            }
          }
          const f3 = e2x * wx + e2y * wy + e2z * wz;
          const c3 = e1x * wx + e1y * wy + e1z * wz;
          const b3 = e1x * e2x + e1y * e2y + e1z * e2z;
          const den3 = a3 * e3 - b3 * b3;
          s = den3 > 1e-12 ? (b3 * f3 - c3 * e3) / den3 : 0;
          s = max<f64>(0, min<f64>(1, s));
          t = e3 > 1e-12 ? (b3 * s + f3) / e3 : 0;
          t = max<f64>(0, min<f64>(1, t));
          if (t == 0 || t == 1) {
            s = max<f64>(0, min<f64>(1, a3 > 1e-12 ? (b3 * t - c3) / a3 : 0));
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
            nz = li(CHAIN, i) <= li(CHAIN, j) ? 1 : -1;
          } else {
            nx /= dist;
            ny /= dist;
            nz /= dist;
          }

          const push = (minDist - dist) * stiffness * 0.5;
          addX(i, nx * push * (1 - s));
          addY(i, ny * push * (1 - s));
          addX(i2, nx * push * s);
          addY(i2, ny * push * s);
          subX(j, nx * push * (1 - t));
          subY(j, ny * push * (1 - t));
          subX(j2, nx * push * t);
          subY(j2, ny * push * t);
          addZ(i, nz * push * (1 - s));
          addZ(i2, nz * push * s);
          subZ(j, nz * push * (1 - t));
          subZ(j2, nz * push * t);
          afterPush(n, i, i2, j, j2, push, movedLim);
          iBox0 = min<f64>(X(i), X(i2));
          iBox1 = max<f64>(X(i), X(i2));
          iBox2 = min<f64>(Y(i), Y(i2));
          iBox3 = max<f64>(Y(i), Y(i2));
          p1x = X(i);
          p1y = Y(i);
          d1x = X(i2) - p1x;
          d1y = Y(i2) - p1y;
          segA = d1x * d1x + d1y * d1y;
        }
      }
    }
  }
  collN = cN;
  violN = vN;
}

// K1816: applyRepulsion (forces.ts), the same pairs in the same order and the same float ops. It shares the grid
// (cell = minDist) and the per-cell cursors with collide(); each call rebuilds and re-sets them, as the JS does.
// Reads P, Z, CHAIN, CTRL, CLEN, JN and KINK (0: no kinks).
export function repulse(n: i32, minDist: f64, stiffness: f64): void {
  const cellSize = minDist;
  if (!buildGrid(n, cellSize)) return;
  const cols = gCols, rows = gRows;
  const minX = gMinX, minY = gMinY;
  const cells = cols * rows;
  memory.copy(W_cur, G_cellStart, <usize>cells * 4);
  const minDist2 = minDist * minDist;
  const hasKink = KINK != 0;

  for (let i = 0; i < n; i++) {
    let pix = X(i);
    let piy = Y(i);
    let piz = Zr(i);
    const cxF = Math.floor((pix - minX) / cellSize);
    const cyF = Math.floor((piy - minY) / cellSize);
    // A NaN coordinate puts i in no cell: the JS walk reads undefined cells and does nothing.
    if (!(cxF == cxF && cyF == cyF)) continue;
    const cx = <i32>cxF, cy = <i32>cyF;
    const jnI = li(JN, i);
    const chI = li(CHAIN, i);
    const kinkI = hasKink ? li(KINK, i) : -1;
    const lenI = li(CLEN, i);
    const ctrlI = li(CTRL, i);

    for (let ox = -1; ox <= 1; ox++) {
      const ncx = cx + ox;
      if (ncx < 0 || ncx >= cols) continue;
      for (let oy = -1; oy <= 1; oy++) {
        const ncy = cy + oy;
        if (ncy < 0 || ncy >= rows) continue;
        const cell = ncx + ncy * cols;
        const kEnd = li(G_cellStart, cell + 1);
        let k0 = li(W_cur, cell);
        while (k0 < kEnd && li(G_entries, k0) <= i) k0++;
        si(W_cur, cell, k0);

        for (let k = k0; k < kEnd; k++) {
          const j = li(G_entries, k);
          const dx = X(j) - pix;
          const dy = Y(j) - piy;
          const dxy = dx * dx + dy * dy;
          if (dxy >= minDist2) continue;
          if (jnI >= 0 && jnI == li(JN, j)) continue;
          if (chI == li(CHAIN, j)) {
            if (kinkI >= 0 && kinkI == li(KINK, j)) continue;
            const d = abs<i32>(ctrlI - li(CTRL, j));
            if (min<i32>(d, lenI - d) <= 6) continue;
          }

          const dz = Zr(j) - piz;
          const distSq = dxy + dz * dz;
          if (distSq >= minDist2 || distSq < 1e-9) continue;

          const dist = Math.sqrt(distSq);
          const push = ((minDist - dist) / dist) * stiffness * 0.5;
          subX(i, dx * push);
          subY(i, dy * push);
          addX(j, dx * push);
          addY(j, dy * push);
          subZ(i, dz * push);
          addZ(j, dz * push);
          pix = X(i);
          piy = Y(i);
          piz = Zr(i);
        }
      }
    }
  }
}

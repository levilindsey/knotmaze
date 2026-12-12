// Layer 3 forces, applied as position-based (Jakobsen-style) constraint
// relaxation over Verlet particles.

export interface DistanceConstraint {
  a: number; // Particle index.
  b: number;
  rest: number;
  stiffness: number; // [0, 1] correction fraction per iteration.
  pullOnly?: boolean; // Only act when current < rest (used for bending).
}


const EPSILON = 1e-9;

// Zero-allocation uniform-grid broadphase scratch, shared by collision
// and repulsion (their calls never interleave; each call rebuilds).
// Replaces a per-call Map<number, number[]> whose allocation and lookup
// overhead dominated the interaction profile: applySegmentCollision was
// 73% of ALL CPU mid-drag at fat params, rebuilding the Map hash 4x per
// substep. Counting sort fills cells in ascending particle order, so
// pair iteration order matches the old Map-push order exactly.
const grid = {
  cellStart: new Int32Array(0), // cells + 1 prefix sums.
  cellCursor: new Int32Array(0),
  entries: new Int32Array(0), // Particle indices, cell-contiguous.
  // Particle -> cell, cached between buildGrid's count and fill passes. Float64
  // so a non-finite position's NaN cell survives the round trip (an Int32 store
  // would turn it into cell 0 and admit the particle the plain walk leaves out).
  cellOfP: new Float64Array(0),
  cols: 0,
  rows: 0,
  minX: 0,
  minY: 0,
};

// K1643 s8: applySegmentCollision's candidate-walk scratch, grown and never shrunk. Each grid entry k carries
// the bounding box of its particle's segment (s -> next[s]) as [minX, maxX, minY, maxY], and each cell the
// union of its entries' boxes (a cell's union only grows), so the AABB reject reads them in place of four
// positions and can drop a whole cell at once. The stored values are Math.min / Math.max of float32 positions,
// so a Float32Array holds them exactly (NaN included). K1643 s9: a stored box is no longer refreshed after
// every push; it stays within the walk's box SLACK of its segment's current box (see afterPush), and the
// rejects widen their gap by that slack.
const walk = {
  box: new Float32Array(0),
  cellBox: new Float32Array(0),
  cur: new Int32Array(0), // Per cell: its first entry not yet passed by i (entries ascend within a cell).
  kOf: new Int32Array(0), // Particle -> its grid entry; -1 when the grid left it out (non-finite).
  cellOf: new Int32Array(0), // Particle -> its grid cell.
  // Particle -> half a bound on how far (per axis) it has moved since its segments' boxes were stored.
  moved: new Float64Array(0),
  prevStart: new Int32Array(0), // Segments ending at a particle (next[s] = p, s != p), CSR, built on the
  prevList: new Int32Array(0), // first refresh of a pass.
  prevReady: false,
  rcur: new Int32Array(0), // K1643 s9: applyRepulsion's per-cell cursors (its own grid).
};

// K1643 s9: the walk's box slack, as a fraction of minDist. Any value is exact (a wider gap only rejects
// less); this one trades box refreshes against box rejects.
const BOX_SLACK = 0.1;

// Re-read the box of segment s (start particle s) from current positions and grow its cell's union.
function refreshSegBox(positions: Float32Array, next: Int32Array, s: number): void {
  const k = walk.kOf[s];
  if (k < 0) return;
  const s2 = next[s];
  const x0 = positions[s * 2], x1 = positions[s2 * 2], y0 = positions[s * 2 + 1], y1 = positions[s2 * 2 + 1];
  const mnx = Math.min(x0, x1), mxx = Math.max(x0, x1), mny = Math.min(y0, y1), mxy = Math.max(y0, y1);
  const box = walk.box, cellBox = walk.cellBox;
  const b = k * 4;
  box[b] = mnx;
  box[b + 1] = mxx;
  box[b + 2] = mny;
  box[b + 3] = mxy;
  const c = walk.cellOf[s] * 4;
  cellBox[c] = Math.min(cellBox[c], mnx);
  cellBox[c + 1] = Math.max(cellBox[c + 1], mxx);
  cellBox[c + 2] = Math.min(cellBox[c + 2], mny);
  cellBox[c + 3] = Math.max(cellBox[c + 3], mxy);
}

// After the pair (i, j) pushed i, i2, j and j2 by `push` (each endpoint's share is |n| <= 1 times its weight
// <= 1 times push on an axis, and the float32 store moves a coordinate by at most twice what it adds:
// |fl(x + d) - x| <= |d| as x is a float32 candidate): add |push| to each endpoint's `moved`. An endpoint whose
// `moved` passes `lim` (under half the slack) gets every segment through it that the walk can still read (start
// above i: a segment s <= i is never a j again) refreshed from current positions, and its `moved` zeroed. So a
// stored box is within the slack of its segment's current box: an endpoint's motion since its segment was
// stored is at most its motion since its own last zeroing (a later zeroing would have stored the segment).
// NaN never passes `moved <= lim`, so a non-finite push refreshes at once.
function afterPush(
  positions: Float32Array, next: Int32Array, particleCount: number,
  i: number, i2: number, j: number, j2: number, push: number, lim: number
): void {
  const moved = walk.moved;
  const m = Math.abs(push);
  let a = moved[i] + m;
  moved[i] = a;
  if (!(a <= lim)) settleBoxes(positions, next, particleCount, i, i);
  a = moved[i2] + m;
  moved[i2] = a;
  if (!(a <= lim)) settleBoxes(positions, next, particleCount, i2, i);
  a = moved[j] + m;
  moved[j] = a;
  if (!(a <= lim)) settleBoxes(positions, next, particleCount, j, i);
  a = moved[j2] + m;
  moved[j2] = a;
  if (!(a <= lim)) settleBoxes(positions, next, particleCount, j2, i);
}

// Refresh the readable segments through particle p (its own, and those ending at it) and zero its `moved`.
function settleBoxes(positions: Float32Array, next: Int32Array, particleCount: number, p: number, i: number): void {
  if (!walk.prevReady) {
    buildPrev(next, particleCount);
    walk.prevReady = true;
  }
  if (p > i) refreshSegBox(positions, next, p);
  const ps = walk.prevStart, pl = walk.prevList;
  for (let q = ps[p], qEnd = ps[p + 1]; q < qEnd; q++) {
    const s = pl[q];
    if (s > i) refreshSegBox(positions, next, s);
  }
  walk.moved[p] = 0;
}

function buildPrev(next: Int32Array, particleCount: number): void {
  if (walk.prevStart.length < particleCount + 1) {
    walk.prevStart = new Int32Array(particleCount + 1);
    walk.prevList = new Int32Array(particleCount);
  }
  const ps = walk.prevStart, pl = walk.prevList;
  ps.fill(0, 0, particleCount + 1);
  for (let s = 0; s < particleCount; s++) {
    const t = next[s];
    if (t !== s) ps[t]++;
  }
  for (let t = 1; t < particleCount; t++) ps[t] += ps[t - 1];
  ps[particleCount] = particleCount > 0 ? ps[particleCount - 1] : 0;
  for (let s = particleCount - 1; s >= 0; s--) {
    const t = next[s];
    if (t !== s) pl[--ps[t]] = s;
  }
}

// Build the grid over current positions. Returns false when the state is
// non-finite or absurdly spread - those frames skip the force pass (the
// main-loop watchdog owns non-finite states; a NaN previously collapsed
// the Map into one bucket and hard-hung the tab at O(9*N^2)).
function buildGrid(
  positions: Float32Array,
  particleCount: number,
  cellSize: number
): boolean {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < particleCount; i++) {
    const x = positions[i * 2];
    const y = positions[i * 2 + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!(minX <= maxX && minY <= maxY)) return false;
  const cols = Math.floor((maxX - minX) / cellSize) + 1;
  const rows = Math.floor((maxY - minY) / cellSize) + 1;
  const cells = cols * rows;
  if (!(cells > 0) || cells > 1 << 20) return false;
  grid.cols = cols;
  grid.rows = rows;
  grid.minX = minX;
  grid.minY = minY;
  if (grid.cellStart.length < cells + 1) {
    const cap = Math.ceil((cells + 1) * 1.5);
    grid.cellStart = new Int32Array(cap);
    grid.cellCursor = new Int32Array(cap);
  }
  if (grid.entries.length < particleCount) {
    grid.entries = new Int32Array(particleCount);
  }
  if (grid.cellOfP.length < particleCount) {
    grid.cellOfP = new Float64Array(particleCount);
  }
  grid.cellStart.fill(0, 0, cells + 1);
  for (let i = 0; i < particleCount; i++) {
    const c =
      Math.floor((positions[i * 2] - minX) / cellSize) +
      Math.floor((positions[i * 2 + 1] - minY) / cellSize) * cols;
    grid.cellOfP[i] = c;
    grid.cellStart[c + 1]++;
  }
  for (let c = 0; c < cells; c++) {
    grid.cellStart[c + 1] += grid.cellStart[c];
    grid.cellCursor[c] = grid.cellStart[c];
  }
  for (let i = 0; i < particleCount; i++) {
    const c = grid.cellOfP[i];
    grid.entries[grid.cellCursor[c]++] = i;
  }
  return true;
}

// K1704: the emergent collector's registered-contact dedup lookup. The
// linear scan it replaces tests every registered contact for every
// transversal intersection (about 67k tests a pass on link A); this grid
// (cell = the 0.8 dedup radius) finds the same boolean: cell assignment is
// monotone, and two points within one cell width land at most 2 cells
// apart, so the 5x5 search covers every contact the distance test could
// accept. Non-finite contacts are left out (their distance test is false
// anyway); an absurd spread falls back to the scan.
const CONTACT_CELL = 0.8;
const contactGrid = {
  cellStart: new Int32Array(0),
  cellCursor: new Int32Array(0),
  entries: new Int32Array(0), // Contact indices, cell-contiguous.
  cols: 0,
  rows: 0,
  minX: 0,
  minY: 0,
};

function buildContactGrid(contacts: Float32Array): boolean {
  const n = contacts.length >> 1;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let finite = 0;
  for (let cc = 0; cc < n; cc++) {
    const x = contacts[cc * 2];
    const y = contacts[cc * 2 + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    finite++;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (finite === 0) return false;
  const cols = Math.floor((maxX - minX) / CONTACT_CELL) + 1;
  const rows = Math.floor((maxY - minY) / CONTACT_CELL) + 1;
  const cells = cols * rows;
  if (!(cells > 0) || cells > 1 << 20) return false;
  contactGrid.cols = cols;
  contactGrid.rows = rows;
  contactGrid.minX = minX;
  contactGrid.minY = minY;
  if (contactGrid.cellStart.length < cells + 1) {
    const cap = Math.ceil((cells + 1) * 1.5);
    contactGrid.cellStart = new Int32Array(cap);
    contactGrid.cellCursor = new Int32Array(cap);
  }
  if (contactGrid.entries.length < finite) {
    contactGrid.entries = new Int32Array(finite);
  }
  const { cellStart, cellCursor, entries } = contactGrid;
  cellStart.fill(0, 0, cells + 1);
  for (let cc = 0; cc < n; cc++) {
    const x = contacts[cc * 2];
    const y = contacts[cc * 2 + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const c =
      Math.floor((x - minX) / CONTACT_CELL) +
      Math.floor((y - minY) / CONTACT_CELL) * cols;
    cellStart[c + 1]++;
  }
  for (let c = 0; c < cells; c++) {
    cellStart[c + 1] += cellStart[c];
    cellCursor[c] = cellStart[c];
  }
  for (let cc = 0; cc < n; cc++) {
    const x = contacts[cc * 2];
    const y = contacts[cc * 2 + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const c =
      Math.floor((x - minX) / CONTACT_CELL) +
      Math.floor((y - minY) / CONTACT_CELL) * cols;
    entries[cellCursor[c]++] = cc;
  }
  return true;
}

// restScale/stiffnessScale let the caller animate targets over time (the
// settle ramp) without rebuilding constraint lists.
export function applyDistanceConstraints(
  positions: Float32Array,
  constraints: DistanceConstraint[],
  restScale = 1,
  stiffnessScale = 1
): void {
  for (const c of constraints) {
    const rest = c.rest * restScale;
    const ax = positions[c.a * 2];
    const ay = positions[c.a * 2 + 1];
    const bx = positions[c.b * 2];
    const by = positions[c.b * 2 + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < EPSILON) continue;
    if (c.pullOnly && dist >= rest) continue;

    const correction =
      ((dist - rest) / dist) * c.stiffness * stiffnessScale * 0.5;
    positions[c.a * 2] = ax + dx * correction;
    positions[c.a * 2 + 1] = ay + dy * correction;
    positions[c.b * 2] = bx - dx * correction;
    positions[c.b * 2 + 1] = by - dy * correction;
  }
}


// Hard capsule collision between thread segments in TRUE 3D: z is a
// real simulated per-particle coordinate (see ParticleSystem.zPos - the
// crossing diagram supplies soft z TARGETS, over passes up / under
// passes down). Collision is UNCONDITIONAL: no zones, no exemptions, no
// falloff shapes - two capsules may never come within minDist in 3D, at
// any thread width. Where the 2D layout squeezes two threads together
// they resolve by separating in z (one goes over), which is renderable
// by definition: that is just a crossing. Every "exemption" mechanism
// this replaced (circular lens, derived depth field with quartic
// falloff, zone gating) eventually leaked - an exempt region is a hole,
// and holes admit bugs. The xy components of a correction go to the xy
// state, the z component to zPos.
export interface SegmentTopology {
  next: Int32Array; // Particle -> next particle along its chain.
  chainOf: Int32Array; // Particle -> chain index.
  ctrlOf: Int32Array; // Particle -> control index within its chain.
  chainLen: Int32Array; // Particle -> its chain's length.
  // Particle -> maze junction id (-1 = none). Two particles sharing a
  // non-negative id are arms of the same degree-3+ merge and legitimately
  // meet there, so collision/repulsion skip the pair (like same-chain
  // neighbors). All -1 in knot mode -> no effect.
  junctionOf: Int32Array;
  // Particle -> kink loop id (-1 = none), refreshed each substep; absent
  // when the scene has no kinks. Two particles of the SAME kink loop are
  // spaced by the eye-pressure pass (ParticleSystem.applyKinkEyePressure),
  // so applyRepulsion skips the pair.
  kinkOf?: Int32Array;
  // K1709: lattice rest material along each chain, for the same-chain gate
  // in applySegmentCollision (absent = no gate). Particle -> rest arc from
  // its chain's slot 0 (restAt), the rest of its own segment (restSeg; 0 at
  // an open chain's terminal point), and its chain's whole loop (restLoop).
  // An open chain's missing seam segment counts SEAM_REST, so no rest path
  // runs through it. sameChainRest, refreshed each substep, is the rest
  // material a same-chain pair needs between its near ends to be policed:
  // collisionDist / restScale.
  restAt?: Float64Array;
  restSeg?: Float64Array;
  restLoop?: Float64Array;
  sameChainRest?: number;
  // K1709 s3: each registered crossing's two passes, written beside its
  // contact point each substep: over chain, over ctrl, under chain, under
  // ctrl, over clamp lag, under clamp lag (6 per crossing). The emergent
  // collector reads it to tell the registered threads' own intersections
  // near a contact from a crossing of some other part of a thread there
  // (absent: any proper intersection near a contact counts as registered).
  contactPass?: Float32Array;
}

// K1709 s3: how far (ctrl) a segment may sit from a registered pass and
// still be that pass's thread at the crossing. A pass rides within its
// clamp lag of the true intersection (torn ones measured at 1.27), so 3
// covers it with room. K1709 s3b: each pass's reach adds its own clamp
// lag (contactPass): a kink's under pass that the eye ratchet holds back
// lagged 3.05 (`?1q2w3e.J&tw=.64` X356), and its own row read as foreign.
export const CONTACT_OWN_CTRL = 3;

// K1709 s3: which of registered crossing cc's passes segment p (p -> next)
// is at - on the pass's chain, within CONTACT_OWN_CTRL plus that pass's
// clamp lag: bit 1 the over pass, bit 2 the under (3 when no contactPass:
// the radius alone).
//
// The emergent collector drops a proper intersection within 0.8 of
// registered contacts only when the registered threads there make it:
// both its segments at passes of those crossings (torn passes that swapped
// partners included) - except a CURL, two segments of one chain at most
// CURL_CTRL apart, which only its own crossing (a registered kink: one
// segment at each pass) makes. The radius alone used to drop every
// crossing near a contact: a curl beside one (?31&gs=6 c0:105-109,
// ?19&gs=6 c0:54-57, each arm by a pass of a different crossing or none)
// went in and out of the collector at that radius, its cover with it, and
// the floor between the curl's converging arms switched on and off at full
// authority, a pump that never slept. Now it is an emergent crossing like
// any other.
function atPass(
  cp: Float32Array | undefined,
  cc: number,
  topology: SegmentTopology,
  p: number
): number {
  if (cp === undefined || cc * 6 + 5 >= cp.length) return 3;
  const ch = topology.chainOf[p];
  const len = topology.chainLen[p];
  const at = topology.ctrlOf[p] + 0.5;
  const o = cc * 6;
  let mask = 0;
  for (let k = 0; k < 2; k++) {
    if (ch !== cp[o + k * 2]) continue;
    const d = Math.abs(at - cp[o + k * 2 + 1]);
    if (Math.min(d, len - d) <= CONTACT_OWN_CTRL + cp[o + 4 + k]) mask |= 1 << k;
  }
  return mask;
}

// K1709 s3: a same-chain intersection of segments at most this many ctrl
// apart is a CURL, one stretch of thread crossing itself (atPass): two
// segments that close can both sit within CONTACT_OWN_CTRL of passes of
// that one stretch without being two registered threads.
const CURL_CTRL = 2 * CONTACT_OWN_CTRL;

// K1709 s3: one segment at each pass of one crossing (atPass masks).
function onePerPass(mi: number, mj: number): boolean {
  return ((mi & 1) !== 0 && (mj & 2) !== 0) || ((mi & 2) !== 0 && (mj & 1) !== 0);
}

// K1709: the rest an open chain's missing seam segment counts in
// SegmentTopology.restAt / restLoop - far beyond any collision distance.
export const SEAM_REST = 1e6;

// K1709: an open chain is SHORT, and its under-floor same-chain pairs go
// unpoliced, when its whole rest is under this many sameChainRest floors.
// Measured: the chains that pump on master sit at 5.1-5.7 floors (?14's
// bridge, ?11 R3.5 F50's stub); the long chain whose tip pumped when
// skipped (?27) at 64.
export const SHORT_CHAIN_FLOORS = 8;

// Emergent crossing collector: segment pairs that PROPERLY INTERSECT are
// threads that tunneled through each other - real visual crossings with no
// graph entry. Rows of [segA, paramA, segB, paramB].
export interface EmergentCollector {
  data: Float32Array;
  n: number;
}

// Slots per particle in PassCover. K1709 s3: 4 overflowed in a tangle
// (?31&gs=6 after a drag: c0:106 sat in the windows of five crossings, two
// of them one curl met at a vertex and found by both its segments), and the
// window that missed a slot depended on the emergent rows' order, which
// changes as rows come and go: the pair's cover went on and off with it,
// the floor too. 8 holds every window measured; a full particle still
// drops the rest.
export const PASS_COVER_SLOTS = 8;

// Per-particle registered-crossing membership, for the 2D anti-riding
// floor: PASS_COVER_SLOTS slots per particle, each `crossing * 2 + side` (-1 empty) with
// a coverage weight in `cov` (1 at the pass, fading with ctrl distance).
// A segment PAIR is "covered" when one endpoint sits on a crossing's over
// pass and the other on the SAME crossing's under pass - the pair is then
// inside that crossing's rendered neighborhood (the erase gap), where 2D
// closeness at any angle has a rendering. Pair-aware by construction: a
// third thread near the crossing shares no membership and gets no relief
// (the P3.24 sink lesson).
export interface PassCover {
  slot: Int32Array;
  cov: Float32Array;
}

// JUNCTION COVER (fabric mode): a segment pair is covered when its two
// sides sit near arms of the SAME fused junction. A tucked bridge arm
// hugs its host for ~2 ctrl past the merge, and the joinery (tuck +
// fillets + seal discs) RENDERS that overlap as a joint - so the 2D
// renderability floor must not demand separation there (the measured
// standing riders that blocked fabric sleep permanently; the hard
// junctionOf skip reaches only +/-1 ctrl and is single-slot, so short
// bridges leaked). Static per-particle marks, TWO slots each (a
// 3-particle bridge sits inside BOTH of its junctions' neighborhoods),
// graded 1 -> 0 away from the merge. Pair-aware like PassCover; the
// unconditional 3D capsule still governs. Empty in knot mode.
export interface JunctionCover {
  id: Int32Array; // particle*2 + slot -> junction id (-1 = empty).
  cov: Float32Array; // Matching cover weight.
}

// The anti-riding floor above the ribbon-width line is COSMETIC margin
// (COLLISION_MARGIN headroom, not renderability). Correct it gently:
// a full-stiffness fight over margin against a packed weave that has no
// room to give was a measured limit-cycle pump (standing 3e-2 pushes at
// pairs pinned at 90% of the floor - the knot could never sleep).
const RIDE_SOFT_STIFFNESS = 0.15;
// TWO-TIER hard zone: full authority for the first HARD_SNAP of
// deficit, gentle (RIDE_SOFT_STIFFNESS) beyond. Both single-tier laws
// failed measurably: a flat cap (1.2e-2) lost the tug-of-war against
// bd 1.75 bending at hairpin tips - the equilibrium parked 10-15%
// below width and rendered as a lengthwise merge seam (user repro) -
// while unbounded authority rang for 90+ sim-s on violent wounds
// whose overlap the slack-0 geometry cannot undo quickly. HARD_SNAP
// must exceed the largest per-substep deficit an opposing constraint
// can re-create (bending at bd 1.75 re-pulls ~2.4e-2/substep) so
// standing tug-of-wars are WON and held at width; deep merges beyond
// it grind at the bounded rate that measurably converges (~sim+49 on
// the harshest headless wound). A violation-driven local weld release
// was also tried and REJECTED: it fed the loud attractor (5 min of
// mv 1e-1 - 3e-1, pending violations never draining).
const HARD_SNAP = 0.04;

// Standing hard-zone violations of the anti-riding floor, reported to
// the caller: [x, y, depth] rows, filled during the pass that the
// caller designates (the last final-authority sweep - substep-end
// truth). Deeper than a Gauss-Seidel crumb only.
export interface ViolationList {
  data: Float32Array;
  n: number;
}
const VIOLATION_MIN_DEPTH = 0.03;

export function applySegmentCollision(
  positions: Float32Array,
  zPos: Float32Array,
  particleCount: number,
  topology: SegmentTopology,
  minDist: number,
  // Ribbon width: the true 2D renderability line for the riding floor.
  renderWidth: number,
  stiffness: number,
  // Registered crossing contact points [x, y] - collector dedup only.
  contacts: Float32Array,
  passCover: PassCover | undefined,
  collector?: EmergentCollector,
  violations?: ViolationList,
  jnCover?: JunctionCover,
  // K115: particles pinned at authored positions (text strands). A pair
  // whose four endpoints are all pinned can never be separated, so its
  // standing deficit is authored geometry, not work pending: it is not
  // recorded as a violation (it would hold the sleep gate awake forever).
  anchored?: Uint8Array
): void {
  const cellSize = Math.max(1, minDist * 2);
  if (!buildGrid(positions, particleCount, cellSize)) return;
  const { next, chainOf, ctrlOf, chainLen, junctionOf, restAt, restSeg, restLoop, contactPass } = topology;
  const sameChainRest = topology.sameChainRest ?? 0;
  const { cols, rows, minX, minY, entries, cellStart } = grid;

  // K1643 s8: the walk's per-entry segment boxes, per-cell unions and cursors (see `walk`). The pairs that
  // reach the solve, and their order, are exactly those of the plain walk (i ascending; ox, then oy; ascending
  // j > i within a cell): every test below only rejects, and each reject is one the plain walk's AABB test
  // would make on the same current positions (a union's gap is never larger than a member's).
  const cells = cols * rows;
  if (walk.kOf.length < particleCount) {
    walk.kOf = new Int32Array(particleCount);
    walk.cellOf = new Int32Array(particleCount);
    walk.box = new Float32Array(particleCount * 4);
    walk.moved = new Float64Array(particleCount);
  }
  if (walk.cur.length < cells) {
    const cap = Math.ceil(cells * 1.5);
    walk.cur = new Int32Array(cap);
    walk.cellBox = new Float32Array(cap * 4);
  }
  const { box, cellBox, cur, kOf, cellOf } = walk;
  kOf.fill(-1, 0, particleCount);
  walk.moved.fill(0, 0, particleCount);
  for (let c = 0; c < cells; c++) {
    const k0 = cellStart[c];
    const k1 = cellStart[c + 1];
    cur[c] = k0;
    if (k0 === k1) continue;
    let cx0 = 0, cx1 = 0, cy0 = 0, cy1 = 0;
    for (let k = k0; k < k1; k++) {
      const s = entries[k];
      const s2 = next[s];
      const x0 = positions[s * 2], x1 = positions[s2 * 2], y0 = positions[s * 2 + 1], y1 = positions[s2 * 2 + 1];
      const mnx = Math.min(x0, x1), mxx = Math.max(x0, x1), mny = Math.min(y0, y1), mxy = Math.max(y0, y1);
      const b = k * 4;
      box[b] = mnx;
      box[b + 1] = mxx;
      box[b + 2] = mny;
      box[b + 3] = mxy;
      kOf[s] = k;
      cellOf[s] = c;
      if (k === k0) {
        cx0 = mnx; cx1 = mxx; cy0 = mny; cy1 = mxy;
      } else {
        cx0 = Math.min(cx0, mnx); cx1 = Math.max(cx1, mxx); cy0 = Math.min(cy0, mny); cy1 = Math.max(cy1, mxy);
      }
    }
    const cb = c * 4;
    cellBox[cb] = cx0;
    cellBox[cb + 1] = cx1;
    cellBox[cb + 2] = cy0;
    cellBox[cb + 3] = cy1;
  }
  walk.prevReady = false;
  // K1704: the collector's dedup lookup, built once a pass (collector calls only).
  const useContactGrid = collector !== undefined && buildContactGrid(contacts);
  // The plain walk's reject threshold, the same double.
  const gapMax = minDist + 1e-6;
  const gapMaxSq = gapMax * gapMax;
  // K1643 s9: the stored boxes' reject threshold. A current box lies within `slack` of its stored box on every
  // side, so a stored gap over gapMax + slack is a current gap over gapMax; `movedLim` keeps every endpoint's
  // motion since its box was stored (at most 2 moved, plus rounding) under that slack.
  const slack = minDist * BOX_SLACK;
  const gapBox = gapMax + slack;
  const movedLim = slack * 0.49;
  // K1704: the cover tables, read once a pass instead of once a floor-tested pair.
  const pcSlot = passCover?.slot;
  const pcCov = passCover?.cov;
  const jnId = jnCover?.id;
  const jnCov = jnCover?.cov;

  for (let i = 0; i < particleCount; i++) {
    const cx = Math.floor((positions[i * 2] - minX) / cellSize);
    const cy = Math.floor((positions[i * 2 + 1] - minY) / cellSize);
    const i2 = next[i];
    // i's segment box from current positions; re-read after any push (one may move i or i2).
    let iBox0 = Math.min(positions[i * 2], positions[i2 * 2]);
    let iBox1 = Math.max(positions[i * 2], positions[i2 * 2]);
    let iBox2 = Math.min(positions[i * 2 + 1], positions[i2 * 2 + 1]);
    let iBox3 = Math.max(positions[i * 2 + 1], positions[i2 * 2 + 1]);
    // K1704: i's segment, cached across its candidate pairs; refreshed wherever
    // a push below rewrites an endpoint, so it always holds a fresh read's values.
    let p1x = positions[i * 2];
    let p1y = positions[i * 2 + 1];
    let d1x = positions[i2 * 2] - p1x;
    let d1y = positions[i2 * 2 + 1] - p1y;
    let segA = d1x * d1x + d1y * d1y;
    const jnI = junctionOf[i];
    const chI = chainOf[i];
    const lenI = chainLen[i];
    const ctrlI = ctrlOf[i];

    for (let ox = -1; ox <= 1; ox++) {
      const ncx = cx + ox;
      if (ncx < 0 || ncx >= cols) continue;
      for (let oy = -1; oy <= 1; oy++) {
        const ncy = cy + oy;
        if (ncy < 0 || ncy >= rows) continue;
        const cell = ncx + ncy * cols;
        const kEnd = cellStart[cell + 1];
        // Skip the entries j <= i for good: i only grows.
        let k0 = cur[cell];
        while (k0 < kEnd && entries[k0] <= i) k0++;
        cur[cell] = k0;
        if (!(k0 < kEnd)) continue;
        const cb = cell * 4;
        const cb0 = cellBox[cb], cb1 = cellBox[cb + 1], cb2 = cellBox[cb + 2], cb3 = cellBox[cb + 3];
        if (cb0 - iBox1 > gapBox || iBox0 - cb1 > gapBox) continue;
        if (cb2 - iBox3 > gapBox || iBox2 - cb3 > gapBox) continue;

        for (let k = k0, bk = k0 * 4; k < kEnd; k++, bk += 4) {
          // K1643: exact AABB reject. Every effect below needs the closest distance under minDist (a proper
          // intersection is distance 0), and an axis gap is a lower bound on it; the 1e-6 slack covers rounding,
          // and since s9 `slack` covers the stored box's age (gapBox).
          // (The same test as max(a, b) > g: when one term is NaN, the other is NaN or -Infinity.)
          // K1704: the stored box and its axis gaps are read once per candidate (bk walks with k);
          // the gapMax test below reuses the same gap values.
          const bx0 = box[bk], bx1 = box[bk + 1], bx2 = box[bk + 2], bx3 = box[bk + 3];
          const gx1 = bx0 - iBox1, gx2 = iBox0 - bx1;
          if (gx1 > gapBox || gx2 > gapBox) continue;
          const gy1 = bx2 - iBox3, gy2 = iBox2 - bx3;
          if (gy1 > gapBox || gy2 > gapBox) continue;
          const j = entries[k];
          if (gx1 > gapMax || gx2 > gapMax || gy1 > gapMax || gy2 > gapMax) {
            // In the slack band: the stored box may be stale, so test the current one (the s8 reject).
            const jn = next[j];
            const x0 = positions[j * 2], x1 = positions[jn * 2], y0 = positions[j * 2 + 1], y1 = positions[jn * 2 + 1];
            if (Math.min(x0, x1) - iBox1 > gapMax || iBox0 - Math.max(x0, x1) > gapMax) continue;
            if (Math.min(y0, y1) - iBox3 > gapMax || iBox2 - Math.max(y0, y1) > gapMax) continue;
          }

          // Arms of the same merge junction meet there legitimately.
          if (jnI >= 0 && jnI === junctionOf[j]) continue;

          // Skip immediate same-chain neighbors (they legitimately
          // connect and overlap at shared endpoints). Only 2: farther
          // same-chain pairs are policed like any other - this is what
          // keeps kink loops and hairpin tips from collapsing flat.
          if (chI === chainOf[j]) {
            const ctrlJ = ctrlOf[j];
            const d = Math.abs(ctrlI - ctrlJ);
            if (Math.min(d, lenI - d) <= 2) continue;
            // K1709: on a SHORT open chain (whole rest under
            // SHORT_CHAIN_FLOORS floors), skip a farther pair whose rest
            // material between near ends is under the floor. Such a pair
            // cannot stand a collision distance apart without stretching
            // the run between, and a short chain has no material to lend:
            // the stretch fights the springs and the junction holding it,
            // awake forever (the ?14 bridge, the ?11 R3.5 F50 stub). A long
            // chain keeps the policing: it spreads the stretch and sleeps,
            // and skipping its tight bends let a tip by a fused junction
            // fold into a pump (?27, K1709 stage 2).
            if (restAt !== undefined && restSeg !== undefined && restLoop !== undefined) {
              const lo = ctrlI < ctrlJ ? i : j;
              const loop = restLoop[lo];
              if (loop >= SEAM_REST && loop - SEAM_REST < SHORT_CHAIN_FLOORS * sameChainRest) {
                const hi = ctrlI < ctrlJ ? j : i;
                const span = restAt[hi] - restAt[lo];
                const ahead = span - restSeg[lo];
                const round = loop - span - restSeg[hi];
                if (ahead < sameChainRest || round < sameChainRest) continue;
              }
            }
          }

          // Closest points between segment (i -> next[i]) and
          // (j -> next[j]).
          const j2 = next[j];
          let p2x = positions[j * 2];
          let p2y = positions[j * 2 + 1];
          let d2x = positions[j2 * 2] - p2x;
          let d2y = positions[j2 * 2 + 1] - p2y;

          const rx = p1x - p2x;
          const ry = p1y - p2y;
          const a = segA;
          const e = d2x * d2x + d2y * d2y;
          // K1643 s8: exact separating-line reject, the AABB reject's oblique twin. When both ends of one segment
          // lie on one side of the other's line, farther than gapMax from it, every point of the two segments is
          // farther apart than that, so d2dPair below (the distance between two points of them) is at least
          // minDist and the pair does nothing. Squared against gapMax^2 |d|^2 (no sqrt); NaN never rejects.
          const lim1 = gapMax * gapMax * a;
          const w0 = d1y * rx - d1x * ry; // (p2 - p1) . (-d1y, d1x)
          const w1 = w0 + (d1x * d2y - d1y * d2x); // (p2 + d2 - p1) . (-d1y, d1x)
          if (w0 * w0 > lim1 && w1 * w1 > lim1 && (w0 > 0) === (w1 > 0)) continue;
          const lim2 = gapMax * gapMax * e;
          const v0 = d2x * ry - d2y * rx; // (p1 - p2) . (-d2y, d2x)
          const v1 = v0 + (d2x * d1y - d2y * d1x); // (p1 + d1 - p2) . (-d2y, d2x)
          if (v0 * v0 > lim2 && v1 * v1 > lim2 && (v0 > 0) === (v1 > 0)) continue;

          // Proper segment-segment intersection test, shared by the
          // emergent collector and the registered-crossing exemption.
          // K1773: its two divisions run only where its answer is read (a
          // collector pass; a floor that would otherwise engage at a
          // collectible angle). Everything from here to the floor push is
          // pure, so the order of these computations moves no bit.
          const denom2 = d1x * d2y - d1y * d2x;
          let properU = -1;
          let properV = -1;
          let properDone = false;

          const lenProd = Math.sqrt(a * e);
          // Proper intersection: a real visual crossing. Register it as
          // emergent unless it belongs to a registered crossing (within
          // 0.8 of any registered contact - those already render).
          if (collector && collector.n * 4 < collector.data.length) {
            properDone = true;
            if (Math.abs(denom2) > 1e-12) {
              const u = (-rx * d2y + ry * d2x) / denom2;
              const v = (-rx * d1y + ry * d1x) / denom2;
              if (u > 0 && u < 1 && v > 0 && v < 1) {
                properU = u;
                properV = v;
              }
            }
            // Transversal crossings only: |sin| of the crossing angle
            // >= 0.25. Taut knots hold dozens of GRAZING micro-overlaps
            // (near-parallel threads pressed together by the collision
            // floor penetrate by solver tolerance) - those are not visual
            // crossings and gapping them would be wrong.
            if (properU >= 0 && Math.abs(denom2) > 0.25 * lenProd) {
              const ix = p1x + d1x * properU;
              const iy = p1y + d1y * properU;
              let nearRegistered = false;
              // K1709 s3: each segment at a pass of a crossing whose contact
              // is near (atPass masks), and whether i and j are a curl.
              let atI = 0;
              let atJ = 0;
              let curl = false;
              if (chI === chainOf[j]) {
                const dc = Math.abs(ctrlI - ctrlOf[j]);
                curl = Math.min(dc, lenI - dc) <= CURL_CTRL;
              }
              const qcx = Math.floor((ix - contactGrid.minX) / CONTACT_CELL);
              const qcy = Math.floor((iy - contactGrid.minY) / CONTACT_CELL);
              if (useContactGrid && Number.isFinite(qcx) && Number.isFinite(qcy)) {
                const { cellStart: cgStart, entries: cgEntries, cols: cgCols, rows: cgRows } = contactGrid;
                for (let gx = qcx - 2; gx <= qcx + 2 && !nearRegistered; gx++) {
                  if (gx < 0 || gx >= cgCols) continue;
                  for (let gy = qcy - 2; gy <= qcy + 2 && !nearRegistered; gy++) {
                    if (gy < 0 || gy >= cgRows) continue;
                    const cell = gx + gy * cgCols;
                    for (let k = cgStart[cell]; k < cgStart[cell + 1]; k++) {
                      const cc = cgEntries[k];
                      const ddx = ix - contacts[cc * 2];
                      const ddy = iy - contacts[cc * 2 + 1];
                      if (ddx * ddx + ddy * ddy < 0.64) {
                        const mi = atPass(contactPass, cc, topology, i);
                        const mj = atPass(contactPass, cc, topology, j);
                        atI |= mi;
                        atJ |= mj;
                        if (curl ? onePerPass(mi, mj) : atI !== 0 && atJ !== 0) {
                          nearRegistered = true;
                          break;
                        }
                      }
                    }
                  }
                }
              } else {
                for (let cc = 0; cc * 2 < contacts.length; cc++) {
                  const ddx = ix - contacts[cc * 2];
                  const ddy = iy - contacts[cc * 2 + 1];
                  if (ddx * ddx + ddy * ddy < 0.64) {
                    const mi = atPass(contactPass, cc, topology, i);
                    const mj = atPass(contactPass, cc, topology, j);
                    atI |= mi;
                    atJ |= mj;
                    if (curl ? onePerPass(mi, mj) : atI !== 0 && atJ !== 0) {
                      nearRegistered = true;
                      break;
                    }
                  }
                }
              }
              if (!nearRegistered) {
                const idx = collector.n * 4;
                collector.data[idx] = i;
                collector.data[idx + 1] = properU;
                collector.data[idx + 2] = j;
                collector.data[idx + 3] = properV;
                collector.n++;
              }
            }
          }

          // TRANSVERSALITY-GATED 2D floor: threads may overlap in the
          // plane only where they CROSS, never where they RUN TOGETHER.
          // A 2D-rendered knot has no vocabulary for tangential overlap
          // (an over/under crossing gets an erase gap; parallel riding
          // just paints one ribbon onto the other). Overlap is legal
          // ONLY where a rendered crossing covers it:
          // - a pair that PROPERLY INTERSECTS at a collectible angle
          //   (the emergent cutoff) IS a rendered crossing - exempt;
          // - a pair inside the coverage of a registered or emergent
          //   crossing (see PassCover) is inside that crossing's erase
          //   neighborhood - exempt, fading with distance;
          // - everything else gets the full width floor, with only a
          //   narrow angle ramp at the steep end (zero above sin 0.8)
          //   so threads can still pass transversally across each other
          //   to FORM crossings (they ride over in z, then settle into
          //   an emergent crossing). The P3.30 ramp (zero by 0.55) left
          //   a lenient band at sin 0.35-0.55 where tunneled tangles
          //   from violent play welded at a fraction of the width with
          //   no rendered gap - the measured post-play rider class.
          //
          // Two further refinements, from a measured fresh-settle limit
          // cycle (3 of 8 fat-width seeds could never sleep):
          // 1. CROSSING COVERAGE (above): the floor may never demand
          //    what a crossing's own geometry forbids - arm segments
          //    converge at the crossing point, so the neighborhood the
          //    erase gap renders is exempt. Pair-scoped: one endpoint
          //    near one pass, the other near the SAME crossing's other
          //    pass. The unconditional 3D test still governs - a
          //    covered pair can never interpenetrate, only render close.
          // 2. TWO-ZONE STIFFNESS: below the ribbon width the floor is
          //    a renderability line and corrects at full authority;
          //    between width and the margin target it is cosmetic and
          //    corrects at RIDE_SOFT_STIFFNESS, so a packed weave that
          //    cannot yield the full margin holds a sub-stick-threshold
          //    standoff instead of ringing forever.
          const sinAngle =
            lenProd > 1e-12 ? Math.abs(denom2) / lenProd : 1;
          // The floor's angle ramp: zero from sin 0.8 up (and NaN: no floor).
          const par = Math.max(0, Math.min(1, (0.8 - sinAngle) / 0.25));
          // K1773: without a floor the 3D stage is the pair's only effect, and two pure rejects guard it: the 2D
          // distance (d2dPair >= minDist, which needs the 2D solve below) and the 3D line-line gap (no division).
          // Where the floor cannot act, the cheaper one goes first; `llDone` says it ran and kept the pair, so
          // the 3D stage does not repeat it (nothing writes between the two places on this path).
          let llDone = false;
          if (!(par > 0)) {
            const za = zPos[i];
            const zb = zPos[j];
            const ez1 = zPos[i2] - za;
            const ez2 = zPos[j2] - zb;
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
          let s = denom > 1e-12 ? (b * f - c * e) / denom : 0;
          s = Math.max(0, Math.min(1, s));
          let t = e > 1e-12 ? (b * s + f) / e : 0;
          t = Math.max(0, Math.min(1, t));
          if (t === 0 || t === 1) {
            s = Math.max(
              0,
              Math.min(1, a > 1e-12 ? (b * t - c) / a : 0)
            );
          }
          const q1x = p1x + d1x * s;
          const q1y = p1y + d1y * s;
          const q2x = p2x + d2x * t;
          const q2y = p2y + d2y * t;
          const d2dPair = Math.sqrt(
            (q1x - q2x) * (q1x - q2x) + (q1y - q2y) * (q1y - q2y)
          );
          // The floor's distance is d2dPair itself: px, py below are q1x - q2x, q1y - q2y.
          const d2d = d2dPair;
          if (par > 0 && d2d < minDist * par && d2d > 1e-9) {
            if (!properDone && Math.abs(denom2) > 1e-12) {
              const u = (-rx * d2y + ry * d2x) / denom2;
              const v = (-rx * d1y + ry * d1x) / denom2;
              if (u > 0 && u < 1 && v > 0 && v < 1) properU = u;
            }
            // A pair that properly intersects at a collectible angle renders as a crossing: no floor.
            const rendersAsCrossing = properU >= 0 && sinAngle > 0.25;
            if (!rendersAsCrossing) {
              let px = q1x - q2x;
              let py = q1y - q2y;
              let cover = 0;
              if (pcSlot && pcCov) {
                const slot = pcSlot;
                const cov = pcCov;
                // i's ends (i, i2) against j's (j, j2), without an array a pair.
                for (let ea = 0; ea < 2 && cover < 1; ea++) {
                  const sa = (ea === 0 ? i : i2) * PASS_COVER_SLOTS;
                  for (let eb = 2; eb < 4 && cover < 1; eb++) {
                    const sb = (eb === 2 ? j : j2) * PASS_COVER_SLOTS;
                    for (let u = 0; u < PASS_COVER_SLOTS; u++) {
                      const va = slot[sa + u];
                      if (va < 0) break;
                      for (let v = 0; v < PASS_COVER_SLOTS; v++) {
                        const vb = slot[sb + v];
                        if (vb < 0) break;
                        if ((va >> 1) === (vb >> 1) && (va & 1) !== (vb & 1)) {
                          const cc = Math.min(cov[sa + u], cov[sb + v]);
                          if (cc > cover) cover = cc;
                        }
                      }
                    }
                  }
                }
              }
              // Junction coverage: both sides near arms of one fused
              // junction - rendered as a joint by the tuck/fillet
              // joinery, so the floor stands down there (graded).
              if (jnId && jnCov && cover < 1) {
                const jid = jnId;
                const jcv = jnCov;
                for (let ea = 0; ea < 2 && cover < 1; ea++) {
                  const sa = (ea === 0 ? i : i2) * 2;
                  for (let eb = 2; eb < 4 && cover < 1; eb++) {
                    const sb = (eb === 2 ? j : j2) * 2;
                    for (let u = 0; u < 2; u++) {
                      const va = jid[sa + u];
                      if (va < 0) break;
                      for (let v = 0; v < 2; v++) {
                        const vb = jid[sb + v];
                        if (vb < 0) break;
                        if (va === vb) {
                          const cc = Math.min(jcv[sa + u], jcv[sb + v]);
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
                  violations &&
                  !(
                    anchored !== undefined &&
                    anchored[i] === 1 &&
                    anchored[i2] === 1 &&
                    anchored[j] === 1 &&
                    anchored[j2] === 1
                  ) &&
                  hardDef > VIOLATION_MIN_DEPTH &&
                  violations.n * 3 < violations.data.length
                ) {
                  const o = violations.n++ * 3;
                  violations.data[o] = (q1x + q2x) / 2;
                  violations.data[o + 1] = (q1y + q2y) / 2;
                  violations.data[o + 2] = hardDef;
                }
                const push2 =
                  (Math.min(hardDef, HARD_SNAP) * stiffness +
                    Math.max(0, hardDef - HARD_SNAP) * RIDE_SOFT_STIFFNESS +
                    (target - d2d - hardDef) * RIDE_SOFT_STIFFNESS) *
                  0.5;
                px /= d2d;
                py /= d2d;
                positions[i * 2] += px * push2 * (1 - s);
                positions[i * 2 + 1] += py * push2 * (1 - s);
                positions[i2 * 2] += px * push2 * s;
                positions[i2 * 2 + 1] += py * push2 * s;
                positions[j * 2] -= px * push2 * (1 - t);
                positions[j * 2 + 1] -= py * push2 * (1 - t);
                positions[j2 * 2] -= px * push2 * t;
                positions[j2 * 2 + 1] -= py * push2 * t;
                afterPush(positions, next, particleCount, i, i2, j, j2, push2, movedLim);
                iBox0 = Math.min(positions[i * 2], positions[i2 * 2]);
                iBox1 = Math.max(positions[i * 2], positions[i2 * 2]);
                iBox2 = Math.min(positions[i * 2 + 1], positions[i2 * 2 + 1]);
                iBox3 = Math.max(positions[i * 2 + 1], positions[i2 * 2 + 1]);
                p1x = positions[i * 2];
                p1y = positions[i * 2 + 1];
                d1x = positions[i2 * 2] - p1x;
                d1y = positions[i2 * 2 + 1] - p1y;
                segA = d1x * d1x + d1y * d1y;
                p2x = positions[j * 2];
                p2y = positions[j * 2 + 1];
                d2x = positions[j2 * 2] - p2x;
                d2y = positions[j2 * 2 + 1] - p2y;
              }
            }
          }

          // TRUE-3D capsule contact at the 3D CLOSEST POINTS of the two
          // segments (z from the simulated per-particle z). Unconditional -
          // no exemptions. The closest points must be solved in 3D, not
          // borrowed from the 2D pass above: two segments that run nearly
          // parallel in the plane while their z runs opposite ways (the two
          // arms of every twist eye - one tent descends while the other
          // rises) have an ILL-CONDITIONED 2D closest point that jumps
          // between segment ends under tiny motions, so the contact's
          // distance, normal (z share included) and endpoint weights were
          // discontinuous. The two final sweeps could then each find a
          // different "closest point" and both push - an overshoot that
          // rang as a period-2 (or longer) limit cycle the sleep gate never
          // passed (K41: mv pinned at 1.9e-2 on the fat knot URL, 4-5 of 9
          // fat fabric seeds never slept even before the kink eyes; every
          // one stopped within frames when this solve switched to 3D). In
          // 3D those segments are far from parallel, so the solve is well
          // conditioned. The 2D floor above stays on the 2D closest points
          // (it is a statement about the plane).
          // Projection onto the plane never lengthens a distance, so a pair
          // already apart in 2D cannot touch in 3D: skip the solve.
          if (d2dPair >= minDist) continue;
          // K1704: the segment caches hold both segments' current endpoints
          // (refreshed after the floor push above), so the solve reads them.
          const a1x = p1x;
          const a1y = p1y;
          const a1z = zPos[i];
          const e1x = d1x;
          const e1y = d1y;
          const e1z = zPos[i2] - a1z;
          const a2x = p2x;
          const a2y = p2y;
          const a2z = zPos[j];
          const e2x = d2x;
          const e2y = d2y;
          const e2z = zPos[j2] - a2z;
          const wx = a1x - a2x;
          const wy = a1y - a2y;
          const wz = a1z - a2z;
          const a3 = e1x * e1x + e1y * e1y + e1z * e1z;
          const e3 = e2x * e2x + e2y * e2y + e2z * e2z;
          // K1643 s9: the two LINES' 3D distance, |w . (e1 x e2)| / |e1 x e2|, bounds the segments' from below,
          // so a pair whose lines stay gapMax apart ends far below with no push: skip the solve. Exact: the
          // differences are exact in doubles, and the test's rounding (about 1e-15 of |w|) sits far inside
          // gapMax's 1e-6 margin. Lines within 1e-3 of parallel (sin^2 < 1e-6) take the solve.
          // K1773: a pair without a floor ran this test before its 2D solve (`llDone`).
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
          s = Math.max(0, Math.min(1, s));
          t = e3 > 1e-12 ? (b3 * s + f3) / e3 : 0;
          t = Math.max(0, Math.min(1, t));
          if (t === 0 || t === 1) {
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
            // Fully coincident: resolve straight up/down, deterministic.
            nx = 0;
            ny = 0;
            nz = chainOf[i] <= chainOf[j] ? 1 : -1;
          } else {
            nx /= dist;
            ny /= dist;
            nz /= dist;
          }

          const push = (minDist - dist) * stiffness * 0.5;
          // Distribute to endpoints by closest-point weights; xy goes to
          // the plane state, z to the depth state.
          positions[i * 2] += nx * push * (1 - s);
          positions[i * 2 + 1] += ny * push * (1 - s);
          positions[i2 * 2] += nx * push * s;
          positions[i2 * 2 + 1] += ny * push * s;
          positions[j * 2] -= nx * push * (1 - t);
          positions[j * 2 + 1] -= ny * push * (1 - t);
          positions[j2 * 2] -= nx * push * t;
          positions[j2 * 2 + 1] -= ny * push * t;
          zPos[i] += nz * push * (1 - s);
          zPos[i2] += nz * push * s;
          zPos[j] -= nz * push * (1 - t);
          zPos[j2] -= nz * push * t;
          afterPush(positions, next, particleCount, i, i2, j, j2, push, movedLim);
          iBox0 = Math.min(positions[i * 2], positions[i2 * 2]);
          iBox1 = Math.max(positions[i * 2], positions[i2 * 2]);
          iBox2 = Math.min(positions[i * 2 + 1], positions[i2 * 2 + 1]);
          iBox3 = Math.max(positions[i * 2 + 1], positions[i2 * 2 + 1]);
          p1x = positions[i * 2];
          p1y = positions[i * 2 + 1];
          d1x = positions[i2 * 2] - p1x;
          d1y = positions[i2 * 2 + 1] - p1y;
          segA = d1x * d1x + d1y * d1y;
        }
      }
    }
  }
}

// Soft minimum-distance repulsion between non-neighboring particles, using a
// uniform spatial hash. Keeps parallel threads from visually overlapping.
// TRUE 3D like collision: distance and push direction include z, so a
// genuine over/under pair (large dz) is already spaced and gets little or
// no planar push.
export function applyRepulsion(
  positions: Float32Array,
  zPos: Float32Array,
  particleCount: number,
  topology: SegmentTopology,
  minDist: number,
  stiffness: number
): void {
  const cellSize = minDist;
  if (!buildGrid(positions, particleCount, cellSize)) return;
  const { chainOf, ctrlOf, chainLen, junctionOf, kinkOf } = topology;
  const { cols, rows, minX, minY, entries, cellStart } = grid;
  // K1643 s9: the same pairs in the same order, cheaper. A per-cell cursor skips the entries j <= i for good
  // (entries ascend within a cell and i only grows), i's topology is read once, and i's position is re-read
  // only after a push moves it.
  const cells = cols * rows;
  if (walk.rcur.length < cells) walk.rcur = new Int32Array(Math.ceil(cells * 1.5));
  const cur = walk.rcur;
  cur.set(cellStart.subarray(0, cells));
  const minDist2 = minDist * minDist;

  for (let i = 0; i < particleCount; i++) {
    const ii = i * 2;
    let pix = positions[ii];
    let piy = positions[ii + 1];
    let piz = zPos[i];
    const cx = Math.floor((pix - minX) / cellSize);
    const cy = Math.floor((piy - minY) / cellSize);
    const jnI = junctionOf[i];
    const chI = chainOf[i];
    const kinkI = kinkOf !== undefined ? kinkOf[i] : -1;
    const lenI = chainLen[i];
    const ctrlI = ctrlOf[i];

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
          const jj = j * 2;
          // The planar part alone already at minDist^2 rejects (adding dz^2 >= 0 never rounds below it). It goes
          // first: the tests below have no side effects either, so their order is free, and it rejects most.
          const dx = positions[jj] - pix;
          const dy = positions[jj + 1] - piy;
          const dxy = dx * dx + dy * dy;
          if (dxy >= minDist2) continue;
          // Arms of the same merge junction meet there legitimately.
          if (jnI >= 0 && jnI === junctionOf[j]) continue;
          // Exclude nearby same-chain particles: within ~6 steps the
          // geodesic span along the thread is shorter than the maximum
          // repulsion distance, and repelling such pairs makes the chain
          // accordion into permanent buckling waves at high repulsion.
          // (Formerly a precomputed pair Set; the topology test is
          // allocation-free and equivalent.)
          if (chI === chainOf[j]) {
            // One kink loop's own pairs belong to the eye-pressure pass.
            if (kinkI >= 0 && kinkI === kinkOf![j]) {
              continue;
            }
            const d = Math.abs(ctrlI - ctrlOf[j]);
            if (Math.min(d, lenI - d) <= 6) continue;
          }

          const dz = zPos[j] - piz;
          const distSq = dxy + dz * dz;
          if (distSq >= minDist2 || distSq < EPSILON) {
            continue;
          }

          const dist = Math.sqrt(distSq);
          const push = ((minDist - dist) / dist) * stiffness * 0.5;
          positions[ii] -= dx * push;
          positions[ii + 1] -= dy * push;
          positions[jj] += dx * push;
          positions[jj + 1] += dy * push;
          zPos[i] -= dz * push;
          zPos[j] += dz * push;
          pix = positions[ii];
          piy = positions[ii + 1];
          piz = zPos[i];
        }
      }
    }
  }
}

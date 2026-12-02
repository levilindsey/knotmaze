// FROZEN pre-K1643-s14 spline sampling (src/geometry/spline_generator.ts at
// 978dad133: evalSegment, sampleClosedSpline, sampleOpenSpline), verbatim
// except that the K90 bend bound (off unless a debug hook turns it on) is
// left out: the reference the faster samplers are checked against bit for
// bit (test/geometry/spline_exact.test.ts). Do not edit.

export interface OldSamples {
  count: number;
  positions: Float32Array;
  tangents: Float32Array;
  totalLength: number;
  controlArcLengths: number[];
  closed: boolean;
}

const SUBDIVISIONS = 12;
const EPSILON = 1e-6;

function evalSegment(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  u: number,
  out: [number, number]
): void {
  const d01 = Math.max(Math.hypot(p1x - p0x, p1y - p0y), EPSILON);
  const d12 = Math.max(Math.hypot(p2x - p1x, p2y - p1y), EPSILON);
  const d23 = Math.max(Math.hypot(p3x - p2x, p3y - p2y), EPSILON);

  const t0 = 0;
  const t1 = t0 + Math.sqrt(d01);
  const t2 = t1 + Math.sqrt(d12);
  const t3 = t2 + Math.sqrt(d23);
  const t = t1 + (t2 - t1) * u;

  const w01 = (t - t0) / (t1 - t0);
  const a1x = p0x + (p1x - p0x) * w01;
  const a1y = p0y + (p1y - p0y) * w01;
  const w12 = (t - t1) / (t2 - t1);
  const a2x = p1x + (p2x - p1x) * w12;
  const a2y = p1y + (p2y - p1y) * w12;
  const w23 = (t - t2) / (t3 - t2);
  const a3x = p2x + (p3x - p2x) * w23;
  const a3y = p2y + (p3y - p2y) * w23;

  const w02 = (t - t0) / (t2 - t0);
  const b1x = a1x + (a2x - a1x) * w02;
  const b1y = a1y + (a2y - a1y) * w02;
  const w13 = (t - t1) / (t3 - t1);
  const b2x = a2x + (a3x - a2x) * w13;
  const b2y = a2y + (a3y - a2y) * w13;

  out[0] = b1x + (b2x - b1x) * w12;
  out[1] = b1y + (b2y - b1y) * w12;
}

export function oldSampleClosedSpline(controls: ArrayLike<number>, count: number): OldSamples {
  const n = controls.length / 2;
  if (n < 3) {
    throw new Error("Closed spline needs at least 3 control points.");
  }
  const fineCount = n * SUBDIVISIONS;
  const fine = new Float32Array(fineCount * 2);
  const cumulative = new Float32Array(fineCount + 1);
  const point: [number, number] = [0, 0];

  for (let i = 0; i < n; i++) {
    const i0 = ((i - 1 + n) % n) * 2;
    const i1 = i * 2;
    const i2 = ((i + 1) % n) * 2;
    const i3 = ((i + 2) % n) * 2;
    for (let s = 0; s < SUBDIVISIONS; s++) {
      evalSegment(
        controls[i0], controls[i0 + 1],
        controls[i1], controls[i1 + 1],
        controls[i2], controls[i2 + 1],
        controls[i3], controls[i3 + 1],
        s / SUBDIVISIONS,
        point
      );
      const f = i * SUBDIVISIONS + s;
      fine[f * 2] = point[0];
      fine[f * 2 + 1] = point[1];
    }
  }

  for (let f = 0; f < fineCount; f++) {
    const g = (f + 1) % fineCount;
    cumulative[f + 1] =
      cumulative[f] +
      Math.hypot(fine[g * 2] - fine[f * 2], fine[g * 2 + 1] - fine[f * 2 + 1]);
  }
  const totalLength = cumulative[fineCount];

  const controlArcLengths: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    controlArcLengths[i] = cumulative[i * SUBDIVISIONS];
  }

  const positions = new Float32Array(count * 2);
  const tangents = new Float32Array(count * 2);
  let cursor = 0;

  for (let k = 0; k < count; k++) {
    const target = (k / count) * totalLength;
    while (cursor < fineCount - 1 && cumulative[cursor + 1] < target) {
      cursor++;
    }
    const segLen = cumulative[cursor + 1] - cumulative[cursor];
    const frac = segLen > EPSILON ? (target - cumulative[cursor]) / segLen : 0;
    const a = cursor * 2;
    const b = ((cursor + 1) % fineCount) * 2;
    positions[k * 2] = fine[a] + (fine[b] - fine[a]) * frac;
    positions[k * 2 + 1] = fine[a + 1] + (fine[b + 1] - fine[a + 1]) * frac;
  }

  for (let k = 0; k < count; k++) {
    const prev = ((k - 1 + count) % count) * 2;
    const next = ((k + 1) % count) * 2;
    let tx = positions[next] - positions[prev];
    let ty = positions[next + 1] - positions[prev + 1];
    const len = Math.hypot(tx, ty);
    if (len > EPSILON) {
      tx /= len;
      ty /= len;
    } else {
      tx = 1;
      ty = 0;
    }
    tangents[k * 2] = tx;
    tangents[k * 2 + 1] = ty;
  }

  return { count, positions, tangents, totalLength, controlArcLengths, closed: true };
}

export function oldSampleOpenSpline(
  controls: ArrayLike<number>,
  count: number,
  breakAfter: number
): OldSamples {
  const n = controls.length / 2;
  if (n < 3) {
    throw new Error("Open spline needs at least 3 control points.");
  }
  const off = breakAfter + 1;
  const slotBase = (r: number): number => (((off + r) % n) + n) % n;
  const segCount = n - 1;

  const fineCount = segCount * SUBDIVISIONS + 1;
  const fine = new Float32Array(fineCount * 2);
  const point: [number, number] = [0, 0];
  for (let r = 0; r < segCount; r++) {
    const i0 = slotBase(Math.max(0, r - 1)) * 2;
    const i1 = slotBase(r) * 2;
    const i2 = slotBase(r + 1) * 2;
    const i3 = slotBase(Math.min(segCount, r + 2)) * 2;
    for (let s = 0; s < SUBDIVISIONS; s++) {
      evalSegment(
        controls[i0], controls[i0 + 1],
        controls[i1], controls[i1 + 1],
        controls[i2], controls[i2 + 1],
        controls[i3], controls[i3 + 1],
        s / SUBDIVISIONS,
        point
      );
      const f = r * SUBDIVISIONS + s;
      fine[f * 2] = point[0];
      fine[f * 2 + 1] = point[1];
    }
  }
  const last = slotBase(n - 1) * 2;
  fine[(fineCount - 1) * 2] = controls[last];
  fine[(fineCount - 1) * 2 + 1] = controls[last + 1];

  const cumulative = new Float32Array(fineCount);
  for (let f = 1; f < fineCount; f++) {
    cumulative[f] =
      cumulative[f - 1] +
      Math.hypot(
        fine[f * 2] - fine[(f - 1) * 2],
        fine[f * 2 + 1] - fine[(f - 1) * 2 + 1]
      );
  }
  const totalLength = cumulative[fineCount - 1];

  const controlArcLengths: number[] = new Array(n).fill(0);
  for (let r = 0; r < n; r++) {
    controlArcLengths[slotBase(r)] = cumulative[Math.min(fineCount - 1, r * SUBDIVISIONS)];
  }

  const positions = new Float32Array(count * 2);
  const tangents = new Float32Array(count * 2);
  let cursor = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / (count - 1)) * totalLength;
    while (cursor < fineCount - 2 && cumulative[cursor + 1] < target) {
      cursor++;
    }
    const segLen = cumulative[cursor + 1] - cumulative[cursor];
    const frac = segLen > EPSILON ? (target - cumulative[cursor]) / segLen : 0;
    const a = cursor * 2;
    const b = (cursor + 1) * 2;
    positions[k * 2] = fine[a] + (fine[b] - fine[a]) * frac;
    positions[k * 2 + 1] = fine[a + 1] + (fine[b + 1] - fine[a + 1]) * frac;
  }

  for (let k = 0; k < count; k++) {
    const prev = Math.max(0, k - 1) * 2;
    const next = Math.min(count - 1, k + 1) * 2;
    let tx = positions[next] - positions[prev];
    let ty = positions[next + 1] - positions[prev + 1];
    const len = Math.hypot(tx, ty);
    if (len > EPSILON) {
      tx /= len;
      ty /= len;
    } else {
      tx = 1;
      ty = 0;
    }
    tangents[k * 2] = tx;
    tangents[k * 2 + 1] = ty;
  }

  return { count, positions, tangents, totalLength, controlArcLengths, closed: false };
}

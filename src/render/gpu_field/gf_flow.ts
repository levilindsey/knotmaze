// K1649 s2: THE FLOW'S SWAY IN GF'S SHADER. The flow (RibbonRenderer.flowOffset) displaces every point of the
// fabric by d(x) = FLOW_AMP * flowStrength * (N(f x, f y, t), N(f x + FLOW_OX, f y + FLOW_OY, t)), N being
// simplex-noise 4's noise3D on the seeded permutation below. Today's renderer adds d to its spline controls and
// re-samples, which under rp=gf costs a whole table build per flow frame. gf instead draws undisplaced tables
// and moves the fragment's world point: the pixel at p shows the undisplaced point q with q + d(q) = p
// (gf_glsl.ts main(), gfFlowWarp), so threads, borders, gaps, junction shapes, pulses and the trail, all read at
// q, move together, and a flow frame is a uniform change. q: one fixed-point step from p, then two Newton steps
// with N's analytic gradient (world error, max over 1e5 points: 5e-9 at flowStrength 0.3, 2.7e-4 at 1.0).
// What a warp of the plane cannot match: today's flow moves the centerline and extrudes a constant width; the
// warp scales a thread's width by det(J) / |J t| (J = I + grad d), a breath of a few percent at 0.3
// (.claude/probes/K1649/s2/notes.md has the numbers).
//
// flowNoise / flowUnwarp are the GLSL's line-for-line mirrors (test/render/gf_flow.test.ts pins flowNoise to
// simplex-noise's own noise3D and the unwarp's residual).

import { SeededRNG } from "../../util/random";

export const FLOW_FREQ = 0.22; // Spatial noise frequency (1 / lattice units).
export const FLOW_TIME_SCALE = 0.35; // Noise-time seconds per flow-clock second.
export const FLOW_AMP = 0.38; // Displacement in world units at flowStrength 1.
export const FLOW_OX = 61.7; // The y displacement's noise offset (decorrelates it from x's).
export const FLOW_OY = 47.3;

/** The seed of the RNG the renderer's noise3D draws its permutation from (RibbonRenderer's constructor). */
export function flowRngSeed(flowSeed: number | undefined): number {
  return ((flowSeed ?? 1) ^ 0xf10a) >>> 0;
}

/** simplex-noise 4.0.3's buildPermutationTable (its first 256 entries; the rest repeat them), on the same draws. */
export function flowPerm(seed: number): Uint8Array {
  const rng = new SeededRNG(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 0; i < 255; i++) {
    const r = i + ~~(rng.next() * (256 - i));
    const aux = p[i];
    p[i] = p[r];
    p[r] = aux;
  }
  return p;
}

/** The permutation as the shader's `uvec4 uFlowPerm[16]`: perm[i] = (word[i >> 2] >> 8 (i & 3)) & 255. */
export function flowPermPacked(perm: Uint8Array): Uint32Array {
  const w = new Uint32Array(64);
  for (let i = 0; i < 256; i++) w[i >> 2] |= perm[i] << (8 * (i & 3));
  return w;
}

const G3 = 1 / 6;

/** noise3D(x, y, z) and its x and y derivatives into out (gfNoise's mirror); returns the value. */
export function flowNoise(perm: Uint8Array, x: number, y: number, z: number, out?: Float64Array): number {
  const s = (x + y + z) * (1 / 3);
  const i = Math.floor(x + s);
  const j = Math.floor(y + s);
  const k = Math.floor(z + s);
  const t = (i + j + k) * G3;
  const x0 = x - (i - t);
  const y0 = y - (j - t);
  const z0 = z - (k - t);
  let i1: number, j1: number, k1: number, i2: number, j2: number, k2: number;
  if (x0 >= y0) {
    if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
    else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
  } else {
    if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
    else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
    else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
  }
  const P = (n: number): number => perm[n & 255];
  let v = 0; let dx = 0; let dy = 0;
  for (let c = 0; c < 4; c++) {
    const oi = c === 0 ? 0 : c === 1 ? i1 : c === 2 ? i2 : 1;
    const oj = c === 0 ? 0 : c === 1 ? j1 : c === 2 ? j2 : 1;
    const ok = c === 0 ? 0 : c === 1 ? k1 : c === 2 ? k2 : 1;
    const rx = x0 - oi + c * G3;
    const ry = y0 - oj + c * G3;
    const rz = z0 - ok + c * G3;
    const t0 = 0.6 - rx * rx - ry * ry - rz * rz;
    if (t0 < 0) continue;
    const h = P(i + oi + P(j + oj + P(k + ok))) % 12;
    const sa = h & 1 ? -1 : 1;
    const sb = h & 2 ? -1 : 1;
    const gx = h < 8 ? sa : 0;
    const gy = h < 4 ? sb : h < 8 ? 0 : sa;
    const gz = h < 4 ? 0 : sb;
    const t2 = t0 * t0;
    const t4 = t2 * t2;
    const gr = gx * rx + gy * ry + gz * rz;
    v += t4 * gr;
    dx += -8 * t2 * t0 * gr * rx + t4 * gx;
    dy += -8 * t2 * t0 * gr * ry + t4 * gy;
  }
  if (out) { out[0] = 32 * v; out[1] = 32 * dx; out[2] = 32 * dy; }
  return 32 * v;
}

/** q with q + d(q) = (px, py) (gfFlowWarp's mirror): amp in world units, freq, the noise time; into out. */
export function flowUnwarp(perm: Uint8Array, amp: number, freq: number, t: number, px: number, py: number, out: Float64Array): void {
  let qx = px; let qy = py;
  if (!(amp > 0)) { out[0] = qx; out[1] = qy; return; }
  const a = amp * freq;
  const nx = new Float64Array(3); const ny = new Float64Array(3);
  for (let it = 0; it < 3; it++) {
    flowNoise(perm, qx * freq, qy * freq, t, nx);
    flowNoise(perm, qx * freq + FLOW_OX, qy * freq + FLOW_OY, t, ny);
    const fx = qx + amp * nx[0] - px;
    const fy = qy + amp * ny[0] - py;
    if (it === 0) { qx -= fx; qy -= fy; continue; }
    const j00 = 1 + a * nx[1]; const j01 = a * nx[2]; const j10 = a * ny[1]; const j11 = 1 + a * ny[2];
    const det = j00 * j11 - j01 * j10;
    qx -= (j11 * fx - j01 * fy) / det;
    qy -= (j00 * fy - j10 * fx) / det;
  }
  out[0] = qx; out[1] = qy;
}

/**
 * The shader side (gf_glsl.ts puts it before F(), main() warps p through gfFlowWarp). uFlow = (amp in world
 * units, 0 = no warp and p untouched; freq; noise time; 0). uFlowPerm: flowPermPacked.
 */
export const GF_FLOW_GLSL = `uniform vec4 uFlow;
uniform uvec4 uFlowPerm[16];
int gfPerm(int i) {
  i &= 255; uvec4 v = uFlowPerm[i >> 4]; int c = (i >> 2) & 3;
  uint w = c == 0 ? v.x : c == 1 ? v.y : c == 2 ? v.z : v.w;
  return int((w >> uint(8 * (i & 3))) & 255u);
}
// K1649 s2: simplex-noise 4's noise3D at v (value, d/dx, d/dy; gf_flow.ts flowNoise)
vec3 gfNoise(vec3 v) {
  float s = (v.x + v.y + v.z) * (1.0 / 3.0);
  vec3 c = floor(v + s);
  float t = (c.x + c.y + c.z) * (1.0 / 6.0);
  vec3 x0 = v - (c - t);
  vec3 i1; vec3 i2;
  if (x0.x >= x0.y) {
    if (x0.y >= x0.z) { i1 = vec3(1.0, 0.0, 0.0); i2 = vec3(1.0, 1.0, 0.0); }
    else if (x0.x >= x0.z) { i1 = vec3(1.0, 0.0, 0.0); i2 = vec3(1.0, 0.0, 1.0); }
    else { i1 = vec3(0.0, 0.0, 1.0); i2 = vec3(1.0, 0.0, 1.0); }
  } else {
    if (x0.y < x0.z) { i1 = vec3(0.0, 0.0, 1.0); i2 = vec3(0.0, 1.0, 1.0); }
    else if (x0.x < x0.z) { i1 = vec3(0.0, 1.0, 0.0); i2 = vec3(0.0, 1.0, 1.0); }
    else { i1 = vec3(0.0, 1.0, 0.0); i2 = vec3(1.0, 1.0, 0.0); }
  }
  ivec3 ic = ivec3(c);
  vec3 res = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    vec3 o = k == 0 ? vec3(0.0) : k == 1 ? i1 : k == 2 ? i2 : vec3(1.0);
    vec3 r = x0 - o + float(k) * (1.0 / 6.0);
    float t0 = 0.6 - dot(r, r);
    if (t0 < 0.0) continue;
    ivec3 io = ic + ivec3(o);
    int hh = gfPerm(io.x + gfPerm(io.y + gfPerm(io.z))) % 12;
    float sa = (hh & 1) != 0 ? -1.0 : 1.0; float sb = (hh & 2) != 0 ? -1.0 : 1.0;
    vec3 g = hh < 4 ? vec3(sa, sb, 0.0) : hh < 8 ? vec3(sa, 0.0, sb) : vec3(0.0, sa, sb);
    float t2 = t0 * t0; float t4 = t2 * t2; float gr = dot(g, r);
    res += vec3(t4 * gr, -8.0 * t2 * t0 * gr * r.xy + t4 * g.xy);
  }
  return 32.0 * res;
}
// K1649 s2: the undisplaced point q the flow carries to p (q + d(q) = p; gf_flow.ts flowUnwarp)
vec2 gfFlowWarp(vec2 p) {
  if (!(uFlow.x > 0.0)) return p;
  float a = uFlow.x * uFlow.y;
  vec2 q = p;
  for (int it = 0; it < 3; it++) {
    // K1456 S1b: the two noise reads in one loop (FXC inlines each call site and keeps this loop rolled)
    vec3 nx = vec3(0.0); vec3 ny = vec3(0.0);
    for (int e = 0; e < 2; e++) {
      vec2 qe = q * uFlow.y; if (e == 1) qe = qe + vec2(${FLOW_OX}, ${FLOW_OY});
      vec3 ne = gfNoise(vec3(qe, uFlow.z));
      if (e == 0) nx = ne; else ny = ne;
    }
    vec2 f = q + uFlow.x * vec2(nx.x, ny.x) - p;
    if (it == 0) { q -= f; continue; }
    float j00 = 1.0 + a * nx.y; float j01 = a * nx.z; float j10 = a * ny.y; float j11 = 1.0 + a * ny.z;
    q -= vec2(j11 * f.x - j01 * f.y, j00 * f.y - j10 * f.x) / (j00 * j11 - j01 * j10);
  }
  return q;
}
`;

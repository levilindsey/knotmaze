// G2 SHADER PAINT - the GLSL library (strings only). Every per-sample and
// per-tick COLOR the CPU used to bake now evaluates here, per vertex
// (section color) or per pixel (reveal FX, gameplay paint), from:
//   - three page-lifetime RGBA32F data textures, read with texelFetch only
//     (paint_model.ts owns them; layouts below):
//       uKStatic  CHAINS | CTRLIDX | RUNS               (events)
//       uKGeom    per-chain arc tables                  (per update())
//       uKReveal  reveal SOURCES                        (reveal start)
//       uKPaintData  gameplay paint items + per-slot refs (declaration changes)
//   - one uniform group (knotUniforms) whose clocks are reduced on the CPU
//     in float64 - no absolute clock ever reaches the GPU.
// The CPU mirror (paint_math.ts) transliterates every function here line
// for line; numeric constants come from paint_const.ts (glslConstBlock).
//
// CALLER CONTRACT: a fragment supplies its chain, its fractional ctrl, its
// arc along the chain, its side across the ribbon (0..1) and pxArc (world
// arc per pixel, from fwidth() at the TOP of main - uniform control flow).
//
// LAYOUTS (texel = vec4; i = linear texel index, row = i >> 10):
//   CHAINS (texel 2ch, 2ch+1):  C0 = (nCtrl, closed, sampleCount, idxBase)
//                               C1 = (geomBase, srcFirst, srcCount, paintBase)
//   CTRLIDX (idxBase + slot):   (runId, srcHint, noiseV, inkTign | tLate)
//   RUNS (uKBase.x + 4 run):    see paint_math.ts (G2.2 SECTION COLORS)
//   KGEOM at geomBase:          G0 = (total, arcPer, fxDone, -), then the
//                               control arcs packed 4 per texel (slot order)

import {
  PAINT_CONST,
  PAINT_ITEM_FRAY,
  PAINT_ITEM_TELE,
  PULSE_FLAG,
  PULSE_MAP,
  PULSE_RIDGE_FADE,
  glslConstBlock,
} from "./paint_const";

const W1 = (1 << PAINT_CONST.K_ROW_SHIFT) - 1;
const S = PAINT_CONST.K_ROW_SHIFT;

// The shared uniform block (paint_model.ts knotUniforms()).
//   uKBase  = (runBase, hcLook, debugView, paletteMode)  hcLook: High
//             contrast's highlight prototype (K111 stage 4; 0 = the pulses)
//   uKFx    = (style, animT, fxNow, fxOn)   style: FX_STYLE ids; animT =
//             the reveal clock (anim s); fxNow = wall s since reveal start
//   uKFx2   = (phase13, phase29, revealOn, flTime)  burn flicker phases
//             (reduced mod 2 pi on the CPU) and its uniform part
//   uKShape = (taperArc, tipFloor, glowArc, glowHold)
//   uKInk   = (inkSpeed, isInk, -, -)
//   uKKnots = anim -> wall speed knots (animT, wallT, invSpeed, valid)
//   uKGamut = (baseHue, arcDeg, sat, light)  the section gamut
//   uKSect  = (blendDist, ease, glowLen,     junctionBlend (lattice units);
//              glowFade)                     the hover glow's length (world
//                                            arc from the hover point,
//                                            hoverGlowLength) and its end
//                                            fade's cap (hoverGlowFade,
//                                            floored at 1e-4 on the CPU so
//                                            the clamp stays ordered; K298)
//   uKPaint = (on, refBase, itemBase, hover) gameplay paint (KPAINT)
//   uKPulse = (travelIn, travelOut, spacing, fadeIn)  pulse clocks
//   uKHead  = (headCarry, fadeClock, dot, -)  K1139 S5: 1 when a crest
//             carries through your own junction (no CREST_RAMP dip
//             there); light-on: the row fades' clock (T1.x born on it)
//             and the moving dot's drawn arc left to the head
//   uKReach = (reach, fade, rim, rimAt)      pulse trains' reach (world arc
//                                            from the junction) and the
//                                            fade over its end (K75); the
//                                            hover glow's strength and its
//                                            hover point, an unwrapped ctrl
//                                            on the RIM item's run (K145)
//   uKGold  = (gold rgb, rimScale)           the path color; the hover glow's
//                                            width as a scale, RIM_EDGE /
//                                            hoverGlowWidth (1 at the default;
//                                            K111 stage 4)
export const KNOT_UNIFORMS_GLSL = /* glsl */ `
uniform vec4 uKBase;
uniform vec4 uKFx;
uniform vec4 uKFx2;
uniform vec4 uKShape;
uniform vec4 uKInk;
uniform vec4 uKKnots[8];
uniform vec4 uKGamut;
uniform vec4 uKSect;
uniform vec4 uKPaint;
uniform vec4 uKPulse;
uniform vec4 uKHead;
uniform vec4 uKReach;
uniform vec4 uKGold;
uniform vec4 uKLook;
uniform vec4 uKPath;
uniform vec4 uKPathB;
uniform vec4 uKHlPulse;
uniform vec4 uKHlHover;
uniform vec4 uKHlFray;
uniform vec4 uKBorder;
`;

// The shared numeric constants (paint_const.ts). Every assembly includes it
// once, before any other chunk of this library.
export const PAINT_CONST_GLSL = /* glsl */ `
${glslConstBlock()}
const float K_TAU = 6.283185307179586;
const float K_INV_TAU = 0.15915494309189535;
`;

// Data access + chain geometry (vertex and fragment stages; needs
// PAINT_CONST_GLSL).
export const PAINT_DATA_GLSL = /* glsl */ `
uniform highp sampler2D uKStatic;
uniform highp sampler2D uKGeom;
uniform highp sampler2D uKReveal;
uniform highp sampler2D uKPaintData;

highp vec4 kS(int i) { return texelFetch(uKStatic, ivec2(i & ${W1}, i >> ${S}), 0); }
highp vec4 kG(int i) { return texelFetch(uKGeom, ivec2(i & ${W1}, i >> ${S}), 0); }
highp vec4 kR(int i) { return texelFetch(uKReveal, ivec2(i & ${W1}, i >> ${S}), 0); }
highp vec4 kP(int i) { return texelFetch(uKPaintData, ivec2(i & ${W1}, i >> ${S}), 0); }

struct KChain {
  int ch;
  int nCtrl;
  bool closed;
  int count;
  int idx;
  int geom;
  int src0;
  int srcN;
  float total;
  float arcPer;
  float fxDone;
  bool paintOn;
};

KChain kChainOf(int ch, highp vec4 a, highp vec4 b, highp vec4 g) {
  KChain c;
  c.ch = ch;
  c.nCtrl = int(a.x + 0.5);
  c.closed = a.y > 0.5;
  c.count = int(a.z + 0.5);
  c.idx = int(a.w + 0.5);
  c.geom = int(b.x + 0.5);
  c.src0 = int(b.y + 0.5);
  c.srcN = int(b.z + 0.5);
  c.total = g.x;
  c.arcPer = g.y;
  c.fxDone = g.z;
  c.paintOn = g.w > 0.5;
  return c;
}

KChain kChain(int ch) {
  highp vec4 a = kS(2 * ch);
  highp vec4 b = kS(2 * ch + 1);
  return kChainOf(ch, a, b, kG(int(b.x + 0.5)));
}

// Control i's arc (i in [0, nCtrl)).
highp float kCA(KChain c, int i) {
  highp vec4 t = kG(c.geom + 1 + (i >> 2));
  int j = i & 3;
  return j == 0 ? t.x : j == 1 ? t.y : j == 2 ? t.z : t.w;
}

// K299: floor(fl / n) EXACTLY, for an integer-valued fl and n > 0 (a ring's
// lap). GPU float division is approximate (GLSL ES allows 2.5 ULP; ANGLE's
// D3D11 path multiplies by a reciprocal): on an RX 6800 XT floor(28.0 /
// 28.0) came out 0, and floor(k n / n) came out k - 1 for a fifth of (k, n).
// A lap one short put the slot index one past the chain's arc table, into
// the next chain's header: a closed chain's run ending at its seam drew its
// pulse and trail at a garbage arc. The quotient is within one of the
// truth, so one integer step corrects it.
int kLapOf(highp float fl, int n) {
  int k = int(floor(fl / float(n)));
  int r = int(fl) - k * n;
  return r < 0 ? k - 1 : r >= n ? k + 1 : k;
}

// x wrapped into [0, m) for m > 0, whatever the division's rounding (K299).
highp float kWrap(highp float x, highp float m) {
  highp float r = x - m * floor(x / m);
  if (r < 0.0) r += m;
  if (r >= m) r -= m;
  return r;
}

// A closed ring's arc of ctrl x within x's lap, in [0, total] (total only
// where the slot's fraction rounds to its end); the lap goes to kRingLap.
int kRingLap;
highp float kRingArc(KChain c, highp float x) {
  int n = c.nCtrl;
  highp float fl = floor(x);
  kRingLap = kLapOf(fl, n);
  int i0 = int(fl) - n * kRingLap;
  highp float a0 = kCA(c, i0);
  highp float a1 = i0 + 1 < n ? kCA(c, i0 + 1) : c.total;
  return a0 + (a1 - a0) * (x - fl);
}

// The renderer's paintArcAt: closed rings wrap, open chains clamp the slot
// (ctrl < 0 extrapolates to a negative arc, as on the CPU).
highp float kArcOfCtrl(KChain c, highp float x) {
  int n = c.nCtrl;
  if (c.closed) {
    highp float a = kRingArc(c, x);
    return a >= c.total ? a - c.total : a;
  }
  int i = clamp(int(floor(x)), 0, n - 1);
  highp float a0 = kCA(c, i);
  highp float a1 = i + 1 < n ? kCA(c, i + 1) : c.total;
  return min(c.total, a0 + (a1 - a0) * (x - float(i)));
}

// Monotone unwrapped arc of an unwrapped ctrl.
highp float kArcU(KChain c, highp float x) {
  if (!c.closed) return kArcOfCtrl(c, x);
  highp float a = kRingArc(c, x);
  return a + c.total * float(kRingLap);
}

// The bake's arc -> ctrl map, by binary search (vertex stage; 13 steps
// cover 8192 controls).
highp float kCtrlOfArc(KChain c, highp float a) {
  int lo = 0;
  int hi = c.nCtrl - 1;
  for (int it = 0; it < 14; it++) {
    if (lo >= hi) break;
    int m = (lo + hi + 1) >> 1;
    if (kCA(c, m) <= a) lo = m;
    else hi = m - 1;
  }
  highp float a0 = kCA(c, lo);
  highp float a1 = lo < c.nCtrl - 1 ? kCA(c, lo + 1) : c.total;
  return float(lo) + (a1 > a0 ? min(1.0, (a - a0) / (a1 - a0)) : 0.0);
}

// kCtrlOfArc's exact answer (the largest slot whose arc is <= a) by a short
// walk from a nearby ctrl; the binary search when the walk would be long.
highp float kCtrlOfArcNear(KChain c, highp float a, highp float seed) {
  int n = c.nCtrl;
  int s = clamp(int(floor(seed)), 0, n - 1);
  bool ok = false;
  for (int it = 0; it < 8; it++) {
    if (s < n - 1 && kCA(c, s + 1) <= a) { s++; continue; }
    if (s > 0 && kCA(c, s) > a) { s--; continue; }
    ok = true;
    break;
  }
  if (!ok) return kCtrlOfArc(c, a);
  highp float a0 = kCA(c, s);
  highp float a1 = s < n - 1 ? kCA(c, s + 1) : c.total;
  return float(s) + (a1 > a0 ? min(1.0, (a - a0) / (a1 - a0)) : 0.0);
}

// The exact ctrl at arc a from an approximate one (fragment stage: the
// interpolated vertex ctrl is off by a fraction of a slot where a control
// breakpoint falls inside a quad): ring-aware slot walk, then the clamped
// fraction.
highp float kCtrlNear(KChain c, highp float a, highp float approx) {
  int n = c.nCtrl;
  int s = int(floor(approx));
  if (c.closed) s -= n * kLapOf(float(s), n);
  else s = clamp(s, 0, n - 1);
  highp float a0 = 0.0;
  highp float a1 = 0.0;
  for (int it = 0; it < 6; it++) {
    a0 = kCA(c, s);
    a1 = s + 1 < n ? kCA(c, s + 1) : c.total;
    highp float d = a - a0;
    if (c.closed) d -= c.total * floor(d / c.total + 0.5);
    if (d < 0.0) {
      if (!c.closed && s == 0) break;
      s = s == 0 ? n - 1 : s - 1;
    } else if (d >= a1 - a0) {
      if (!c.closed && s == n - 1) break;
      s = s + 1 == n ? 0 : s + 1;
    } else {
      break;
    }
  }
  highp float d = a - a0;
  if (c.closed) d -= c.total * floor(d / c.total + 0.5);
  highp float t = a1 > a0 ? clamp(d / (a1 - a0), 0.0, 1.0) : 0.0;
  return float(s) + t;
}

`;

// Vertex-stage declarations + main-body lines. aKey = (chain, sample
// index): the vertex's arc is exactly k * arcPer. Out: the chain header
// (flat, so fragments skip three fetches), the vertex's exact ctrl and its
// sample position, each as a WRAP PAIR (A wraps at 0/1, B at 0.5 - the
// gap_mask turn trick: across a closed ring's wrap quad one of them jumps,
// the fragment takes the other by fwidth).
export const PAINT_VERT_DECL = /* glsl */ `
in vec2 aKey;
out highp vec2 vCtrl;
out highp vec2 vSamp;
flat out highp vec4 vKC0;
flat out highp vec4 vKC1;
flat out highp vec4 vKG0;
// K620: a tapered root's (1 + table texel, sideSign, arcJ, ctrlJ), its
// sides' sections at their feet, and the spur's section at J. K905: only
// in a root program (withRoot below).
#ifdef K_ROOT
flat out highp vec4 vKR0;
out vec3 vKRC;
out vec3 vKRO;
flat out vec3 vKRJ;
#endif
// The vertex's section color (PAINT_VERT_MAIN; needs PAINT_SECTION_GLSL).
vec3 kVertSection;
`;
export const PAINT_VERT_MAIN = /* glsl */ `
  {
    int kch = int(aKey.x + 0.5);
    highp vec4 kc0 = kS(2 * kch);
    highp vec4 kc1 = kS(2 * kch + 1);
    highp vec4 kg0 = kG(int(kc1.x + 0.5));
    KChain kc = kChainOf(kch, kc0, kc1, kg0);
    highp float kctrl = kCtrlOfArc(kc, aKey.y * kc.arcPer);
    highp float kcf = kctrl / float(kc.nCtrl);
    vCtrl = vec2(kcf, kc.closed && kcf < 0.5 ? kcf + 1.0 : kcf);
    highp float ksf = aKey.y / float(kc.count);
    vSamp = vec2(ksf, kc.closed && ksf < 0.5 ? ksf + 1.0 : ksf);
    vKC0 = kc0;
    vKC1 = vec4(kc1.xyz, float(kch));
    vKG0 = kg0;
    kVertSection = knotSection(kc, kctrl);
#ifdef K_ROOT
    // K620: a tapered root (C1.w = 1 + its table's KGEOM texel; paint_math
    // kRootVertSection, kRootSpurSection).
    vKR0 = vec4(0.0);
    vKRC = vec3(0.0);
    vKRO = vec3(0.0);
    vKRJ = vec3(0.0);
    if (kc1.w > 0.5) {
      int kt = int(kc1.w + 0.5) - 1;
      highp vec4 kh0 = kG(kt);
      highp vec4 kh1 = kG(kt + 1);
      if (kh1.x > 0.0) {
        highp float kf = clamp(aKey.y * kc.arcPer / kh1.x, 0.0, 1.0) * (kh0.z - 1.0);
        int ki = min(int(kh0.z + 0.5) - 2, int(floor(kf)));
        highp vec4 ke = mix(kG(kt + 2 + 2 * ki), kG(kt + 4 + 2 * ki), kf - float(ki));
        int kbc = int(kh0.x + 0.5);
        highp vec4 kb1 = kS(2 * kbc + 1);
        KChain kb = kChainOf(kbc, kS(2 * kbc), kb1, kG(int(kb1.x + 0.5)));
        vKR0 = vec4(kc1.w, kh0.y, kh1.xy);
        vKRC = kSectionAtArc(kb, ke.x, -1.0);
        vKRO = kSectionAtArc(kb, ke.y, -1.0);
        vKRJ = kSectionAtArc(kc, kh1.x, -1.0);
      }
    }
#endif
  }
`;

// Fragment-stage declarations for PAINT_VERT_*'s varyings, and the
// per-fragment chain point: call kFragPoint at the TOP of main (fwidth).
export const PAINT_FRAG_DECL = /* glsl */ `
in highp vec2 vCtrl;
in highp vec2 vSamp;
flat in highp vec4 vKC0;
flat in highp vec4 vKC1;
flat in highp vec4 vKG0;
#ifdef K_ROOT
flat in highp vec4 vKR0;
in vec3 vKRC;
in vec3 vKRO;
flat in vec3 vKRJ;
#endif
`;
// The fragment's wrap-pair picks (uniform control flow), then its arc and
// approximate ctrl. Needs PAINT_DATA_GLSL.
export const PAINT_FRAG_LIB = /* glsl */ `
// x = arc along the chain, y = approximate ctrl (refine with kCtrlNear).
highp vec2 kFragPoint(KChain c) {
  highp vec2 cw = fwidth(vCtrl);
  highp vec2 sw = fwidth(vSamp);
  highp float cf = cw.y < 0.5 * cw.x ? vCtrl.y : vCtrl.x;
  highp float sf = sw.y < 0.5 * sw.x ? vSamp.y : vSamp.x;
  highp float arc = c.closed
    ? fract(sf) * c.total
    : min(sf * float(c.count) * c.arcPer, c.total);
  highp float ctrl = c.closed ? fract(cf) * float(c.nCtrl) : cf * float(c.nCtrl);
  return vec2(arc, ctrl);
}
KChain kFragChain() {
  return kChainOf(int(vKC1.w + 0.5), vKC0, vKC1, vKG0);
}
`;

// K620 THE ROOT'S PAINT (section fragment only; needs PAINT_FRAG_DECL;
// paint_math.ts kRootSection mirrors it line for line). A tapered root's
// fragment at root arc `a` (< arcJ): each side wears its stroke's SECTION at
// its foot (what the vertex sampled there, vKRC / vKRO), the centerline seam
// gets one pixel of coverage, and both blend into the spur's section at J
// (vKRJ) by the junction ramps' ease (kEase, uKSect.y). It replaces the
// fragment's base color BEFORE the FX, so the root's own FX apply once, as on
// every other chain: a stroke's FX sampled at the foot would cost two more
// inlined kFxColor calls in FXC's compile of section-rgb, the intro's
// critical path (K307), so the brief's FX fallback holds for every FX.
// K905: only a root program compiles it (withRoot below).
export const ROOT_FRAG_GLSL = /* glsl */ `
#ifdef K_ROOT
vec3 kRootSection(highp float a, highp float pxW) {
  int kt = int(vKR0.x + 0.5) - 1;
  highp float u = clamp(a / vKR0.z, 0.0, 1.0);
  highp float nr = kG(kt).z;
  highp float f = u * (nr - 1.0);
  int i0 = min(int(nr + 0.5) - 2, int(floor(f)));
  int ea = kt + 2 + 2 * i0;
  highp float hw = mix(kG(ea).z, kG(ea + 2).z, f - float(i0));
  highp float covC = clamp(0.5 + (vUV.y - 0.5) * vKR0.y * 2.0 * hw / pxW, 0.0, 1.0);
  highp float w = u + (u * u * (3.0 - 2.0 * u) - u) * uKSect.y;
  return mix(mix(vKRO, vKRC, covC), vKRJ, w);
}
#endif
`;

// K905 THE ROOT GATE. Every root line above, and the one call in each
// ribbon fragment, sits under `#ifdef K_ROOT`: a scene that paints no root
// (no chain has a root table, RibbonRenderer.rootPaint) draws programs
// compiled without them, so its vertices write none of the 13 vKR*
// components and neither branch exists. withRoot defines K_ROOT, which
// gives master's K620 code back token for token; the -root programs.
export const ROOT_DEFINE = "#define K_ROOT\n";
export function withRoot(src: string): string {
  const v = "#version 300 es\n";
  if (!src.startsWith(v)) throw new Error("withRoot: the source must open with #version 300 es");
  return v + ROOT_DEFINE + src.slice(v.length);
}

// The FX timing curves and the JOINT GATE (needs KNOT_UNIFORMS_GLSL +
// PAINT_CONST_GLSL only - the junction fans include just this, not the
// data library). Mirrors paint_math.ts line for line. K320 stage 1: the
// thread programs (section, arm strips) ship only PAINT_GATE_THREAD_GLSL
// (kSmooth + the FX curves kFxColor calls); the fan tail below (the FX
// weight / solidity chain and the joint gate) is junction-field's alone.
export const PAINT_GATE_THREAD_GLSL = /* glsl */ `
highp float kSmooth(highp float x) {
  highp float c = clamp(x, 0.0, 1.0);
  return c * c * (3.0 - 2.0 * c);
}

highp float kRainbowP(highp float age) {
  return age >= RAINBOW_HOLD + RAINBOW_FADE
    ? 0.0
    : 1.0 - kSmooth((age - RAINBOW_HOLD) / RAINBOW_FADE);
}

highp float kMaterialize(highp float age, int style) {
  highp float e = style == 3 ? DUST_FADE_IN : COMET_FADE_IN;
  return age >= e ? 1.0 : kSmooth(age / e);
}

`;
const PAINT_GATE_FAN_GLSL = /* glsl */ `
highp float kFxWeight(int style, highp float age) {
  if (style == 1) return kRainbowP(age);
  if (style == 2 || style == 3) return kMaterialize(age, style) - 1.0;
  return 0.0;
}

highp float kFxSolid(highp float w) {
  if (w < 0.0) return 1.0 + w;
  if (w > 0.0) return 1.0 - kSmooth((w - 0.06) / 0.34);
  return 1.0;
}

highp float kFanAlpha(highp float solid) {
  highp float a = kSmooth((solid - FAN_SOLID_START) / (1.0 - FAN_SOLID_START));
  return a >= 0.999 ? 1.0 : a;
}

// The joint gate (record header J1 = (tOn, tLast)).
highp float knotFanAlpha(highp vec4 J1) {
  if (uKFx.w < 0.5) return 1.0;
  if (uKFx.z < J1.x) return 0.0;
  return kFanAlpha(kFxSolid(kFxWeight(int(uKFx.x + 0.5), uKFx.z - J1.y)));
}
`;

// G2.1 REVEAL + APPEARANCE FX (needs PAINT_DATA_GLSL + KNOT_UNIFORMS_GLSL +
// PAINT_GATE_GLSL). Every function mirrors paint_math.ts line for line.
// The full gate (junction fans; pluck_overlay slices kSmooth out of it).
export const PAINT_GATE_GLSL = PAINT_GATE_THREAD_GLSL + PAINT_GATE_FAN_GLSL;

export const PAINT_FX_GLSL = /* glsl */ `
struct KIgn {
  bool hit;
  float tA;
  float cFrom;
  float dir;
  float t0;
  float rate;
  float tEnd;
  float span;
};

KIgn kIgnition(KChain c, highp float ctrl) {
  KIgn r;
  r.hit = false;
  r.tA = 1e9;
  r.cFrom = 0.0;
  r.dir = 1.0;
  r.t0 = 0.0;
  r.rate = 1.0;
  r.tEnd = 0.0;
  r.span = 0.0;
  int n = c.nCtrl;
  int sl = clamp(int(floor(ctrl)), 0, n - 1);
  highp vec4 I = kS(c.idx + sl);
  if (uKInk.y > 0.5) {
    int j = c.closed ? (sl + 1 == n ? 0 : sl + 1) : min(sl + 1, n - 1);
    highp float b = kS(c.idx + j).w;
    r.hit = true;
    r.tA = I.w + (b - I.w) * (ctrl - float(sl));
    return r;
  }
  if (I.y < -0.5) return r;
  // The slot's hint: its first touching source + (count - 1) / 8.
  int s0 = int(I.y);
  int cnt = int(fract(I.y) * 8.0 + 0.5) + 1;
  for (int k = 0; k < 4; k++) {
    if (k >= cnt) break;
    int s = s0 + k;
    if (s >= c.src0 + c.srcN) break;
    highp vec4 A = kR(2 * s);
    if (ctrl < A.x - 1e-4 || ctrl > A.y + 1e-4) continue;
    highp vec4 B = kR(2 * s + 1);
    highp float t = B.x + abs(ctrl - A.z) / B.y;
    // Near-ties (fronts leaving one junction, or meeting) go to the first
    // source scanned: an f32 ctrl must not flip the choice the CPU makes.
    if (t < r.tA - 1e-4) {
      r.hit = true;
      r.tA = t;
      r.cFrom = A.z;
      r.dir = A.w;
      r.t0 = B.x;
      r.rate = B.y;
      r.tEnd = B.z;
      r.span = B.w;
    }
  }
  return r;
}

highp float kWall(highp float tA) {
  highp vec4 k = uKKnots[0];
  for (int i = 1; i < 8; i++) {
    highp vec4 q = uKKnots[i];
    if (q.w < 0.5 || q.x > tA) break;
    k = q;
  }
  return k.y + (tA - k.x) * k.z;
}

highp float kFxTail(int st) {
  highp float t = st == 1 ? RAINBOW_HOLD + RAINBOW_FADE
    : st == 2 ? COMET_FADE_IN
    : st == 3 ? DUST_FADE_IN
    : BURN_RECOVER_END;
  return t + 0.02;
}

// The anim time the burn's hot head leaves a point (paint_math kHeadLeave).
highp float kHeadLeave(KChain c, KIgn g, highp float ctrl) {
  highp float aU = kArcU(c, ctrl) + g.dir * BURN_HOT_ARC;
  highp float ch;
  if (c.closed) {
    highp float n = float(c.nCtrl);
    highp float lap = floor(aU / c.total);
    highp float seed = lap > 0.0 ? 0.0 : lap < 0.0 ? n - 1.0 : ctrl - n * floor(ctrl / n);
    ch = kCtrlOfArcNear(c, aU - lap * c.total, seed) + lap * n;
  } else {
    ch = kCtrlOfArcNear(c, clamp(aU, 0.0, c.total), ctrl);
  }
  highp float t = g.t0 + g.dir * (ch - g.cFrom) / g.rate;
  return max(g.tA, min(g.tEnd, t));
}

highp float kBurnAge(KChain c, KIgn g, highp float ctrl) {
  return max(0.0, uKFx.z - kWall(kHeadLeave(c, g, ctrl)));
}

vec3 kBurn(vec3 rgb, highp float t, highp float k, bool roots) {
  if (t >= BURN_RECOVER_END) return rgb;
  if (roots) {
    highp float brown = 1.0 - kSmooth((t - ROOTS_START) / ROOTS_FADE);
    if (brown > 0.004) rgb += (vec3(0.35, 0.25, 0.18) - rgb) * brown;
    return rgb;
  }
  highp float heatW = 1.0 - kSmooth((t - 0.015) / 0.05);
  highp float heatY = kSmooth(t / 0.02) * (1.0 - kSmooth((t - 0.1) / 0.12));
  highp float ember = kSmooth(t / 0.08) * (1.0 - kSmooth((t - BURN_EMBER_END) / 0.25));
  highp float chr = kSmooth((t - BURN_EMBER_END * 0.55) / 0.25) *
    (1.0 - kSmooth((t - BURN_CHAR_END) / (BURN_RECOVER_END - BURN_CHAR_END)));
  rgb += (vec3(0.14, 0.11, 0.1) - rgb) * (chr * 0.92);
  if (ember > 0.01) {
    highp float spatial = 1.0 - chr;
    highp float fl = 0.5 +
      spatial * (0.3 * sin(uKFx2.x + k * 0.31) + 0.2 * sin(uKFx2.y + k * 0.83)) +
      (1.0 - spatial) * uKFx2.w;
    highp float e = ember * 0.85 * (1.0 - heatW * 0.7);
    rgb += (vec3(1.0 - 0.3 * fl, 0.54 - 0.35 * fl, 0.16 - 0.08 * fl) - rgb) * e;
  }
  if (heatY > 0.001) rgb += (vec3(1.0, 0.84, 0.3) - rgb) * heatY;
  if (heatW > 0.001) rgb += (vec3(1.0, 0.97, 0.88) - rgb) * heatW;
  return rgb;
}

// RAINBOW: p = appearance progress (1 = just appeared -> 0 = recovered).
// Sequence along a fading point: full stripes (6 bands across the ribbon,
// side = vUV.y), then a brief FADED WHITE wash, then the true section
// color - the two windows overlap so every handoff is a crossfade.
vec3 kRainbowBlend(vec3 base, highp float pIn, highp float side) {
  highp float p = min(pIn, 1.0);
  int bi = int(min(side, 0.99999) * 6.0);
  vec3 stripe = bi == 0 ? vec3(0.92, 0.15, 0.18)
    : bi == 1 ? vec3(1.0, 0.55, 0.08)
    : bi == 2 ? vec3(1.0, 0.88, 0.12)
    : bi == 3 ? vec3(0.12, 0.78, 0.3)
    : bi == 4 ? vec3(0.15, 0.42, 1.0)
    : vec3(0.58, 0.25, 0.95);
  highp float rb = smoothstep(0.30, 0.52, p);
  highp float wh = smoothstep(0.06, 0.26, p) * (1.0 - smoothstep(0.38, 0.60, p));
  base = mix(base, stripe, rb);
  return mix(base, vec3(0.93, 0.93, 0.95), wh * 0.6);
}

// FX applied to a material's color at a ribbon point (burn / roots tint;
// rainbow progress and materialize alpha come back through the outs).
// Revealed points only - the caller passes the ctrl and sample position.
vec3 kFxColor(KChain c, highp float ctrl, highp float kSample, vec3 rgb,
    out highp float pRain, out highp float alpha) {
  pRain = 0.0;
  alpha = 1.0;
  int st = int(uKFx.x + 0.5);
  if (uKFx.w < 0.5 || st == 0 || uKFx.z >= c.fxDone) return rgb;
  // A SETTLED SLOT (CTRLIDX .w = its latest source finish): identity.
  if (uKInk.y < 0.5) {
    int sl = clamp(int(floor(ctrl)), 0, c.nCtrl - 1);
    if (uKFx.z >= kWall(kS(c.idx + sl).w) + kFxTail(st)) return rgb;
  }
  KIgn g = kIgnition(c, ctrl);
  if (!g.hit || uKFx.y < g.tA) {
    // Ahead of the front (the tip taper's leading edge): materializing
    // styles stay transparent there, the rest wear no effect yet.
    if (st == 2 || st == 3) alpha = 0.0;
    return rgb;
  }
  if (st == 4 || st == 5) return kBurn(rgb, kBurnAge(c, g, ctrl), kSample, st == 5);
  highp float age = uKFx.z - kWall(g.tA);
  if (st == 1) pRain = kRainbowP(age);
  else alpha = kMaterialize(age, st);
  return rgb;
}
`;
// G2.2 SECTION COLOR (needs PAINT_DATA_GLSL + KNOT_UNIFORMS_GLSL). RUNS
// layout and semantics: paint_math.ts (knotSection), core/section_colors.
export const PAINT_SECTION_GLSL = /* glsl */ `
vec3 kHsl(highp float h, highp float s, highp float l) {
  highp float a = s * min(l, 1.0 - l);
  highp vec3 x = vec3(0.0, 8.0, 4.0) + h / 30.0;
  highp vec3 k = x - 12.0 * floor(x / 12.0);
  return l - a * max(vec3(-1.0), min(k - 3.0, min(9.0 - k, vec3(1.0))));
}

vec3 kGamut(highp float v) {
  highp float x = uKGamut.x + (v - 0.5) * uKGamut.y;
  return kHsl(x - 360.0 * floor(x / 360.0), uKGamut.z, uKGamut.w);
}

highp float kEase(highp float u) {
  return u + (u * u * (3.0 - 2.0 * u) - u) * uKSect.y;
}

// A run's section color at ctrl, given its slot's CTRLIDX texel and the
// run's 4 texels (knotSection after the lookup; kSectionAtArc reuses one
// fetch for two nearby ctrls of the same run).
vec3 kRunSection(KChain c, highp float ctrl, int sl, highp vec4 I,
    highp vec4 R0, highp vec4 R1, highp vec4 R2, highp vec4 R3) {
  int n = c.nCtrl;
  int fl = int(R1.w + 0.5);
  if ((fl & RF_NOISE) != 0) {
    int j = c.closed ? (sl + 1 == n ? 0 : sl + 1) : min(sl + 1, n - 1);
    return kGamut(I.z + (kS(c.idx + j).z - I.z) * (ctrl - float(sl)));
  }
  highp float cu = c.closed && ctrl < R0.x - 1e-4 ? ctrl + float(n) : ctrl;
  if ((fl & RF_SWEEP) != 0) {
    highp float t = clamp((cu - R0.x) / max(R0.y - R0.x, 1e-6), 0.0, 1.0);
    highp float v = R1.x + (R3.x - R1.x) * t;
    return (fl & RF_GAMUT) != 0 ? kGamut(v) : vec3(v, 0.0, 0.0);
  }
  highp float sp = R0.y - R0.x;
  highp float extra = uKSect.x * R2.w;
  highp float ra = (fl & RF_RAMP_A) != 0 ? min(0.5 * sp, R0.z + extra) : 0.0;
  highp float rb = (fl & RF_RAMP_B) != 0 ? min(0.5 * sp, R0.w + extra) : 0.0;
  highp float da = cu - R0.x;
  highp float db = R0.y - cu;
  highp float w = 0.0;
  highp vec3 far = R3.xyz;
  if (ra > 0.0 && da < ra) {
    w = 1.0 - kEase(clamp(da / ra, 0.0, 1.0));
    far = R1.xyz;
  } else if (rb > 0.0 && db < rb) {
    w = 1.0 - kEase(clamp(db / rb, 0.0, 1.0));
  }
  highp vec3 col = R2.xyz + (far - R2.xyz) * w;
  return (fl & RF_GAMUT) != 0 ? kGamut(col.x) : col;
}

vec3 knotSection(KChain c, highp float ctrl) {
  int sl = clamp(int(floor(ctrl)), 0, c.nCtrl - 1);
  highp vec4 I = kS(c.idx + sl);
  int b = int(uKBase.x + 0.5) + 4 * int(I.x + 0.5);
  return kRunSection(c, ctrl, sl, I, kS(b), kS(b + 1), kS(b + 2), kS(b + 3));
}
// The RIBBON's section color at arc a: the section at the two bracketing
// samples' ctrls (what the vertex shader evaluates there), lerped - joinery
// must match the ribbons across their whole width (render lore). seed = a
// ctrl near a (< 0: none). kSecK0 returns the first sample's ctrl.
highp float kSecK0;
vec3 kSectionAtArc(KChain c, highp float a, highp float seed) {
  highp float total = c.total;
  int count = c.count;
  if (!(total > 0.0) || count < 2) {
    kSecK0 = 0.0;
    return knotSection(c, 0.0);
  }
  int k0;
  int k1;
  highp float fr;
  if (c.closed) {
    highp float an = kWrap(a, total);
    highp float f = an / total * float(count);
    highp float fl = floor(f);
    k0 = int(fl) % count;
    k1 = (k0 + 1) % count;
    fr = f - fl;
  } else {
    highp float an = clamp(a, 0.0, total);
    highp float f = an / total * float(count - 1);
    highp float fl = floor(f);
    k0 = min(int(fl), count - 1);
    k1 = min(count - 1, k0 + 1);
    fr = f - fl;
  }
  highp float A0 = float(k0) * c.arcPer;
  highp float c0 = seed >= 0.0 ? kCtrlOfArcNear(c, A0, seed) : kCtrlOfArc(c, A0);
  // The next sample's ctrl: in the same slot (the usual case) it is the
  // same closed form kCtrlOfArc ends with - no second walk.
  int q0 = clamp(int(floor(c0)), 0, c.nCtrl - 1);
  highp float qa0 = kCA(c, q0);
  highp float qa1 = q0 < c.nCtrl - 1 ? kCA(c, q0 + 1) : c.total;
  highp float A1 = float(k1) * c.arcPer;
  highp float c1 = k1 == 0
    ? kCtrlOfArc(c, 0.0)
    : A1 < qa1 && qa1 > qa0 && A1 >= qa0
      ? float(q0) + min(1.0, (A1 - qa0) / (qa1 - qa0))
      : kCtrlOfArcNear(c, A1, c0);
  kSecK0 = c0;
  // Both samples usually sit in one run: fetch it once.
  int n = c.nCtrl;
  int sl0 = clamp(int(floor(c0)), 0, n - 1);
  int sl1 = clamp(int(floor(c1)), 0, n - 1);
  highp vec4 I0 = kS(c.idx + sl0);
  highp vec4 I1 = sl1 == sl0 ? I0 : kS(c.idx + sl1);
  int b = int(uKBase.x + 0.5) + 4 * int(I0.x + 0.5);
  highp vec4 R0 = kS(b);
  highp vec4 R1 = kS(b + 1);
  highp vec4 R2 = kS(b + 2);
  highp vec4 R3 = kS(b + 3);
  vec3 s0 = kRunSection(c, c0, sl0, I0, R0, R1, R2, R3);
  vec3 s1 = int(I1.x + 0.5) == int(I0.x + 0.5)
    ? kRunSection(c, c1, sl1, I1, R0, R1, R2, R3)
    : knotSection(c, c1);
  return mix(s0, s1, fr);
}
`;
// G2.3 GAMEPLAY PAINT (needs PAINT_DATA_GLSL + KNOT_UNIFORMS_GLSL +
// PAINT_FX_GLSL). KPAINT layout and semantics: paint_math.ts (kPaintAt).
// K1139 S3b: the one crest field (paint_math.ts kPulseCrest), shared by
// the arms (kPulseV in the paint core) and the junction fan's pulse
// bands (junction_field.ts), which carry no paint items of their own:
// the band holds distJ, inward and hover, so the fan evaluates this at
// dG = distJ + tau with endWin 1. Needs
// KNOT_UNIFORMS_GLSL + PAINT_CONST_GLSL + kSmooth
//
// (PAINT_GATE_THREAD), all of which precede it in every program
// that includes it.
export const PULSE_CREST_GLSL = /* glsl */ `
// The pulse trains' reach window (K75): full strength out to reach - fade
// from the junction, smoothly gone at reach. The hover stops there too
// (K93).
highp float kReachWin(highp float d) {
  highp float f = max(uKReach.y, 1e-4);
  return 1.0 - kSmooth((d - (uKReach.x - f)) / f);
}
// K111 stage 4 (K265): High contrast's highlight prototype, uKBase.y. 0 =
// today's pulses: every prototype branch is skipped and the paint is
// master's. 1 contrast, 2 outline, 3 chevrons (kComposePaintAcross). The
// CPU mirror draws the pulses whatever the id (prototypes skip parity,
// K152 (3); the picked look gets its mirror in stage 5).
int kHcLook() {
  return int(uKBase.y + 0.5);
}

// Brightness at global distance dG; bumpK scales the crest trains (1 on
// the arms, faded to 0 at a two-ended arm's ridge). A High
// contrast prototype has no trains and no breath: one steady level out
// to the reach (the looks shape it; prototypes skip mirror parity).
// K1139 light-on: one crest train's bump at raw phase raw (the main train
// and a crossfading ghost share it).
// K1139 light-on: a distance from the head as a distance from a move's
// dot (uKHead.z, the dot's arc left to the head; 0 at rest): a WALK row
// lies past the dot, any other row past the head; an OUT row keeps its
// old head's.
highp float kDotDist(highp float x, int pf) {
  return (pf & ${PULSE_FLAG.WALK}) != 0 ? abs(x - uKHead.z) : (pf & ${PULSE_FLAG.OUT}) != 0 ? x : x + uKHead.z;
}
highp float kCrestBump(highp float raw, highp float dG, int pf) {
  highp float s = uKPulse.z;
  highp float ph = raw - s * floor(raw / s);
  highp float dist = min(ph, s - ph);
  highp float dC = kDotDist(max(0.0, dG - (ph <= s - ph ? ph : ph - s)), pf);
  return max(0.0, 1.0 - dist / CREST_WIDTH) * (uKHead.x > 0.5 ? 1.0 : min(1.0, dC / CREST_RAMP));
}
// K1139 light-on: pf, born and psi are the row's fade across a move
// (paint_const PULSE_FLAG; T1.y, T1.x, T1.w): f eases 0 -> 1 from born on
// the uKHead.y clock. XF fades the crest train in over the floor from its
// GHOST (or from none); OUT fades the whole row out, its train held at
// raw offset psi; any other fading row fades in whole. The floor, the
// reach and the crests' ramp read from the moving dot (kDotDist); the
// crests' phase keeps dG.
highp float kPulseCrestF(highp float dG, bool inward, bool hovered, highp float endWin, highp float bumpK, int pf, highp float born, highp float psi) {
  highp float dF = kDotDist(dG, pf);
  if (kHcLook() != 0) return endWin * uKPulse.w * kReachWin(dF);
  highp float f = born > 0.5 ? kSmooth((uKHead.y - born) / PULSE_FADE_IN) : 1.0;
  bool isXf = (pf & ${PULSE_FLAG.XF}) != 0;
  bool isOut = (pf & ${PULSE_FLAG.OUT}) != 0;
  highp float whole = isXf ? 1.0 : isOut ? 1.0 - f : f;
  if (hovered) return endWin * uKPaint.w * kReachWin(dF) * whole;
  // bumpK (a ridge's fade) dims the new train only: a ghost is the old one.
  highp float bump = kCrestBump((inward ? dG + uKPulse.x : dG - uKPulse.y) + (isOut ? psi : 0.0), dG, pf) * bumpK;
  if (isXf) {
    highp float g = (pf & ${PULSE_FLAG.GHOST}) != 0
      ? kCrestBump(dG + ((pf & ${PULSE_FLAG.GHOST_IN}) != 0 ? uKPulse.x : -uKPulse.y) + psi, dG, pf)
      : 0.0;
    bump = g + (bump - g) * f;
  }
  highp float fl = (PULSE_FLOOR + PULSE_CORE_BOOST * max(0.0, 1.0 - dF / PULSE_CORE_RADIUS)) *
    max(0.0, 1.0 - dF / PULSE_FLOOR_REACH);
  return min(1.0, (fl + bump * 0.9) * endWin) * uKPulse.w * kReachWin(dF) * whole;
}
highp float kPulseCrestK(highp float dG, bool inward, bool hovered, highp float endWin, highp float bumpK) {
  return kPulseCrestF(dG, inward, hovered, endWin, bumpK, 0, 0.0, 0.0);
}
highp float kPulseCrest(highp float dG, bool inward, bool hovered, highp float endWin) {
  return kPulseCrestK(dG, inward, hovered, endWin, 1.0);
}
`;

const PAINT_PAINT_CORE_GLSL = /* glsl */ `
// kReachWin, kHcLook and the crest itself live in PULSE_CREST_GLSL
// (above), which paintCore prepends: the fan shader includes that chunk
// without the paint items.
highp float kGoldU(highp float p) {
  return p >= 1.0 ? 121.0 / 256.0 : p <= 0.0 ? 115.0 / 256.0 : (115.0 + 6.0 * p) / 256.0;
}

// The choice band's pulse distance (world arc from the junction) and pixel
// size at this pixel, for the chevrons (kPaintAt sets them with st.z).
highp float kHcD;
highp float kHcPx;
// K137 fray (4.3's look, prototype; mirror/parity wait for Levi's pick):
// the strongest FRAY item's coverage at this pixel. SECTION_FRAG (the
// ribbons) narrows and desaturates on it; other programs ignore it.
highp float kFrayHere = 0.0;
@TELE_DECL@
// K1139 flip: paint_math kPulseXF (old light at xO into the new at dG)
highp float kFl(highp float x) { return (PULSE_FLOOR + PULSE_CORE_BOOST * max(0.0, 1.0 - x / PULSE_CORE_RADIUS)) * max(0.0, 1.0 - x / PULSE_FLOOR_REACH); }
highp float kPulseXF(highp float dG, bool inward, bool hovered, highp float endWin, highp float bumpK, int pf, highp float born, highp float psi, highp float xO) {
  if ((pf & ${PULSE_FLAG.MAP | PULSE_FLAG.XF}) != ${PULSE_FLAG.MAP | PULSE_FLAG.XF} || kHcLook() != 0) return kPulseCrestF(dG, inward, hovered, endWin, bumpK, pf, born, psi);
  highp float f = born > 0.5 ? kSmooth((uKHead.y - born) / PULSE_FADE_IN) : 1.0;
  highp float wO = kReachWin(xO), wN = kReachWin(dG);
  if (hovered) return endWin * uKPaint.w * mix(wO, wN, f);
  highp float g = (pf & ${PULSE_FLAG.GHOST}) != 0 ? kCrestBump(dG + ((pf & ${PULSE_FLAG.GHOST_IN}) != 0 ? uKPulse.x : -uKPulse.y) + psi, xO, ${PULSE_FLAG.OUT}) : 0.0;
  highp float n = kCrestBump(inward ? dG + uKPulse.x : dG - uKPulse.y, dG, pf) * bumpK;
  return mix(min(1.0, (kFl(xO) + g * 0.9) * endWin) * wO, min(1.0, (kFl(kDotDist(dG, pf)) + n * 0.9) * endWin) * wN, f) * uKPulse.w;
}
// K1139 light-on: pf, born, psi are the row's fade (kPulseCrestF).
highp float kPulseV(highp float d, highp float span, bool inward, bool hovered, highp float dist0, bool cont, int pf, highp float born, highp float psi, highp float mapE) {
  if (d < 0.0 || d > span) return 0.0;
  highp float endWin = cont ? 1.0 : clamp((span - d) / PULSE_END_WINDOW, 0.0, 1.0);
  return kPulseXF(dist0 + d, inward, hovered, endWin, 1.0, pf, born, psi, mapE + ((pf & ${PULSE_FLAG.MAP_NEG}) != 0 ? -d : d));
}
// K1139 S4: lit from both ends; trains fade to the floor at the ridge.
// Light-on stage 2: an XF row's ghost (offset psi, T1.z) runs along gA over
// the whole run, the old train it crossfades from being one-ended.
highp float kPulseV2(highp float d, highp float span, highp float dA, highp float dB, bool inA, bool inB, bool hov, highp float bK, int pf, highp float born, highp float psi, highp float mapE) {
  if (d < 0.0 || d > span) return 0.0;
  highp float gA = dA + d;
  highp float gB = dB + span - d;
  bK *= min(1.0, abs(gA - gB) * ${(0.5 / PULSE_RIDGE_FADE).toFixed(4)});
  bool sA = gA <= gB;
  highp float gP = (pf & ${PULSE_FLAG.XF}) != 0 ? psi + (sA ? 0.0 : gA - gB) : 0.0;
  return kPulseXF(sA ? gA : gB, sA ? inA : inB, hov, 1.0, bK, pf, born, gP, mapE + ((pf & ${PULSE_FLAG.MAP_NEG}) != 0 ? -d : d));
}

highp float kRingDist(highp float a, highp float b, highp float total, bool closed) {
  highp float d = abs(a - b);
  return closed ? min(d, total - d) : d;
}

highp float kCov(highp float sd, highp float px) {
  if (!(px > 0.0)) return sd >= 0.0 ? 1.0 : 0.0;
  return clamp(sd / px + 0.5, 0.0, 1.0);
}

// The hover glow across the ribbon (K145, K111 stage 3; side = vUV.y, the
// edges at 0 and 1): 1 at either edge, fading out smoothly to 0 at the
// hoverGlowWidth param's share of the half-width in from it (K111 stage 4,
// K264). The width arrives as a scale on RIM_EDGE (its default), not as a
// divisor: at the default the scale is exactly 1, so the shader divides by
// the same constant as before the slider, however a compiler folds it.
highp float kRimAcross(highp float side) {
  highp float e = abs(2.0 * side - 1.0);
  return 1.0 - kSmooth((1.0 - e) / RIM_EDGE * uKGold.w);
}

// K813: the telegraph rims' own across shape (uKHlHover.w = 1 /
// telegraphWidth, so 1 reads exactly as the rims did at the default).
highp float kTeleAcross(highp float side) {
  highp float e = abs(2.0 * side - 1.0);
  return 1.0 - kSmooth((1.0 - e) / RIM_EDGE * uKHlHover.w);
}

// (p, band, v, rim): the gold ramp amount, a pulse band and its strength,
// and the hover glow along the thread (K145; kRimAcross shapes it across).
highp vec4 kPaintAt(KChain c, highp float ctrl, highp float arc, highp float px) {
  highp vec4 st = vec4(0.0);
  kFrayHere = 0.0;
  if (uKPaint.x < 0.5) return st;
  int n = c.nCtrl;
  int sl = clamp(int(floor(ctrl)), 0, n - 1);
  highp vec4 I = kP(c.idx + sl);
  int first = int(I.x + 0.5);
  int cnt = int(I.y + 0.5);
  highp float total = c.total;
  int refBase = int(uKPaint.y + 0.5);
  int itemBase = int(uKPaint.z + 0.5);
  for (int k = 0; k < 32; k++) {
    if (k >= cnt) break;
    int r = first + k;
    highp vec4 rt = kP(refBase + (r >> 2));
    int j = r & 3;
    int item = int((j == 0 ? rt.x : j == 1 ? rt.y : j == 2 ? rt.z : rt.w) + 0.5);
    highp vec4 T0 = kP(itemBase + 2 * item);
    highp vec4 T1 = kP(itemBase + 2 * item + 1);
    int type = int(T0.x + 0.5);
    if (type == PI_SPAN) {
      highp float a0 = kArcOfCtrl(c, T0.y);
      highp float a1 = kArcOfCtrl(c, T0.z);
      bool wraps = c.closed && a1 <= a0 && T0.z > T0.y;
      bool inside = wraps ? (arc >= a0 || arc <= a1) : (arc >= a0 && arc <= a1);
      highp float dEdge = min(kRingDist(arc, a0, total, c.closed), kRingDist(arc, a1, total, c.closed));
      highp float cov = kCov(inside ? dEdge : -dEdge, px);
      if (cov <= 0.0) continue;
      highp float p = 1.0;
      if (T0.w < 1.0 || T1.x < 1.0) {
        highp float spanLen = max(wraps ? total - a0 + a1 : a1 - a0, 1e-9);
        highp float da = wraps && arc < a0 ? total - a0 + arc : arc - a0;
        p = T0.w + (T1.x - T0.w) * clamp(da / spanLen, 0.0, 1.0);
      }
      st.x += (p - st.x) * cov;
    } else if (type == PI_CAP) {
      highp float pc = T0.w;
      if (!(kGoldU(pc) > kGoldU(st.x))) continue;
      highp float d = kRingDist(arc, kArcOfCtrl(c, T0.y), total, c.closed);
      highp float cov = kCov(T1.z - d, px);
      if (cov <= 0.0) continue;
      st.x += (pc - st.x) * cov;
    } else if (type == PI_PULSE) {
      int flags = int(T1.y + 0.5);
      // K1139 flip: PULSE_MAP
      highp float mapE = float(flags >> ${PULSE_MAP.SHIFT}) * ${(1 / PULSE_MAP.RES).toFixed(4)} + ${PULSE_MAP.LO.toFixed(1)};
      flags &= ${PULSE_MAP.UNIT - 1};
      highp float aJ = kArcOfCtrl(c, T0.y);
      highp float aF = kArcOfCtrl(c, T0.z);
      bool dirPos;
      highp float span;
      if (c.closed) {
        // Unwrapped (K299): a run that goes once around has span = total.
        dirPos = T0.z > T0.y;
        highp float uJ = kArcU(c, T0.y);
        highp float uF = kArcU(c, T0.z);
        span = dirPos ? uF - uJ : uJ - uF;
      } else {
        dirPos = aF >= aJ;
        span = abs(aF - aJ);
      }
      if (span <= 1e-6) continue;
      highp float d;
      if (c.closed) {
        d = kWrap(dirPos ? arc - aJ : aJ - arc, total);
      } else {
        d = dirPos ? arc - aJ : aJ - arc;
      }
      bool inwP = (flags & IF_INWARD) != 0;
      bool hovP = (flags & IF_HOVER) != 0;
      highp float v = (flags & ${PULSE_FLAG.TWO}) != 0
        ? kPulseV2(d, span, T0.w, T1.w, inwP, (flags & ${PULSE_FLAG.INWARD_B}) != 0, hovP, 1.0, flags, T1.x, T1.z, mapE)
        : kPulseV(d, span, inwP, hovP, T0.w, T1.z > 0.5, flags, T1.x, T1.w, mapE);
      if (v > PULSE_MIN_V) {
        // 2 = a hovered choice under a High contrast prototype (K111 stage
        // 4), which the looks draw apart; anything over 0.5 is a band.
        st.y = kHcLook() != 0 && (flags & IF_HOVER) != 0 ? 2.0 : 1.0;
        st.z = v;
        kHcD = d;
        kHcPx = px;
      }
    } else if (type == PI_RIM) {
      highp float u0 = kArcU(c, T0.y);
      highp float u1 = kArcU(c, T0.z);
      highp float u = arc;
      if (c.closed) u = u0 + kWrap(arc - u0, total);
      if (u < u0 || u > u1) continue;
      // K298: its own length (uKSect.z, not the pulses' reach) and end
      // fade (uKSect.w, not the fixed RIM_END_FADE).
      highp float d = abs(u - kArcU(c, uKReach.w));
      highp float dEnd = min(u - u0, u1 - u);
      highp float fade = clamp(RIM_END_SHARE * (0.5 * (u1 - u0) - T0.w), 1e-4, max(uKSect.w, 1e-4));
      highp float g = uKReach.z * (1.0 - kSmooth(d / max(uKSect.z, 1e-4))) *
        kSmooth((dEnd - T0.w) / fade);
      st.w = max(st.w, g);
    } else if (type == ${PAINT_ITEM_FRAY}) {
      highp float fa0 = kArcOfCtrl(c, T0.y);
      highp float fa1 = kArcOfCtrl(c, T0.z);
      bool fWraps = c.closed && fa1 <= fa0 && T0.z > T0.y;
      bool fInside = fWraps ? (arc >= fa0 || arc <= fa1) : (arc >= fa0 && arc <= fa1);
      highp float fEdge = min(kRingDist(arc, fa0, total, c.closed), kRingDist(arc, fa1, total, c.closed));
      highp float fCov = kCov(fInside ? fEdge : -fEdge, px);
      if (fCov > 0.0) kFrayHere = max(kFrayHere, fCov * T0.w);
    }@TELE_ITEM@
  }
  return st;
}

highp float kGlow(KChain c, highp float ctrl) {
  // Palette mode only (knot mode marks its tips with discs), interval
  // modes only, never under burn / roots (their tint IS the frontier).
  if (uKBase.w < 0.5 || uKFx2.z < 0.5 || uKInk.y > 0.5) return 0.0;
  int stl = int(uKFx.x + 0.5);
  if (stl == 4 || stl == 5) return 0.0;
  highp float t = uKFx.y;
  int n = c.nCtrl;
  int sl = clamp(int(floor(ctrl)), 0, n - 1);
  highp float hint = kS(c.idx + sl).y;
  if (hint < -0.5) return 0.0;
  int s0 = int(hint);
  int cnt = int(fract(hint) * 8.0 + 0.5) + 1;
  highp float glowArc = uKShape.z;
  highp float hold = uKShape.w;
  highp float aU = kArcU(c, ctrl);
  highp float g = 0.0;
  for (int k = 0; k < 4; k++) {
    if (k >= cnt) break;
    int s = s0 + k;
    if (s >= c.src0 + c.srcN) break;
    highp vec4 A = kR(2 * s);
    if (ctrl < A.x - 1e-4 || ctrl > A.y + 1e-4) continue;
    highp vec4 B = kR(2 * s + 1);
    highp float prog = (t - B.x) * B.y;
    if (prog <= 0.0 || prog >= B.w) continue;
    highp float tA = B.x + abs(ctrl - A.z) / B.y;
    if (t < tA) continue;
    highp float d = abs(kArcU(c, A.z + A.w * prog) - aU);
    if (d > glowArc) continue;
    g = max(g, d <= hold ? 1.0 : 1.0 - (d - hold) / (glowArc - hold));
  }
  return g;
}

// The paint over section S: the gold ramp gives the thread's own paint
// color (traveled gold, a trail fade, a cap), then a pulse band or the
// reveal glow (the stronger) brightens THAT color toward white. K75: the
// retired strip picked a band FAMILY per pulse arm (gold -> white on
// traveled arms, S -> white elsewhere), so an inbound crest on a fading
// trail drew gold bands over the faded thread; composed this way a crest
// meets the thread's paint at its edges whatever the paint is. Where the
// paint is pure gold or pure section color (gold mode) it equals the old
// bands.
vec3 kComposePaint(vec3 S, highp vec4 st, highp float glow) {
  vec3 under = S + (uKGold.rgb - S) * clamp(st.x, 0.0, 1.0);
  highp float band = st.y > 0.5 ? st.z : 0.0;
  highp float v = max(band, glow);
  // K813: the band brightens toward the pulse color (white, as today,
  // unless pulseColor says otherwise); the reveal glow keeps white.
  vec3 tgt = band >= glow ? uKHlPulse.rgb : vec3(1.0);
  return under + (tgt - under) * (K_BAND * clamp(v, 0.0, 1.0));
}

// The hover glow over a painted color (K298): the same whitening as a
// band's, applied after the paint, so a hovered choice shows both. Over a
// color kComposePaint whitened by nothing it is exactly that whitening.
vec3 kRimOver(vec3 c, highp float rim) {
  // K813: toward the hover color (white, as today, by default).
  return c + (uKHlHover.rgb - c) * (K_BAND * clamp(rim, 0.0, 1.0));
}

`;
const PAINT_HC_GLSL = /* glsl */ `
// A High contrast prototype's choice (K111 stage 4): the paint goes toward
// the pattern's gray "white" (0 black, 1 white) by the band's strength,
// whatever its hue, and the reveal glow brightens the result as in
// kComposePaint.
vec3 kHcCompose(vec3 S, highp vec4 st, highp float glow, highp float white) {
  vec3 under = S + (uKGold.rgb - S) * clamp(st.x, 0.0, 1.0);
  highp float v = clamp(st.z, 0.0, 1.0);
  vec3 c = under + (vec3(white) - under) * v;
  return c + (vec3(1.0) - c) * (K_BAND * clamp(glow, 0.0, 1.0));
}

`;
const PAINT_ACROSS_GLSL = /* glsl */ `
// The paint on a RIBBON (side = vUV.y, the edges at 0 and 1):
// kComposePaint, except a choice under a High contrast prototype (K111
// stage 4). 1 CONTRAST: white with a black center line. 2 OUTLINE: a black
// core between white edges. 3 CHEVRONS: black and white chevrons pointing
// away from the junction. A hovered choice is solid white under each; the
// hover rim composes over the result (kRimOver, K298).
vec3 kComposePaintAcross(vec3 S, highp vec4 st, highp float glow, highp float side) {
  int look = kHcLook();
  if (look == 0 || st.y < 0.5) return kComposePaint(S, st, glow);
  if (st.y > 1.5) return kHcCompose(S, st, glow, 1.0);
  highp float e = abs(2.0 * side - 1.0);
  highp float white;
  if (look == 1) {
    white = clamp((e - HC_LINE) / HC_LINE_SOFT + 0.5, 0.0, 1.0);
  } else if (look == 2) {
    white = clamp((e - HC_CORE) / HC_CORE_SOFT + 0.5, 0.0, 1.0);
  } else {
    highp float u = (kHcD - HC_CHEV_LEAN * (1.0 - e)) / HC_CHEV_PERIOD;
    highp float sd = (0.25 - abs(fract(u) - 0.5)) * HC_CHEV_PERIOD;
    white = clamp(sd / max(kHcPx, 1e-4) + 0.5, 0.0, 1.0);
  }
  return kHcCompose(S, st, glow, white);
}

uniform vec4 uKTele;
vec3 kTeleOver(vec3 c, highp float t) {
  return c + (uKTele.rgb - c) * clamp(t, 0.0, 1.0);
}

`;
const PAINT_FLAT_GLSL = /* glsl */ `
// The paint where there is no across coordinate (the arm strips the
// junction webs and fans read): kComposePaint, except that a High contrast
// prototype's choice is flat white there (K111 stage 4).
vec3 kComposePaintFlat(vec3 S, highp vec4 st, highp float glow) {
  if (kHcLook() == 0 || st.y < 0.5) return kComposePaint(S, st, glow);
  return kHcCompose(S, st, glow, 1.0);
}
`;

// K525: the turn minotaur's telegraph rims, ribbon-only. kTele is the
// strongest TELE item's alpha times its end ramps along the thread at this
// pixel (0 where no item covers it: the global's initializer zeroes it for
// each fragment, and the section calls kPaintAt once). A piece is [c0, c1]
// unwrapped, T0 = (TELE, c0, c1, alpha), T1 = (gap0, gap1, fade0, fade1):
// each end has its own gap (the web's reach at a junction end, 0 mid-run)
// and fade, the fade clamped as the hover rim's is, so a short piece still
// glows in full mid-piece; no hover-point falloff. The id is a literal
// (paint_const.ts PAINT_ITEM_TELE is not a PAINT_ITEM, so the constant block
// the webs and plucks include keeps its text). SECTION_FRAG shapes kTele
// across (kRimAcross), scales it by uKTele.w and mixes toward uKTele.rgb
// (kTeleOver, in the ribbon-only PAINT_ACROSS_GLSL) after the paint and
// before the hover glow's kRimOver, so a hovered run on the route shows
// both. The arm strips (webs, fans) draw no rim, as for the hover glow, so
// their form leaves both chunks out and keeps its text byte for byte (K320:
// a program never carries what it never calls). Mirror: paint_math.ts.
// RIDING (K654, K324 stage 2): a NEGATIVE fade marks the end that rides
// uKTeleAt.x, the walking minotaur's spot as an unwrapped ctrl on the
// piece's run (telegraph_route.ts `ride`): the piece holds its whole run,
// so the KPAINT index lists every sample the spot can reach, and that end's
// ctrl is replaced by the uniform; the fade's size is its magnitude. A
// walking minotaur thus rewrites no texel until it changes runs.
const TELE_DECL_GLSL = "highp float kTele = 0.0;\nuniform vec4 uKTeleAt;";
const TELE_ITEM_GLSL = /* glsl */ ` else if (type == ${PAINT_ITEM_TELE}) {
      highp float u0 = kArcU(c, T1.z < 0.0 ? uKTeleAt.x : T0.y);
      highp float u1 = kArcU(c, T1.w < 0.0 ? uKTeleAt.x : T0.z);
      highp float u = c.closed ? u0 + kWrap(arc - u0, total) : arc;
      if (u < u0 || u > u1) continue;
      highp float hl = 0.5 * (u1 - u0);
      highp float f0 = clamp(RIM_END_SHARE * (hl - T1.x), 1e-4, max(abs(T1.z), 1e-4));
      highp float f1 = clamp(RIM_END_SHARE * (hl - T1.y), 1e-4, max(abs(T1.w), 1e-4));
      kTele = max(kTele, T0.w * min(kSmooth((u - u0 - T1.x) / f0), kSmooth((u1 - u - T1.y) / f1)));
    }`;
const paintCore = (tele: boolean): string =>
  (PULSE_CREST_GLSL + PAINT_PAINT_CORE_GLSL).replace("@TELE_DECL@", tele ? TELE_DECL_GLSL : "").replace(
    "@TELE_ITEM@",
    tele ? TELE_ITEM_GLSL : ""
  );

// K320 stage 1: per-consumer paint forms. The full library (probes and
// censuses quote it); the ribbons ship it without kComposePaintFlat (they
// compose across the ribbon), the arm strips without kComposePaintAcross.
export const PAINT_PAINT_GLSL = paintCore(true) + PAINT_HC_GLSL + PAINT_ACROSS_GLSL + PAINT_FLAT_GLSL;
export const PAINT_PAINT_RIBBON_GLSL = paintCore(true) + PAINT_HC_GLSL + PAINT_ACROSS_GLSL;
export const PAINT_PAINT_STRIP_GLSL = paintCore(false) + PAINT_HC_GLSL + PAINT_FLAT_GLSL;
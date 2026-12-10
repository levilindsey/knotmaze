// G3-1 SHARED SDF GEOMETRY (K8; design: docs/design/G3G4_sdf_geometry.md
// sections 2.4 and 3.1, brief docs/design/K8_G3-1.md). The one place the
// gap search's shader helpers and their CPU mirrors live: sampAt over the
// G3 SAMP table (samp_table.ts: two samples per RGBA32F texel, ROW_W 1024)
// and the fabricUniforms group, which carries the gap globals that row 0
// of the old GAP texture held (G1's "drop the globals fetch" lever).
//
// uFabricGap = (gapEnabled, gapProbeTint, bruteForce, junctionCutReach):
// set by GapMaskTable.setEnabled (enabled / tint) and by probes (bruteForce: the
// search ignores its chunk bounds and its sure2 early exit, so a
// brute-force against pruned A/B on one page must read 0 px apart).
// junctionCutReach (K832) is the border look's junction cut distance
// (setFabricJunctionCut, from PaintState.tickPaint).
// Every program that includes GAP_FRAG_LIB (the section program and its
// explore variant, the junction fans, the still pluck) binds uSamp and
// fabricUniforms through bindGap's one binding list
// (ribbon/ribbon_shader.ts).

import { UniformGroup } from "pixi.js";
import type { BufferImageSource } from "pixi.js";
import { FloatRows, ROW_W } from "./float_rows";

// GLSL: the SAMP fetch and the gap globals. Included by gap_mask.ts's
// GAP_FRAG_LIB, so every gap reader declares them exactly once.
export const FABRIC_GLSL = /* glsl */ `
uniform highp sampler2D uSamp;
uniform vec4 uFabricGap;
vec2 sampAt(int i) {
  int t = i >> 1;
  vec4 q = texelFetch(uSamp, ivec2(t & ${ROW_W - 1}, t >> 10), 0);
  return (i & 1) == 0 ? q.xy : q.zw;
}
`;

// K832: the border look's junction cut, interpolated ONLY into the two
// ribbon fragments (the fan and pluck programs never call it, so their
// texts keep their bytes - the K320 rule). Within the junction fan's
// reach (uFabricGap.w, world arc along the chain; 0 = no wedge fans to
// meet) of a FUSED chain end, the ribbon material belongs to the fan:
// its wedge rim is the outline there, so the ribbon's own edge strokes
// end at the rim instead of converging on the centre as interior
// spokes. caps is the G3 CHAIN texel 0 (z/w = capStart/capEnd, +4
// where that end is fused; samp_table.ts capWithFused). Returns 0
// outside the cut, 1 at the end, with a one-pixel ramp at the reach.
export const JUNCTION_CUT_GLSL = /* glsl */ `
float kJunctionCut(bool closed, float total, float arc, vec4 caps, float pxW) {
  float reach = uFabricGap.w;
  if (closed || reach <= 0.0) return 0.0;
  float d = 1e9;
  if (caps.z >= 4.0) d = min(d, arc);
  if (caps.w >= 4.0) d = min(d, total - arc);
  if (d >= reach) return 0.0;
  return clamp((reach - d) / max(pxW, 1e-5) + 0.5, 0.0, 1.0);
}
uniform highp sampler2D uRanges;
vec4 jRangeAt(int i) {
  return texelFetch(uRanges, ivec2(i & ${ROW_W - 1}, i >> 10), 0);
}
// K846: the same handover at EVERY junction arm, not only fused ends:
// within the fan reach of a junction, the ribbon's edge on a side a
// drawn wedge faces is interior (the through thread's far border
// crossing a spur's mouth; an arm's edge under its fillet flank), so
// only the wedge rim draws there. The chain's junction entries ride
// its RANGES segment space (samp_table RANGE_JUNCTION):
// (junction arc, signed arc window from it, side flags in chain
// terms) - WORLD arc throughout (K849: K846 packed spline-sample
// units, which the strip shader reads in ctrl units, so the cut
// almost never fired there). side is
// -1 on the chain's left edge, +1 on its right. An edge facing a
// skipped wedge (a near-straight pass) has no entry and keeps drawing.
float kJunctionSideCut(int chain, float arc, float total, bool closed, float side, float pxW) {
  float reach = uFabricGap.w;
  if (reach <= 0.0) return 0.0;
  vec4 ch1 = g3ChainAt(chain, 1);
  int n = int(ch1.w + 0.5);
  if (n <= 0) return 0.0;
  int base = int(ch1.z + 0.5);
  float cut = 0.0;
  for (int i = 0; i < 32; i++) {
    if (i >= n) break;
    vec4 e = jRangeAt(base + i);
    if (mod(e.w, 16.0) < 8.0) continue;
    bool cutSide = side < 0.0 ? mod(e.w, 32.0) >= 16.0 : e.w >= 32.0;
    if (!cutSide) continue;
    float rel = arc - e.x;
    if (closed) rel -= total * floor(rel / total + 0.5);
    if (rel < e.y || rel > e.z) continue;
    float d = abs(rel);
    float ext = max(abs(e.y), abs(e.z));
    cut = max(cut, clamp((ext - d) / max(pxW, 1e-5) + 0.5, 0.0, 1.0));
  }
  return cut;
}
`;

// The G3 CHAIN fetch (K832: the strip fragment reads a chain's caps for
// the junction cut; samp_table.ts writeChainTexels: (sampBase, radBase,
// capStart, capEnd), (winBase, nWin, rangeBase, nRange), two texels per
// chain).
export const G3_CHAIN_GLSL = /* glsl */ `
uniform highp sampler2D uG3Chain;
vec4 g3ChainAt(int chain, int part) {
  int t = chain * 2 + part;
  return texelFetch(uG3Chain, ivec2(t & ${ROW_W - 1}, t >> 10), 0);
}
`;

// sampAt's CPU mirror over a SAMP mirror (samp_table.ts readSamp's maths,
// inlined so this module stays the search's one home).
export function sampAtCpu(data: Float32Array, i: number, out: Float32Array | number[]): void {
  const o = (i >> 1) * 4 + (i & 1) * 2;
  out[0] = data[o];
  out[1] = data[o + 1];
}

// The current scene's SAMP source (the renderer's G3 tables), swapped by
// bindGap's binding list; shaders built before a scene exists bind the
// placeholder below and are re-pointed by the same list.
let SAMP_SOURCE: BufferImageSource | null = null;
let SAMP_PLACEHOLDER: FloatRows | null = null;
export function setSampSource(source: BufferImageSource): void {
  SAMP_SOURCE = source;
}
export function sampSource(): BufferImageSource {
  if (SAMP_SOURCE) return SAMP_SOURCE;
  SAMP_PLACEHOLDER ??= new FloatRows(ROW_W, 1);
  return SAMP_PLACEHOLDER.source as unknown as BufferImageSource;
}

let FABRIC_UNIFORMS: UniformGroup | null = null;
export function fabricUniforms(): UniformGroup {
  if (!FABRIC_UNIFORMS) {
    FABRIC_UNIFORMS = new UniformGroup({
      uFabricGap: { value: new Float32Array([1, 0, 0, 0]), type: "vec4<f32>" },
    });
  }
  return FABRIC_UNIFORMS;
}

// The gap globals (see the header): enabled and the probe tint come from
// GapMaskTable.setEnabled; brute is a probe switch (the renderer's
// gapBrute toggle), never a link or panel value.
export function setFabricGap(enabled: boolean, probe: boolean, brute = false): void {
  const v = (fabricUniforms().uniforms as unknown as { uFabricGap: Float32Array }).uFabricGap;
  v[0] = enabled ? 1 : 0;
  v[1] = probe ? 1 : 0;
  v[2] = brute ? 1 : 0;
}

// K832: the current scene's G3 CHAIN source (the renderer's G3 tables),
// swapped with setSampSource and re-pointed by bindGap's binding list;
// shaders built before a scene exists bind the placeholder below.
let G3_CHAIN_SOURCE: BufferImageSource | null = null;
let G3_CHAIN_PLACEHOLDER: FloatRows | null = null;
export function setG3ChainSource(source: BufferImageSource): void {
  G3_CHAIN_SOURCE = source;
}
export function g3ChainSource(): BufferImageSource {
  if (G3_CHAIN_SOURCE) return G3_CHAIN_SOURCE;
  G3_CHAIN_PLACEHOLDER ??= new FloatRows(ROW_W, 1);
  return G3_CHAIN_PLACEHOLDER.source as unknown as BufferImageSource;
}

// K846: the current scene's RANGES source, swapped with setSampSource
// and re-pointed by bindGap's binding list, like the G3 CHAIN source.
let RANGES_SOURCE: BufferImageSource | null = null;
let RANGES_PLACEHOLDER: FloatRows | null = null;
export function setRangesSource(source: BufferImageSource): void {
  RANGES_SOURCE = source;
}
export function rangesSource(): BufferImageSource {
  if (RANGES_SOURCE) return RANGES_SOURCE;
  RANGES_PLACEHOLDER ??= new FloatRows(ROW_W, 1);
  return RANGES_PLACEHOLDER.source as unknown as BufferImageSource;
}

// K832: the border look's junction cut reach (world arc; 0 = no cut, when
// the wedge fans are off), written per frame by PaintState.tickPaint 
// alongside the other look uniforms (it is not a knot uniform: the fan's
// own shaders share this group and must agree on the reach).
export function setFabricJunctionCut(reach: number): void {
  (fabricUniforms().uniforms as unknown as { uFabricGap: Float32Array }).uFabricGap[3] = reach;
}

export function fabricGapBrute(): boolean {
  return (fabricUniforms().uniforms as unknown as { uFabricGap: Float32Array }).uFabricGap[2] > 0.5;
}
export function setFabricGapBrute(brute: boolean): void {
  (fabricUniforms().uniforms as unknown as { uFabricGap: Float32Array }).uFabricGap[2] = brute ? 1 : 0;
}

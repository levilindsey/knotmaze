// K1805 s7: the GLSL gf's WebGPU canvas draws besides the knot, pure (no pixi, no WebGPU): the backdrop (the
// background effects' own fragments, background_shaders.ts, under a full-screen vertex shader of their own) and the
// pluck ripple's bend of the knot's composite (ripple_glsl.ts, the filter's own text). Every text goes through the s3
// translator and the build-time table (wgsl/sources.ts lists them), so none of their WGSL is written by hand.
//
// ORIENTATION. A Pixi GL render texture keeps the content's top in its row 0 (gl_FragCoord.y 0.5 there, vUV.y 0), and
// a WebGPU framebuffer's row 0 is its top, so the effect pass reads vUV top-down and its tpdf(gl_FragCoord.xy) dither
// lands on the same texel row for row. The blit draws into the canvas, whose GL rows run bottom-up: its dither reads
// gl_FragCoord.y mirrored (uBlitH - y), the only change to BLIT_FRAG besides dropping vColor (always 1 there).
//
// THE RIPPLE. Pixi's filter samples the composited root, an 8-bit texture, bilinearly at the bent position, and
// brightens the sample by the glint; the ring is laid over it. The glint and premultiplied "over" are linear, so the
// glint applied to the knot's composite on gf's canvas, and to Pixi's own layers by its filter, is the glint of their
// composite; the ring stays on Pixi's canvas, over both. So the composite here is evaluated at the four texels round
// the bent position, each rounded to 8 bits as the filter's texture holds it, mixed bilinearly, then glinted.
//
// THE UNDER-WEAVE LAYER (K1805 s9a, K1838). fabric.underContainer (the head glow, the reveal halos) lies between the
// backdrop and the knot, so gf's canvas draws its sprites there (UNDER_FRAG, one draw per sprite as Pixi's batcher
// blends each in turn), and gf_app.ts hides the Pixi layer meanwhile.
//
// ONE RIPPLE IMAGE (K1805 s9c, K1844). Bending two images apart and laying one over the other is not the bend of
// their composite where both change inside one bilinear footprint: the pluck overlay's edges over the knot drew two
// lines along the plucked thread (248 px on the wave ripple). So under a live ripple gf's canvas composes what Pixi's
// filter holds below the over layer, in its order, into one 8-bit texture first: the under-weave sprites, the knot's
// plain composite, then the pluck overlay (Pixi renders it into an MSAA render texture as into the filter's, and
// gf_app.ts copies it into WebGPU, POV_FRAG laying it on), and BEND_FRAG then bends and glints that texture over the
// backdrop. rippleComp stays as the fallback while those two pipelines build.
import { BACKGROUNDS } from "../background_model";
import { BLIT_FRAG, effectProgram } from "../background_shaders";
import { RIPPLE_DECL, RIPPLE_SUM } from "../ripple_glsl";

/** The full-screen triangle with top-down vUV (the effect pass's and the blit's; WebGPU rows run top-down). */
export const BG_VS = `#version 300 es
out vec2 vUV;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? -3.0 : 1.0);
  vUV = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

function swap(s: string, from: string, to: string): string {
  if (!s.includes(from)) throw new Error(`gf_backdrop: "${from}" not found`);
  return s.replace(from, to);
}

/** BLIT_FRAG for a WebGPU canvas: no vColor, the dither's y mirrored to the GL canvas's row order. */
export const BLIT_WG = swap(swap(swap(swap(BLIT_FRAG,
  "in vec4 vColor;\n", ""),
  " * vColor", ""),
  "ign(gl_FragCoord.xy)", "ign(vec2(gl_FragCoord.x, uBlitH - gl_FragCoord.y))"),
  "uniform sampler2D uBgTex;\n", "uniform sampler2D uBgTex;\nuniform float uBlitH;\n");

/** K1805 s9a (K1839): the look composite (packComp(LOOK_COMP_FS)) for a WebGPU canvas. Its fringe search takes an
 *  unlabelled pixel's label from the first labelled tap at the least distance, scanning the 5x5 window's rows in
 *  texture order: bottom-up on screen in GL, top-down in WebGPU, so equidistant labels went to different threads
 *  (A_4's 41, L's 348 and the daily's 408 canvas pixels beyond 2 levels, up to 50). WebGPU scans the rows the other
 *  way, GL's screen order. */
export function fringeWg(s: string): string {
  return swap(s, "for (int dy = -2; dy <= 2; dy++)", "for (int dy = 2; dy >= -2; dy--)");
}

/** K1805 s9a (K1838): one sprite of the under-weave layer (fabric.underContainer: the head glow, the reveal halos)
 *  drawn into gf's canvas as Pixi's batcher draws it: the texture at the sprite's uv, times the tint and the alpha
 *  Pixi's vertex colour holds (premultiplied), blended "over". uv is an affine map of the pixel's centre (device px,
 *  rows top-down, as Pixi's screen target and WebGPU's framebuffer both run); outside the quad it adds nothing, as a
 *  pixel Pixi does not cover. The texture is sampled first, in uniform control flow (WGSL's rule). */
export const UNDER_FRAG = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uUnderTex;
uniform vec3 uSu;
uniform vec3 uSv;
uniform vec4 uSc;
out vec4 o;
void main() {
  vec3 p = vec3(gl_FragCoord.xy, 1.0);
  vec2 uv = vec2(dot(uSu, p), dot(uSv, p));
  vec4 s = texture(uUnderTex, uv);
  float inside = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0);
  o = s * uSc * inside;
}
`;

/** One under-weave sprite's draw: UNDER_FRAG's uniforms and its device-px box (the scissor), x0 y0 x1 y1. */
export interface UnderQuad {
  su: [number, number, number];
  sv: [number, number, number];
  sc: [number, number, number, number];
  box: [number, number, number, number];
}

/** A sprite's draw from what Pixi's batcher reads (pure): its global transform `m` in Pixi's screen units, the
 *  canvas's device px per screen unit (sx, sy), its local quad (visualBounds), the texture's uvs (x0 y0 top left,
 *  x2 y2 bottom right), its group alpha (Pixi floors it to 8 bits: groupColorAlpha) and its tint (0xRRGGBB).
 *  null: a degenerate transform or quad. */
export function underQuad(
  m: { a: number; b: number; c: number; d: number; tx: number; ty: number }, sx: number, sy: number,
  q: { minX: number; minY: number; maxX: number; maxY: number }, uv: { x0: number; y0: number; x2: number; y2: number },
  alpha: number, tint: number,
): UnderQuad | null {
  const A = m.a * sx, C = m.c * sx, TX = m.tx * sx;
  const B = m.b * sy, D = m.d * sy, TY = m.ty * sy;
  const det = A * D - B * C;
  const qw = q.maxX - q.minX, qh = q.maxY - q.minY;
  if (!(Math.abs(det) > 0) || !(qw > 0) || !(qh > 0)) return null;
  // local = inverse(device): lx = (D (X - TX) - C (Y - TY)) / det, ly = (-B (X - TX) + A (Y - TY)) / det
  const ku = (uv.x2 - uv.x0) / qw, kv = (uv.y2 - uv.y0) / qh;
  const lx: [number, number, number] = [D / det, -C / det, (C * TY - D * TX) / det];
  const ly: [number, number, number] = [-B / det, A / det, (B * TX - A * TY) / det];
  const su: [number, number, number] = [ku * lx[0], ku * lx[1], ku * (lx[2] - q.minX) + uv.x0];
  const sv: [number, number, number] = [kv * ly[0], kv * ly[1], kv * (ly[2] - q.minY) + uv.y0];
  const a8 = Math.floor(Math.min(1, Math.max(0, alpha)) * 255) / 255;
  const sc: [number, number, number, number] = [((tint >> 16) & 255) / 255 * a8, ((tint >> 8) & 255) / 255 * a8, (tint & 255) / 255 * a8, a8];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of [[q.minX, q.minY], [q.maxX, q.minY], [q.maxX, q.maxY], [q.minX, q.maxY]]) {
    const X = A * x + C * y + TX, Y = B * x + D * y + TY;
    x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y);
  }
  return { su, sv, sc, box: [x0, y0, x1, y1] };
}

/** Every effect program id a layer can draw with (background.ts allBackgroundProgramIds, without pixi). */
export function bgProgramIds(): string[] {
  const ids: string[] = [];
  for (const id of BACKGROUNDS) {
    if (id === "none") continue;
    ids.push(effectProgram(id, 0), effectProgram(id, 0, true));
    if (effectProgram(id, 1) !== id) ids.push(effectProgram(id, 1));
  }
  return ids;
}

/** A packed composite (gf_pass.ts packComp) bent and glinted by the live ripples: its main becomes
 *  `gfCompAt(texel)`, called at the four texels round the bent position. */
export function rippleComp(packed: string): string {
  const head = packed.search(/^void main\(\) \{$/m);
  if (head < 0) throw new Error("gf_backdrop: no main");
  if ((packed.match(/gl_FragCoord/g) ?? []).length !== 1) throw new Error("gf_backdrop: gl_FragCoord outside q");
  let pre = packed.slice(0, head);
  let body = packed.slice(head).trimEnd();
  if (!body.endsWith("}")) throw new Error("gf_backdrop: main's end");
  pre = swap(pre, "out vec4 o;\n", "");
  body = swap(body, "void main() {", "vec4 gfCompAt(ivec2 gfQ0) {\n  vec4 o;");
  body = swap(body, "ivec2 q = ivec2(gl_FragCoord.xy);", "ivec2 q = gfQ0;");
  body = body.replace(/\breturn;/g, "return o;");
  body = body.slice(0, -1) + "  return o;\n}\n";
  return `${pre}${body}${RIPPLE_DECL}
uniform float uDpr;
out vec4 o;
vec4 gfComp8(ivec2 t) { return floor(clamp(gfCompAt(t), 0.0, 1.0) * 255.0 + 0.5) / 255.0; }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr;
${RIPPLE_SUM}
  ivec2 tsz = textureSize(uC, 0);
  vec2 s = clamp(gl_FragCoord.xy + off * uDpr, vec2(0.5), vec2(tsz) - 0.5);
  vec2 f = s - 0.5;
  ivec2 i0 = ivec2(floor(f));
  vec2 w = f - floor(f);
  ivec2 i1 = min(i0 + 1, tsz - 1);
  vec4 c = mix(mix(gfComp8(i0), gfComp8(ivec2(i1.x, i0.y)), w.x), mix(gfComp8(ivec2(i0.x, i1.y)), gfComp8(i1), w.x), w.y);
  c.rgb = mix(c.rgb, vec3(c.a), glint);
  o = c;
}
`;
}

/** K1805 s9c (K1844): the pluck overlay's image (copied from Pixi's canvas, premultiplied, rows top-down as gf's
 *  target's) laid on texel for texel, blended "over" the knot's composite. */
export const POV_FRAG = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uP;
out vec4 o;
void main() {
  o = texelFetch(uP, ivec2(gl_FragCoord.xy), 0);
}
`;

/** K1805 s9c (K1844): one 8-bit image of what Pixi's filter holds below the over layer (the under-weave sprites, the
 *  knot, the pluck overlay) bent and glinted by the live ripples as the filter samples its texture: bilinearly at the
 *  bent position (rippleComp's main, its four texels fetched instead of evaluated). */
export const BEND_FRAG = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uI;
${RIPPLE_DECL}
uniform float uDpr;
out vec4 o;
void main() {
  vec2 px = gl_FragCoord.xy / uDpr;
${RIPPLE_SUM}
  ivec2 tsz = textureSize(uI, 0);
  vec2 s = clamp(gl_FragCoord.xy + off * uDpr, vec2(0.5), vec2(tsz) - 0.5);
  vec2 f = s - 0.5;
  ivec2 i0 = ivec2(floor(f));
  vec2 w = f - floor(f);
  ivec2 i1 = min(i0 + 1, tsz - 1);
  vec4 c = mix(mix(texelFetch(uI, i0, 0), texelFetch(uI, ivec2(i1.x, i0.y), 0), w.x), mix(texelFetch(uI, ivec2(i0.x, i1.y), 0), texelFetch(uI, i1, 0), w.x), w.y);
  c.rgb = mix(c.rgb, vec3(c.a), glint);
  o = c;
}
`;

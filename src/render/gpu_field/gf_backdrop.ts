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

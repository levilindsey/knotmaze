// K1456 S6: the look's full program as two passes, so a cold load waits for two half-size compiles instead
// of one large one (FXC's time grows faster than the program: the halves took 24 s and 12 s offline where the
// whole took 63 s, K1456 S3).
//
// Pass A is the full program up to the look: the scan, the configuration loop over layers() and composite(),
// and the through corner. It writes the look's inputs into one RGBA32UI target (one output: the only layout
// ANGLE's D3D11 link compiles, K1468). Pass B is the full program with the configuration loop and the through
// corner replaced by a read of that target: it runs the scan again (the look reads the pieces and corners the
// scan finds), then the look and the packed output, exactly as the full program does.
//
// What the look reads from A's part (checked against the assembled source, K1456 S6 probes): ink and cov, the
// label lab, and the best configuration's lkJb, lkSb, lkKb, lkKib, lkCs. The rest of A's state (labC, the
// surfaces, lkJ...) the look never reads. Per pixel, 128 bits:
//   x, y = ink, cov (float bits, exact)
//   w = kind | (lkJb + 1) << 2 | arm << 5 | index << 6, kind 0: no label; 1: a piece (index = lab, z = lkKb);
//       2: a corner (index = lkKib, z = lkKb; lab and lkSb are the corner's arm A (arm 1) or B, read from the
//       corner table as layers() read them); 3: the through corner (index = lab, z = lkSb, lkKb = BIG).
// lkCs is lab for a corner and -1 otherwise, lkKib -1 but for a corner (the best configuration's site sets both
// that way). lkSb and lkKb with no label, and lkSb for a piece, the look never reads.
//
// The route: both passes run where the target's stencil is 0 (no tier drew the pixel), as the full program's
// EQUAL 0 / KEEP (the one stencil test the Pixel runs before the shader). A's target is cleared to w = ~0 first:
// a pixel A discards keeps it, and B discards it too, so the target keeps its clear, as the full program's
// discard does. A pixel A writes without reaching the look (outside the grid) writes 0, and B, which skips the
// read there too, writes what the full program does.

const LOOP = "    for (int cfg = 0; cfg <= nr; cfg++) {\n";
const LOOK = "    lkCo = vec4(0.0); lkHiC = vec3(0.0); lkHiA = 0.0;\n";
const OUT = "    oInk = min(1.0, ink); oCov = min(1.0, cov);";
const WRITE = /^ {2}oP = uvec4\(gfB\(o0\), gfB\(o1\), gfB\(o2\), gfB\(oSh\)\);.*$/m;
const MAIN = "\nvoid main() {\n";

const ENCODE = `    { uint hk = lab < 0 ? 0u : lkJb >= 0 ? 1u : lkKib >= 0 ? 2u : 3u; uint hi = 0u; uint hz = 0u; uint ha = 0u;
      if (hk == 1u) { hi = uint(lab); hz = floatBitsToUint(lkKb); }
      else if (hk == 2u) { vec4 K3 = F(uOK + 6 * lkKib + 3); ha = lab == int(K3.x) && lkSb == K3.z ? 1u : 0u; hi = uint(lkKib); hz = floatBitsToUint(lkKb); }
      else if (hk == 3u) { hi = uint(lab); hz = floatBitsToUint(lkSb); }
      gfHA = uvec4(floatBitsToUint(ink), floatBitsToUint(cov), hz, hk | ((uint(lkJb + 1) & 7u) << 2) | (ha << 5) | (hi << 6)); }
`;

const DECODE = `    { uvec4 hT = texelFetch(uHA, ivec2(gl_FragCoord.xy), 0); if (hT.w == 0xffffffffu) { discard; return; } ink = uintBitsToFloat(hT.x); cov = uintBitsToFloat(hT.y);
      uint hk = hT.w & 3u; int hi = int(hT.w >> 6); lkJb = int((hT.w >> 2) & 7u) - 1; lkKib = -1; lkCs = -1;
      if (hk == 1u) { lab = hi; lkKb = uintBitsToFloat(hT.z); }
      else if (hk == 2u) { vec4 K3 = F(uOK + 6 * hi + 3); bool ha = (hT.w & 32u) != 0u; lab = ha ? int(K3.x) : int(K3.y); lkSb = ha ? K3.z : K3.w; lkKb = uintBitsToFloat(hT.z); lkKib = hi; lkCs = lab; }
      else if (hk == 3u) { lab = hi; lkSb = uintBitsToFloat(hT.z); lkKb = BIG; } }
`;

const once = (src: string, s: string, what: string): number => {
  const i = src.indexOf(s);
  if (i < 0 || src.indexOf(s, i + 1) >= 0) throw new Error(`gf halves: ${what} not found once`);
  return i;
};

/** The packed look form's full program (packForm(lookForm(...)), reveal or not) as pass A's and pass B's sources. */
export function gfHalves(src: string): [string, string] {
  const l0 = once(src, LOOP, "the configuration loop");
  const l1 = once(src, LOOK, "the look");
  const l2 = once(src, OUT, "the output");
  const l2e = src.indexOf("\n", l2) + 1;
  const m = once(src, MAIN, "main");
  if (!(m < l0 && l0 < l1 && l1 < l2) || !WRITE.test(src)) throw new Error("gf halves: the source's layout");
  const a = (src.slice(0, m) + "\nuvec4 gfHA = uvec4(0u); // K1456 S6: pass A's output" + src.slice(m, l1) + ENCODE + src.slice(l2e))
    .replace(WRITE, "  oP = gfHA; // K1456 S6: pass A");
  const b = src.slice(0, m) + "\nuniform highp usampler2D uHA; // K1456 S6: pass A's output" + src.slice(m, l0) + DECODE + src.slice(l1);
  return [a, b];
}

/** Pass A's target: one RGBA32UI texture over the GfTarget's depth-stencil (which carries the route). */
export class GfHalf {
  readonly gl: WebGL2RenderingContext;
  readonly fbo: WebGLFramebuffer;
  readonly tex: WebGLTexture;
  private ds: WebGLRenderbuffer | null = null;
  w = 0; h = 0;
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.fbo = gl.createFramebuffer()!;
    this.tex = gl.createTexture()!;
  }

  /** Bind the framebuffer at w x h over ds (the target's depth-stencil, already sized w x h). */
  bind(w: number, h: number, ds: WebGLRenderbuffer): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    let changed = false;
    if (w !== this.w || h !== this.h) {
      this.w = w; this.h = h; changed = true;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, w, h, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    }
    if (ds !== this.ds || changed) {
      this.ds = ds;
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, ds);
      const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`gf half incomplete (${st})`);
    }
  }

  dispose(): void {
    this.gl.deleteFramebuffer(this.fbo);
    this.gl.deleteTexture(this.tex);
  }
}

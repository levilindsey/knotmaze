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

import { VTX_LINE } from "./gf_glsl";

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

// K1456 S9: pass C, the carrier. layers()'s two last lines (VTX_LINE: the cut joints' loop and the vertex cap) are
// over half of pass A's compile, and they read only the scan's state (the pieces, the corners, psurf), never the
// faces. Pass C runs the scan, then per configuration rebuilds layers()'s surface entries in its order (entry():
// the pieces within h + aa, then the corners in), takes each entry's D as layers() does, and where D > -aa keeps
// M = the largest of cutJoin over the corners VTX_LINE tries and vtx (`x > M`, so a NaN never wins, as `cjv > v`).
// A' (pass A without those lines) reads M back: v = max(v, M * ss(-aa, aa, D)), exact, since rounding a product
// by s >= 0 keeps the order (max fl(a s) = fl(max(a) s)), and layers()'s `v < 1` gate before the vertex cap
// changes nothing (both terms are at most 1). Per pixel, 128 bits:
//   x, y, z = up to three M values (float bits); w = three 7-bit records at bits 0, 7, 14: configuration mask
//   (bits 0-2) | entry << 3 (bits 3-6), 0 = an empty slot; an entry whose M equals a record's (same entry) joins
//   its mask. Bit 31: a fourth value was lost (A' reads 0 for it). On A_4, L and D_1 at most 2 values a pixel
//   (`.claude/probes/K1456/s9/count9.mjs`, every configuration and surface, ungated by the faces).
// Its route: the same stencil test, cleared to 0 (no value) first; A' reads it at its own pixel.
const LAYERS = "#ifdef FAST\n      if (fast) layers1(); else\n#endif\n      layers(p);\n";
const LAYERS_FN = "void layers(vec2 p) {\n";

const CDECL = `
uvec4 gfCJ = uvec4(0u); // K1456 S9: pass C's output
void cjPut(int cfg, int e, float M) {
  uint cb = 1u << uint(cfg); uint mb = floatBitsToUint(M); bool put = false;
  for (int n = 0; n < 3; n++) {
    uint sh = uint(7 * n); uint mt = (gfCJ.w >> sh) & 127u;
    if (mt == 0u) { gfCJ.w |= (cb | (uint(e) << 3u)) << sh; if (n == 0) gfCJ.x = mb; else if (n == 1) gfCJ.y = mb; else gfCJ.z = mb; put = true; break; }
    uint cv = n == 0 ? gfCJ.x : n == 1 ? gfCJ.y : gfCJ.z;
    if ((mt >> 3u) == uint(e) && cv == mb) { gfCJ.w |= cb << sh; put = true; break; }
  }
  if (!put) gfCJ.w |= 0x80000000u;
}
void carry(vec2 p, int cfg) {
  float h = uH; float aa = uAA;
  ns = 0;
#ifdef SCAP
  sOvf = false;
#endif
  for (int j = 0; j < np; j++) { if (!(pd[j] < h + aa)) continue; entry(PSURF(j)); }
  for (int i = 0; i < nk; i++) { if (kIn[i] != 2) continue; int k = kk[i]; entry(int(F(uOK + 6 * k + 1).z)); }
  for (int e = 0; e < ns; e++) {
    int S = sid[e]; float D = -BIG;
    for (int j = 0; j < np; j++) { if (PSURF(j) != S || !(pd[j] < h + aa)) continue; float X = pd[j]; if (h - X > D) D = h - X; }
    for (int i = 0; i < nk; i++) {
      int k = kk[i]; vec4 K0 = F(uOK + 6 * k); vec4 K1 = F(uOK + 6 * k + 1); if (int(K1.z) != S) continue;
      if (!kSec[i] || !(K0.z > 0.0)) continue;
      float Dk = krho[i] - K0.z; if (kIn[i] == 2 && Dk > D && KXT(k)) D = Dk;
    }
    if (!(D > -aa)) continue;
    float M = 0.0;
    for (int i = 0; i < nk; i++) { int k = kk[i]; vec4 J0 = F(uOK + 6 * k); vec4 J1 = F(uOK + 6 * k + 1); if (int(J1.z) != S || J1.x > 0.5 || !(J0.z > 0.0) || F(uOK + 6 * k + 5).w > 0.5) continue; float x = cutJoin(k, S, p).x; if (x > M) M = x; }
    float xv = vtx(S, p).x; if (xv > M) M = xv;
    if (M > 0.0) cjPut(cfg, e, M);
  }
}
`;

const ADECL = `uniform highp usampler2D uCJ; // K1456 S9: pass C's output (gf_halves.ts)
uvec4 gCJ = uvec4(0u); int gCfg = 0;
float cjM(int e) {
  float M = 0.0;
  for (int n = 0; n < 3; n++) { uint mt = (gCJ.w >> uint(7 * n)) & 127u; if ((mt & (1u << uint(gCfg))) != 0u && int(mt >> 3u) == e) { M = uintBitsToFloat(n == 0 ? gCJ.x : n == 1 ? gCJ.y : gCJ.z); break; } }
  return M;
}
`;

const CJ_READ = "    if (v < 1.0 && D > -aa) { float jv = cjM(e) * ss(-aa, aa, D); if (jv > v) v = jv; } // K1456 S9: VTX_LINE, from pass C\n";

const once = (src: string, s: string, what: string): number => {
  const i = src.indexOf(s);
  if (i < 0 || src.indexOf(s, i + 1) >= 0) throw new Error(`gf halves: ${what} not found once`);
  return i;
};

const net = (s: string, open: string, close: RegExp): number => s.split(open).length - s.split(close).length;

/** The packed look form's full program (packForm(lookForm(...)), reveal or not) as pass C's, pass A's and pass B's
 * sources, drawn in that order. */
export function gfHalves(src: string): [string, string, string] {
  const l0 = once(src, LOOP, "the configuration loop");
  const l1 = once(src, LOOK, "the look");
  const l2 = once(src, OUT, "the output");
  const l2e = src.indexOf("\n", l2) + 1;
  const m = once(src, MAIN, "main");
  const la = once(src, LAYERS, "the layers call");
  const lf = once(src, LAYERS_FN, "layers()");
  once(src, VTX_LINE, "the vertex cap");
  if (!(lf < m && m < l0 && l0 < la && la < l1 && l1 < l2) || !WRITE.test(src)) throw new Error("gf halves: the source's layout");
  if (/^#define (SORTIN|KLEAN|PROBE)\b/m.test(src)) throw new Error("gf halves: pass C reads layers()'s plain entry order");
  const maxs = /^#define MAXS (\d+)/m.exec(src);
  if (!maxs || +maxs[1] > 16) throw new Error("gf halves: pass C keeps an entry in 4 bits");
  const cut = src.slice(la, l2e);
  if (net(cut, "{", /\}/) !== -1 || net(cut, "#if", /#endif/) !== 0) throw new Error("gf halves: pass C's cut");
  const c = (src.slice(0, m) + CDECL + src.slice(m, la) + "      carry(p, cfg);\n    }\n" + src.slice(l2e))
    .replace(WRITE, "  oP = gfCJ; // K1456 S9: pass C");
  const a = (src.slice(0, lf) + ADECL + src.slice(lf, m) + "\nuvec4 gfHA = uvec4(0u); // K1456 S6: pass A's output" + MAIN
    + "  gCJ = texelFetch(uCJ, ivec2(gl_FragCoord.xy), 0);\n" + src.slice(m + MAIN.length, l0) + LOOP + "      gCfg = cfg;\n"
    + src.slice(l0 + LOOP.length, l1) + ENCODE + src.slice(l2e))
    .replace(VTX_LINE, CJ_READ).replace(WRITE, "  oP = gfHA; // K1456 S6: pass A");
  const b = src.slice(0, m) + "\nuniform highp usampler2D uHA; // K1456 S6: pass A's output" + src.slice(m, l0) + DECODE + src.slice(l1);
  return [c, a, b];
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

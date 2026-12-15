// K1362 s2: the GPU pass. Packs the tables (gf_pack.ts) into one RGBA32F
// texture and draws gf_glsl.ts's fragment shader over a scissored rectangle
// of a target: the app's RGBA8 target (ink, coverage), or the probe's three
// RGBA32F targets (read back against eval.ts's GfEval).
//
// Timing: EXT_disjoint_timer_query_webgl2 brackets the draw, and an empty
// query (begin, end, no draw) right after it gives the floor the readings
// subtract. Results arrive frames later (poll()).
import { GF_VS, gfFs, homeForm, retryForm, type GfTier } from "./gf_glsl";
import { GF_TW, packTables, type GfPacked } from "./gf_pack";
import { buildKeys, type GfKeys } from "./gf_keys";
import { GfPieces } from "./gf_split";
import { GfHalf, gfHalves } from "./gf_halves";
import { quickForm, type QuickOpts } from "./gf_quick";
import { revealForm, type GfRevealTable } from "./gf_reveal";
import type { GfExploreTable } from "./gf_explore";
import { knotUniformValues } from "../paint_model";
import { lookForm, LOOK_COMP_FS, type GfLookTable, type GfMarkerUniforms, type GfRimUniforms } from "./gf_look";
/** K1362 s7: the split's options. skip: empty pixels skip pass 2 (depth); keys: the keys run in pass 2 (gf_glsl.ts SPLITK). */
export interface GfSplitForm { skip?: boolean; keys?: boolean }
import { withHome, type GfTables } from "./tables";
import { statRing, type StatRing } from "../../util/stat_ring";
import { GF_UBO_BIND, GF_UBO_BLOCK, packUbo, uboLen, uboPart, type GfUbo } from "./gf_ubo";

export type GfMap = [number, number, number, number];

/** K1650 s3: values kept per per-pass telemetry series (gpuMs, emptyMs, gf_app's cpuPassMs, px, showMs; showAt
 * keeps twice as many, as pairs). The probes' windows are 4-60 s (k1650perf, k1643, k1653, the K1362 benches);
 * 8192 is 136 s at 60 passes a second. Before, the arrays grew 8 B a pass each for the page's life. */
export const GF_STAT_RING = 8192;

interface TimerExt { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

// K1456 (26A): a program's link is issued without reading any status back. On a cold shader cache each
// of gf's 40-63k-char programs waits seconds in the GPU process, and the first status or uniform read
// blocks the main thread until it lands (105 s for the set on a fresh profile). Issued this way, the
// compile runs in the GPU process while the main thread only polls COMPLETION_STATUS_KHR once a frame
// (KHR_parallel_shader_compile; D3D11 exposes it), so today's renderer keeps drawing until gf's first
// program is ready. Without the extension the poll reads LINK_STATUS, which can still wait: that path
// is the fallback, not the measured desktop one.
export const COMPLETION_STATUS_KHR = 0x91b1;

export interface ProgJob {
  prog: WebGLProgram;
  vs: WebGLShader;
  fs: WebGLShader;
}

/** Issue a program's compile and link; no status is read, so this never waits for the GPU. */
export function startProgram(gl: WebGL2RenderingContext, vs: string, fs: string): ProgJob {
  const mk = (type: number, src: string): WebGLShader => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const v = mk(gl.VERTEX_SHADER, vs);
  const f = mk(gl.FRAGMENT_SHADER, fs);
  const p = gl.createProgram()!;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { prog: p, vs: v, fs: f };
}

/** Read a started program's statuses (instant once its completion has been reported); throws on failure. */
export function finishProgram(gl: WebGL2RenderingContext, job: ProgJob): WebGLProgram {
  for (const s of [job.vs, job.fs]) {
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(job.vs); gl.deleteShader(job.fs); gl.deleteProgram(job.prog);
      throw new Error(`gf shader: ${log}`);
    }
  }
  gl.deleteShader(job.vs);
  gl.deleteShader(job.fs);
  if (!gl.getProgramParameter(job.prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(job.prog);
    gl.deleteProgram(job.prog);
    throw new Error(`gf link: ${log}`);
  }
  return job.prog;
}

export function compileProgram(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  return finishProgram(gl, startProgram(gl, vs, fs));
}

/** A framebuffer of n colour textures (RGBA8, RGBA32F for the probe, or RGBA32UI for the app's packed pass). */
export class GfTarget {
  readonly gl: WebGL2RenderingContext;
  readonly fbo: WebGLFramebuffer;
  readonly tex: WebGLTexture[] = [];
  readonly n: number;
  readonly float: boolean;
  /** K1468: RGBA32UI attachments (packForm's one output; packComp reads them). */
  readonly uint: boolean;
  /** K1362 s4: the depth-stencil the tiers' route needs (GfPass.draw adds it on first use). */
  private ds: WebGLRenderbuffer | null = null;
  w = 0; h = 0;
  constructor(gl: WebGL2RenderingContext, n: number, float: boolean, uint = false) {
    this.gl = gl; this.n = n; this.float = float; this.uint = uint && !float;
    if (float && !gl.getExtension("EXT_color_buffer_float")) throw new Error("no EXT_color_buffer_float");
    this.fbo = gl.createFramebuffer()!;
    for (let i = 0; i < n; i++) this.tex.push(gl.createTexture()!);
  }
  resize(w: number, h: number): void {
    if (w === this.w && h === this.h) return;
    const gl = this.gl;
    this.w = w; this.h = h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    const bufs: number[] = [];
    for (let i = 0; i < this.n; i++) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
      if (this.uint) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, w, h, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, this.float ? gl.RGBA32F : gl.RGBA8, w, h, 0, gl.RGBA, this.float ? gl.FLOAT : gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, this.tex[i], 0);
      bufs.push(gl.COLOR_ATTACHMENT0 + i);
    }
    gl.drawBuffers(bufs);
    if (this.ds) this.sizeStencil();
    const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`gf target incomplete (${st})`);
  }
  /** K1362 s7: the depth-stencil (after ensureStencil), shared with the split's pieces (gf_split.ts). */
  get depthStencil(): WebGLRenderbuffer | null { return this.ds; }
  /** Attach a depth-stencil renderbuffer (once); the framebuffer must be bound. */
  ensureStencil(): void {
    if (this.ds) return;
    this.ds = this.gl.createRenderbuffer()!;
    this.sizeStencil();
    const st = this.gl.checkFramebufferStatus(this.gl.FRAMEBUFFER);
    if (st !== this.gl.FRAMEBUFFER_COMPLETE) throw new Error(`gf target incomplete with stencil (${st})`);
  }
  private sizeStencil(): void {
    const gl = this.gl;
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.ds);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, Math.max(1, this.w), Math.max(1, this.h));
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.ds);
  }
  /** Read colour attachment i (RGBA32F targets) into out (w*h*4). */
  read(i: number, out: Float32Array): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo);
    gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
    gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.FLOAT, out);
  }
  dispose(): void {
    const gl = this.gl;
    gl.deleteFramebuffer(this.fbo);
    if (this.ds) gl.deleteRenderbuffer(this.ds);
    for (const t of this.tex) gl.deleteTexture(t);
  }
}

/**
 * K1362 s4: the tiers drawn before the full program (gf_glsl.ts GfTier). Each pixel is drawn by the first program
 * that holds it; the stencil (0 = not drawn yet) routes the rest on. Stage 4 measured them on the Pixel
 * (docs/design/K1362_s4_shader.md, handoff): p3/k2 with ramps, then the full program on the rest (0.2% of def's px,
 * 0.1% of muse_hash's), is def 19.7 / muse 24.6 / fat 11.8 ms against the full program's 33.0 / 42.3 / 21.5 (sync4,
 * 822x1506, 1286 MHz); same pixels. A routed middle program costs a whole pass (it writes the route with a discard,
 * so its stencil test runs late), so one tier is the default. Stage 9 (docs/design/K1362_s9_layer_tables.md) capped
 * its surfaces at 3 (s; a pixel with more goes to full) and keeps the label's top surface as a running best (lab):
 * t32rlc3, def 13.95 / muse 18.38 / fat 9.33 ms against t32r's 16.85 / 22.45 / 11.5 on the Pixel (same bench), 0 px
 * on its 12 scenes there and on the desktop. Stage 10 (docs/design/K1362_s10_piece_arrays.md) keeps fewer per-piece
 * values: the ramp membership rides psurf (grp) and pkey reuses ps (ks), 33 piece slots down to 24: t32rlgyc3, def
 * 11.47 / muse 16.3 / fat 7.85 ms against t32rlc3's 12.9 / 17.65 / 8.82 on the Pixel (same bench), 0 px on its 12
 * scenes there and on the desktop. Stage 12 (docs/design/K1362_s12_corners_faces.md) draws a frame whose cells list
 * no corner with the corner code compiled out (kz "frame"): fat 6.80 ms against t32rlgyc3's 7.95-8.17 at 822x1506 and
 * 8.68 against 10.82-11.05 at 1079x1977 (sync4, 1286 MHz); def and muse_hash have corners and draw t32rlgyc3 itself.
 * 0 px on its 12 scenes on the Pixel and the desktop. Routing per cell (kz "route") was 3 ms slower on def.
 * Stage 13 (docs/design/K1362_s13_cell_order.md) skips, in the corner program, a face whose band cannot beat its
 * surface's running maximum (fs "c"): def 12.01 / muse 16.50 ms against 12.55 / 17.03 at 822x1506 and 16.35 / 22.76
 * against 16.66 / 23.25 at 1079x1977 (sync4, 1286 MHz, means of 7 runs over three benches); fat's frames draw the
 * corner-free program unchanged (7.07 / 7.03, 9.73 / 9.79). 0 px on its 12 scenes on the Pixel and the desktop.
 * Stage 14 (docs/design/K1362_s14_corner_loops.md) folds the tangent faces' D factor into that skip and bounds their
 * loop by it (kd): def 11.97 / muse 16.45 / fat 7.13 ms against 12.17 / 16.68 / 7.10 at 822x1506 (sync4, 1286 MHz,
 * means of 10 runs over three benches, p14f and p14h); level on the desktop. 0 px on its 12 scenes on both.
 */
export const GF_TIERS: GfTier[] = [{ p: 3, k: 2, ramps: true, s: 3, lab: true, grp: true, ks: true, kz: "frame", fs: "c", kd: true }];
const UNIFORMS = ["uD", "uOCh", "uOV", "uOPin", "uOArm", "uOK", "uOChk", "uOCell", "uOChL", "uOKL", "uOKC", "uOKB", "uOKA", "uOKP", "uH", "uW", "uAA", "uSigma", "uZt", "uWin", "uRc", "uGrid", "uGDim", "uMap", "uP0", "uP1", "uP2", "uP3", "uRv", "uORvK", "uLk", "uLkP", "uLkG", "uLkF", "uPt", "uGold", "uDyn", "uKPulseU", "uKReachU", "uKPulse2U", "uPulseCol", "uTeleU", "uTeleAtU", "uTeleScale", "uPulseW", "uFx", "uFxStyle", "uFxPh", "uFxLive", "uEx", "uOExK", "uExLive", "uExLook", "uExTw", "uExOn", "uExBr", "uRimA", "uRimB", "uRimC", "uHov", "uGw", "uGwLive", "uGi", "uRt", "uMkA[0]", "uMkB[0]", "uFlow", "uFlowPerm[0]", "uGapSh", "uHA", "uCJ"];
const NO_MARKERS =new Float32Array([0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1]);
const NO_MARKERS_B = new Float32Array(16);
/** K1362 s12: a program drawn only in frames where some cell lists a corner ("corners") or none does ("none"). */
type GfWhen = "corners" | "none";
interface GfProg {
  prog: WebGLProgram | null;
  u: Map<string, WebGLUniformLocation | null>;
  tier: GfTier | null; split?: 1 | 2; when?: GfWhen;
  /** K1456 S6: pass A (1) or B (2) of a full program split in two (gf_halves.ts); both are the set's full.
   * K1456 S9: and pass C (0), the carrier drawn before A. */
  part?: 0 | 1 | 2;
  // K1456: the app's programs compile async (startProgram above): "spec" until issued, "compiling" until
  // a frame's poll reports completion, then "ready" (or "failed"; GfPass.compileError holds the message).
  // The probe, split and bench forms stay synchronous: state "ready" from construction.
  state: "spec" | "compiling" | "ready" | "failed";
  job: ProgJob | null;
  /** The fragment source, until the program is issued. */
  src: string;
  /** K1764: without KHR_parallel_shader_compile, a program issued after the first picture is finished only once
   *  this fence (set after its link) has signalled, so its status reads never wait on the GPU process. */
  fence?: WebGLSync | null;
  /** K1456 S18: the program reads Ch, KC and K from the uniform block (gf_ubo.ts uboForm changed its text). */
  ubo?: boolean;
}
/** K1805 s2: one program's draw through WebGPU: its target ("cj", "half" or "out"), the clear, the uniform values by
 *  name (only those draw() would set), and each sampler's table slot (GfPass.wgUp's, or a target's name). */
export interface GfWgStep {
  src: string;
  out: "cj" | "half" | "out";
  clear: [number, number, number, number];
  vals: Record<string, number | ArrayLike<number>>;
  tex: Record<string, string>;
}
/** K1805 s2: gf's WebGPU backend as the pass sees it (gf_wgpu.ts GfWg; set under `gfb=wgpu`). */
export interface GfWgHook {
  want(src: string): void;
  has(src: string): boolean;
  pending(): boolean;
  tex(slot: string, fmt: "rgba32float" | "r32float", w: number, h: number, data: Float32Array): void;
  ubo(data: Float32Array, bytes: number, size: number): void;
  /** the steps into targets w x h, each scissored to [x, y, w, h] (top-down); false: a program is not ready */
  draw(steps: GfWgStep[], w: number, h: number, scissor: [number, number, number, number]): boolean;
}
/**
 * K1362 s12 kz (gf_glsl.ts cornerRoute): a tier's programs. "route" is free for the corner-free cells, then the tier
 * for the cells with corners (only in a frame where some cell has one); "frame" is free in a frame where no cell has
 * a corner, else the plain tier. Either way a pixel is drawn by a program that computes it as the tier does. Under
 * "frame", fj (the one-pass face loop) goes to the corner-free program only: with corners it was slower on the Pixel.
 * fs "c" (K1362 s13, the exact face skip) goes to the corner programs only: without corners (fat) it was slower.
 */
export function cornerPlan(t: GfTier): { tier: GfTier; when?: GfWhen }[] {
  // K1362 s15 zc: each program becomes its one-configuration form without ramps (P0, writes the depth class) and the
  // ramp tier itself (P1, drawn only on the pixels P0 classed as ramping); gf_glsl.ts zClass. zb (P0 only): zBur
  if (t.zc) {
    const plan = cornerPlan({ ...t, zc: undefined, zb: undefined, zk: undefined, zf: undefined });
    // zk: on corner frames P0 is the free program with the corner scan cut to a route (gf_glsl.ts ZK_SCAN), and P1
    // runs uncapped surfaces (P0 cannot see the corners' surfaces, so it cannot see P1's surface overflow). zf (P0
    // keeps one-piece pixels only, gf_glsl.ts zFast): a corner frame's P1 runs uncapped too; a free frame's P1 keeps
    // its cap, since there np <= p = s and nk == 0
    const free = plan.find((e) => e.when === "none");
    const zf = t.zf ? { zf: true } : {};
    return plan.flatMap((e) => t.zk && e.when === "corners" && free
      ? [{ ...e, tier: { ...free.tier, ramps: false, zc: true, zb: t.zb, ...zf, kz: "zk" as const } }, { ...e, tier: { ...e.tier, s: undefined } }]
      : [{ ...e, tier: { ...e.tier, ramps: false, zc: true, zb: t.zb, ...zf } }, t.zf && e.when === "corners" ? { ...e, tier: { ...e.tier, s: undefined } } : e]);
  }
  const free: GfTier = t.fs === "c" ? { ...t, kz: "free", fs: undefined } : { ...t, kz: "free" };
  if (free.kp || free.kt || free.ko || free.kg || free.ki || free.km || free.kd || free.kh) { free.kh = undefined; free.kp = undefined; free.kt = undefined; free.ko = undefined; free.kg = undefined; free.ki = undefined; free.km = undefined; free.kd = undefined; } // K1362 s14: corner-program forms (the free program has no corner code)
  if (t.kz === "route") return [{ tier: free }, { tier: { ...t, kz: "corner" }, when: "corners" }];
  if (t.kz === "frame") return [{ tier: free, when: "none" }, { tier: { ...t, kz: undefined, fj: undefined }, when: "corners" }];
  return [{ tier: t }];
}

export class GfPass {
  readonly gl: WebGL2RenderingContext;
  /** The tiers' programs, then the full program (last; it draws whatever no tier held). */
  private progs: GfProg[];
  /**
   * K1383 s1: the same programs in their reveal form (gf_reveal.ts revealForm), compiled on the first reveal and
   * drawn only while one runs (setReveal); otherwise the rest frame draws `progs`, unchanged.
   */
  private rprogs: GfProg[] | null = null;
  private rplan: (() => GfProg[]) | null = null;
  /**
   * K1389 s1: the look forms (gf_look.ts lookForm; index 0 plain, 1 over the reveal form), compiled on the first
   * frame that draws the look; the look table rides texture unit 6.
   */
  private lprogs: (GfProg[] | null)[] = [null, null];
  private lplan: ((reveal: boolean) => GfProg[]) | null = null;
  private lkTex: WebGLTexture | null = null;
  private lkRows = 0;
  private lkVer = -1;
  private lk: { gap: number; fade: number } | null = null;
  // K1389 s2: the sample positions (R32F, texture unit 7)
  private lkPTex: WebGLTexture | null = null;
  private lkPRows = 0;
  private lkPVer = -1;
  // K1405: the baked gold paint (R32F, texture unit 8), in the positions' layout
  private ptTex: WebGLTexture | null = null;
  private ptRows = 0;
  private ptVer = -1;
  // K1423: the baked gap window (R32F, texture unit 12), in the positions' layout
  private gwTex: WebGLTexture | null = null;
  private gwRows = 0;
  private gwVer = -1;
  private gwLive = false;
  // K1604 s11: the inherited windows' header texel in the gap table (gf_inherit.ts; 0 = none) and the table's texel count
  private gwInh = 0;
  private gwTexels = 0;
  /** K1688: the crossing gap's shadow strength (uGapSh); 0 = the cut to the background. Packed passes only. */
  gapShadow = 0;
  setGwInherit(gi: number, texels: number): void { this.gwInh = Math.max(0, gi); this.gwTexels = texels; }
  // K1395 (24D): the baked reveal FX (RGBA32F, texture unit 10; gf_look.ts GfFxTable), live only while revealing
  private fxTex: WebGLTexture | null = null;
  private fxRows = 0;
  private fxVer = -1;
  private fxLive = false;
  // K1414 part 2 (24C): the baked pulse/telegraph geometry (RGBA32F, texture unit 9; gf_look.ts GfDynTable)
  private dynTex: WebGLTexture | null = null;
  private dynRows = 0;
  private dynVer = -1;
  // K1414: the route bands (RGBA32F, texture unit 13; gf_look.ts GfRouteTable)
  private rtTex: WebGLTexture | null = null;
  private rtRows = 0;
  private rtVer = -1;
  private teleAtU = 0;
  private rim: GfRimUniforms | null = null;
  // K1500: the marker discs' gap uniforms (gf_look.ts gfMarkerUniforms)
  private mk: GfMarkerUniforms | null = null;
  /** K1389 s2: the last positions upload's ms. */
  lkPMs = 0;
  // K1396 (24E): the explore table (RGBA32F, texture unit 11; gf_explore.ts), live only while the renderer declares pieces
  private exTex: WebGLTexture | null = null;
  private exRows = 0;
  private ex: { oK: number; on: number; look: number; breath: number; tw: number } | null = null;
  private rvTex: WebGLTexture | null = null;
  private rvRows = 0;
  private rv: { oK: number } | null = null;
  // K1456 S5: a reveal table that shows every chain and corner (every texel (1, 0, 0, 0), uORvK 0), read by a reveal
  // form drawn with no reveal running; and whether draw() has drawn yet (priority() reads it; S22: a full set, never
  // the quick tier)
  private rvAllTex: WebGLTexture | null = null;
  private rvAllRows = 0;
  private drawn = false;
  // K1764: the sets draw() has drawn from (activeProgs' stand-in without the extension)
  private drawnSets = new Set<GfProg[]>();
  // K1777 s1: without the extension, the programs draw() has drawn, and the fence after a draw that used one for the
  // first time (gpuBusy)
  private drawnProgs = new WeakSet<GfProg>();
  private drawFence: WebGLSync | null = null;
  /**
   * K1456 S22: the quick first tier (gf_quick.ts; `gfx=quick`, gf_app.ts): one cheap look + reveal program, issued
   * first, that draws while no full set can, until a full set first draws (then never again: no flicker back) or
   * dropQuick(). Null when off, without the extension, or once dropped.
   */
  quick: GfProg[] | null = null;
  /** K1456 S22: probes only: the quick tier keeps drawing after the full programs are ready (its pictures). */
  quickHold = false;
  /** K1456 S22: when (performance.now) the quick program was ready, first drew, and a full set first drew after it. */
  readonly quickAt = { ready: -1, shown: -1, full: -1 };
  private quickOff = false;
  private vao: WebGLVertexArrayObject;
  private tex: WebGLTexture;
  private packed: GfPacked | null = null;
  private T: GfTables | null = null;
  /** K1362 s12: whether some grid cell of the uploaded tables lists a corner (cornerPlan's per-frame choice). */
  private cellCorners = true;
  private texRows = 0;
  /** K1649 s1: table uploads so far (upload, setLook, setReveal, setExplore), and the last draw's regionSig. */
  private ups = 0;
  private lastSig: unknown[] | null = null;
  /** K1649 s1: whether the last draw drew only its clip (else the whole rect). */
  region = false;
  /** K1805 s2: the WebGPU backend (`gfb=wgpu`), null = WebGL; and each table's last upload, replayed when one is set. */
  private wgHook: GfWgHook | null = null;
  private wgLast = new Map<string, { fmt: "rgba32float" | "r32float"; rows: number; data: Float32Array }>();
  /** K1805 s10: the tables whose GL copy was skipped while the WebGPU backend drew (glReplay uploads them). */
  private glStale = new Set<string>();
  private ext: TimerExt | null;
  private pending: { q: WebGLQuery; e: WebGLQuery }[] = [];
  /** GPU pass times and the empty query's, ms, as they arrive (K1650 s3: the last GF_STAT_RING of each). */
  readonly gpuMs: StatRing = statRing(GF_STAT_RING);
  readonly emptyMs: StatRing = statRing(GF_STAT_RING);
  disjoint = 0;
  packMs = 0;
  uploadMs = 0;

  readonly probe: boolean;
  /** K1439: home membership (the `gfh=1` flag): homeForm on every program, the tables uploaded as T.homeOn, the fade
   * depth uHomeZ from homeFade (world units, the live fadeLength; no rebuild). Off: nothing here changes a program. */
  readonly home: boolean;
  /** K1482 s23: the corner retry (with home only, off under `gfk=0`): retryForm after homeForm on every program, for
   * tables built with GfOpts.kRetry. Off: nothing here changes a program. */
  readonly kRetry: boolean;
  homeFade = 0;
  /** K1649 s2: the flow's warp (gf_flow.ts): amp in world units (0 = none, p untouched), freq, noise time; and
   * the permutation (flowPermPacked) with its version. Set by the app; uniforms only, no rebuild. */
  flow: [number, number, number] = [0, 0, 0];
  flowPerm: Uint32Array = new Uint32Array(64);
  flowPermVer = 0;
  /** K1362 s7: the split's pieces (gf_split.ts), when the one tier runs as two passes. */
  private pieces: GfPieces | null = null;
  /** K1456 S6: pass A's target (gf_halves.ts), when a look set's full program runs as two passes. */
  private halfT: GfHalf | null = null;
  /** K1456 S9: pass C's target (gf_halves.ts): the carried cut joint and vertex cap values. */
  private cjT: GfHalf | null = null;
  /** K1456 S6: the look sets' full program as passes C, A and B (gf_halves.ts); read when a set is built. */
  static halves = true;
  /** K1456 S18: the app's programs read Ch, KC and K from a uniform block (gf_ubo.ts); gf_app sets it per device. */
  static ubo = false;
  /** K1456 S18: the block's array length, vec4s; 0 is the texture route (upload flips a maze that does not fit). */
  private uboN = 0;
  private uboBuf: WebGLBuffer | null = null;
  private uboData: GfUbo | null = null;
  /** K1456 S18: programs in flight when the route flipped; deleted at dispose (deleting one mid-link can wait for it). */
  private zombies: ProgJob[] = [];
  private remake: (() => void) | null = null;
  // K1456: the app's compile queue (pollPrograms). khr is null until the first poll asks the context.
  private readonly asyncCompile: boolean = false;
  /** K1468: every program writes packForm's one RGBA32UI output (the app's pass). */
  readonly pack: boolean = false;
  private khr: boolean | null = null;
  /** K1764: the app hides KHR_parallel_shader_compile (`gfx=nokhr`): the queue runs as on a context without it. */
  forceNoKhr = false;
  /**
   * K1764: without the extension, whether a program the picture on screen can do without may be issued now
   * (the app's idle slot). Null: whenever the queue is free.
   */
  idleGate: (() => boolean) | null = null;
  private compileErr: string | null = null;
  private compileIssued = 0;
  private compileDone = 0;
  private compileT0 = 0;
  private compileFirstMs = -1;
  private uniformsOf: (prog: WebGLProgram) => Map<string, WebGLUniformLocation | null> = () => new Map();
  /**
   * K1362 s7 "skip": pass 1 also writes depth (1 where the pixel has nothing to draw, 0 elsewhere) and pass 2 is
   * routed by depth alone (0.5 GREATER, no stencil test), so pass 2 never runs on an empty pixel.
   */
  private skip = false;
  /**
   * tiers: GF_TIERS by default; [] draws the full program alone (stage 2's pass). fs: a program's source override
   * (benches; split programs get their pass as the second argument). split (K1362 s7): the one tier as two passes.
   */
  constructor(gl: WebGL2RenderingContext, probe: boolean, tiers: GfTier[] = GF_TIERS, fs?: (tier: GfTier | null, split?: 1 | 2) => string, split: boolean | "skip" | GfSplitForm = false, opts: { home?: boolean; pack?: boolean; kRetry?: boolean; quick?: boolean; quickForm?: QuickOpts } = {}) {
    this.gl = gl; this.probe = probe; this.home = !!opts.home; this.kRetry = this.home && !!opts.kRetry;
    const hf = this.kRetry ? (src: string): string => retryForm(homeForm(src)) : this.home ? homeForm : (src: string): string => src; // K1439, K1482 s23
    // K1468: the app's programs write one packed output (packForm) into a GfTarget(1, false, true)
    this.pack = !!opts.pack && !probe && !split && !fs;
    const pf = this.pack ? packForm : (src: string): string => src;
    if (split && (probe || tiers.length !== 1)) throw new Error("GfPass: split needs one tier and no probe");
    const sf: GfSplitForm = split === "skip" ? { skip: true } : typeof split === "object" ? split : {};
    this.skip = !!sf.skip; const keys = !!sf.keys;
    const plan: { tier: GfTier | null; split?: 1 | 2; when?: GfWhen }[] = split ? [{ tier: tiers[0], split: 1 }, { tier: tiers[0], split: 2 }, { tier: null }]
      : [...tiers.flatMap((t) => (probe ? [{ tier: t.zc ? { ...t, zc: undefined } : t }] : cornerPlan(t))), { tier: null }]; // the probe ignores kz and zc (gfFs)
    this.asyncCompile = !probe && !split && !fs;
    this.uboN = this.pack && GfPass.ubo ? uboLen(gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE) as number) : 0;
    const uniformsOf = (prog: WebGLProgram): Map<string, WebGLUniformLocation | null> => {
      const u = new Map<string, WebGLUniformLocation | null>();
      for (const n of UNIFORMS) u.set(n, gl.getUniformLocation(prog, n));
      if (this.home) u.set("uHomeZ", gl.getUniformLocation(prog, "uHomeZ"));
      if (this.uboN > 0) { // K1456 S18: no block route (uboN 0), no program declares the block
        const bi = gl.getUniformBlockIndex(prog, GF_UBO_BLOCK);
        if (bi !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog, bi, GF_UBO_BIND);
      }
      return u;
    };
    this.uniformsOf = uniformsOf;
    const make = (form: (src: string) => string, halves = false): GfProg[] => plan.flatMap(({ tier, split: s, when }) => {
      const src = hf(fs ? fs(tier, s) : gfFs(probe, true, tier ?? undefined, s ? { reg: tier?.reg, unroll: tier?.unroll, pack: tier?.pack, split: s, splitSkip: this.skip, splitKeys: keys } : undefined));
      const fsrc = pf(form(src));
      // K1456 S6: a look set's full program as passes (gf_halves.ts), each a fraction of the compile; S9: C, A, B
      const parts: [string, 0 | 1 | 2 | undefined][] = halves && !tier ? gfHalves(fsrc).map((h, i) => [h, i as 0 | 1 | 2]) : [[fsrc, undefined]];
      return parts.map(([p, part]): GfProg => {
        // K1456 S18: the block route, on the finished text; S26: only the parts whose compile it shortens.
        const psrc = uboPart(p, part, this.uboN), ubo = psrc !== p;
        if (this.asyncCompile) return { prog: null, u: new Map(), tier, split: s, when, part, state: "spec" as const, job: null, src: psrc, ubo };
        const prog = compileProgram(gl, GF_VS, psrc);
        return { prog, u: uniformsOf(prog), tier, split: s, when, part, state: "ready" as const, job: null, src: "", ubo };
      });
    });
    this.progs = make((src) => src);
    this.remake = () => { this.progs = make((src) => src); };
    // K1383 s1: the reveal form exists for the app's programs only (no probe, split or source override)
    if (!probe && !split && !fs) this.rplan = () => make(revealForm);
    if (!probe && !split && !fs) this.lplan = (reveal) => make(reveal ? (src) => lookForm(revealForm(src)) : lookForm, this.pack && GfPass.halves);
    // K1456 S22: the quick tier, cut from the look + reveal form's unsplit full program (a text it cannot cut: none)
    if (opts.quick && this.pack && this.asyncCompile) {
      try {
        const src = quickForm(pf(lookForm(revealForm(hf(gfFs(false, true, undefined))))), opts.quickForm);
        this.quick = [{ prog: null, u: new Map(), tier: null, state: "spec", job: null, src }];
      } catch { this.quick = null; }
    }
    if (split) this.pieces = new GfPieces(gl, tiers[0].p, keys);
    this.vao = gl.createVertexArray()!;
    this.tex = gl.createTexture()!;
    this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExt | null;
  }

  // ---- K1456: the async compile queue (the app's pass only; synchronous passes never queue) ----

  private allSets(): (GfProg[] | null)[] {
    return [this.progs, this.rprogs, this.lprogs[0], this.lprogs[1], this.quick];
  }

  /** K1456 S22: the quick program is still wanted (on the look route, before any full set has drawn). */
  private quickWanted(lk = !!this.lk): boolean {
    return !!this.quick && lk && !this.quickOff && !this.drawn && this.khr !== false;
  }

  /** K1456 S22: the quick program can draw the first picture now (no full set can). */
  private quickDrawable(): boolean {
    return this.quickWanted() && this.quick![0].state === "ready";
  }

  /** K1456 S22: give up the quick tier (a warm load: gf_app.ts; or once a full set drew). */
  dropQuick(): void {
    this.quickOff = true;
    this.reapQuick();
  }

  /** K1456 S22: free the quick program once it can never draw again (a link in flight finishes first). */
  private reapQuick(): void {
    const q = this.quick?.[0];
    if (!q || q.state === "compiling" || !(this.quickOff || this.drawn || this.khr === false)) return;
    if (q.prog) this.gl.deleteProgram(q.prog);
    this.quick = null;
  }

  /** K1456 S22: the quick program's source while the compile worker should link it before anything else. */
  preSources(look = !!this.lk): string[] {
    if (!this.asyncCompile || this.compileErr || this.drawn || !this.quickWanted(look) || this.quick![0].state !== "spec") return [];
    return [this.quick![0].src];
  }

  /** K1805 s2: the WebGPU backend; set, it replays every table's last upload, and the GL programs never compile. */
  get wg(): GfWgHook | null { return this.wgHook; }
  set wg(h: GfWgHook | null) {
    this.wgHook = h;
    this.lastSig = null;
    if (!h) { this.glReplay(); return; }
    for (const [slot, t] of this.wgLast) h.tex(slot, t.fmt, GF_TW, t.rows, t.data);
    if (this.uboData && this.uboN > 0) h.ubo(this.uboData.data, 16 * this.uboData.used, 16 * this.uboN);
  }
  /** K1805 s2: a table upload, mirrored to the WebGPU backend (kept for one set later). */
  private wgUp(slot: string, fmt: "rgba32float" | "r32float", rows: number, data: Float32Array): void {
    this.wgLast.set(slot, { fmt, rows, data });
    this.wgHook?.tex(slot, fmt, GF_TW, rows, data);
  }
  /** K1805 s10: under the WebGPU backend a table goes to WebGPU only (no GL program reads it there: draw() hands the
   *  frame to drawWg first), and its GL copy is marked stale. true: skipped (the caller uploads nothing to GL). */
  private wgOnly(slot: string, fmt: "rgba32float" | "r32float", rows: number, data: Float32Array): boolean {
    if (!this.wgHook) return false;
    this.wgUp(slot, fmt, rows, data);
    this.glStale.add(slot);
    return true;
  }
  /** K1805 s10: the backend went (a WebGPU failure hands the frame back to WebGL): each table whose GL copy was
   *  skipped is uploaded from its last upload, into the texture and unit its own upload uses. */
  private glReplay(): void {
    if (!this.glStale.size) return;
    const gl = this.gl;
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (const slot of this.glStale) {
      const t = this.wgLast.get(slot);
      if (!t) continue;
      const tex = slot === "tex" ? this.tex : slot === "rv" ? this.rvTex : slot === "ex" ? this.exTex : slot === "lkP" ? this.lkPTex
        : slot === "pt" ? this.ptTex : slot === "dyn" ? this.dynTex : slot === "fx" ? this.fxTex : slot === "lk" ? this.lkTex
        : slot === "gw" ? this.gwTex : slot === "rt" ? this.rtTex : null;
      if (!tex) continue;
      const r32 = t.fmt === "r32float";
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, r32 ? gl.R32F : gl.RGBA32F, GF_TW, t.rows, 0, r32 ? gl.RED : gl.RGBA, gl.FLOAT, t.data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      if (slot === "tex") this.texRows = t.rows; else if (slot === "rv") this.rvRows = t.rows; else if (slot === "ex") this.exRows = t.rows;
      else if (slot === "lkP") this.lkPRows = t.rows; else if (slot === "pt") this.ptRows = t.rows; else if (slot === "dyn") this.dynRows = t.rows;
      else if (slot === "fx") this.fxRows = t.rows; else if (slot === "lk") this.lkRows = t.rows; else if (slot === "gw") this.gwRows = t.rows;
      else this.rtRows = t.rows;
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
    this.glStale.clear();
  }
  /** K1805 s6: asks the WebGPU backend for the routed set's full programs and, during the reveal, the full programs
   *  of the set the reveal ends on (the rest form), as priority() orders WebGL's compiles: the switch at the reveal's
   *  end then finds them built. Pipelines build side by side, so "second" waits for the first: until gf has drawn,
   *  the rest form is asked for once the routed set's are built (the first picture waits on nothing more).
   *  Returns the routed set's full programs. */
  private wgWant(wg: GfWgHook): GfProg[] {
    const full = GfPass.fullsOf(this.activeProgs());
    for (const g of full) wg.want(g.src);
    if (this.rv && (this.drawn || full.every((g) => wg.has(g.src)))) {
      if (this.lk && this.lplan && !this.lprogs[0]) this.lprogs[0] = this.lplan(false);
      const rest = this.lk && this.lplan ? this.lprogs[0] : this.progs;
      if (rest) for (const g of GfPass.fullsOf(rest)) wg.want(g.src);
    }
    return full;
  }
  /** K1805 s2: the full programs' sources of the (look, reveal) route's set (the WebGPU backend's first pipelines). */
  wgSources(look = !!this.lk, reveal = !!this.rv): string[] {
    return GfPass.fullsOf(this.activeProgs(look, reveal)).map((g) => g.src);
  }

  /** The set the current frame routes to (look over reveal over plain), creating its specs on demand.
   *  lk, rv: the route (K1738: given before the first frame sets it; issueOrderFor). */
  private activeProgs(lk = !!this.lk, rv = !!this.rv): GfProg[] {
    // K1764: without KHR_parallel_shader_compile a program's FIRST DRAW holds the Pixel's GPU thread for 10-17 s
    // (the rest form after the reveal froze the live maze that long), so a reveal form that has drawn keeps
    // standing in for its rest form (no reveal running: draw() reads revealAllTex, the same picture). The rest
    // form then never compiles or draws. With the extension nothing changes.
    if (!rv && this.khr === false) {
      const sib = lk && this.lplan ? this.lprogs[1] : this.rprogs;
      if (sib && this.drawnSets.has(sib)) return sib;
    }
    if (lk && this.lplan) {
      const i = rv ? 1 : 0;
      if (!this.lprogs[i]) this.lprogs[i] = this.lplan(rv);
      return this.lprogs[i]!;
    }
    if (rv && this.rplan) {
      if (!this.rprogs) this.rprogs = this.rplan();
      return this.rprogs;
    }
    return this.progs;
  }

  /** Sets draw() may fall back to, best first, while the routed set still compiles. */
  private drawSets(): GfProg[][] {
    const out: GfProg[][] = [];
    const add = (set: GfProg[] | null): void => { if (set && !out.includes(set)) out.push(set); };
    add(this.activeProgs());
    add(this.lprogs[0]); add(this.progs); add(this.rprogs); add(this.lprogs[1]);
    return out;
  }

  /** The set's full program: one, or K1456 S6's passes (S9: C, A, then B). */
  private static fullsOf(set: GfProg[]): GfProg[] {
    const f = set.filter((g) => !g.tier && g.split === undefined);
    return f.length ? f : [set[set.length - 1]];
  }

  /** Issue order: the routed set's full program (it draws every pixel exactly on its own), then the
   *  tier this frame routes to, then that set's other tier, then the other sets the same way. During
   *  the reveal (K1472 s2) the full program of the set it ends on comes first: a cold link takes
   *  35-75 s and the reveal 12.5 s, so the reveal's own program first only delayed the switch (it
   *  landed after the reveal had ended); warm, both land within a few frames either way.
   *  K1456 S5: but until gf has drawn, the reveal's own full program first and the one it ends on
   *  second: since K1732 the page holds the maze back for gf's first picture, so the reveal waits for
   *  gf, and the other order made that picture wait for two cold compiles in a row. A reveal that
   *  ends before the second lands draws on with its own form over a table that shows everything. */
  private priority(lk = !!this.lk, rv = !!this.rv): GfProg[] {
    const active = this.activeProgs(lk, rv);
    const full = GfPass.fullsOf(active);
    const now = active.filter((g) => !full.includes(g) && (!g.when || (g.when === "corners") === this.cellCorners));
    const out = [...full, ...now, ...active.filter((g) => !full.includes(g) && !now.includes(g))];
    if (rv) {
      if (lk && this.lplan && !this.lprogs[0]) this.lprogs[0] = this.lplan(false);
      const rest = lk && this.lplan ? this.lprogs[0] : this.progs;
      if (rest && rest !== active) {
        if (this.drawn) out.unshift(...GfPass.fullsOf(rest));
        else out.splice(full.length, 0, ...GfPass.fullsOf(rest));
      }
    }
    for (const set of this.allSets()) {
      if (!set || set === active || set === this.quick) continue;
      const f = GfPass.fullsOf(set);
      for (const g of [...f, ...set.filter((x) => !f.includes(x))]) if (!out.includes(g)) out.push(g);
    }
    // K1456 S22: the quick program before everything, while it is wanted
    if (this.quickWanted(lk)) out.unshift(this.quick![0]);
    return out;
  }

  /**
   * K1472 s2: the sources still to issue, in issue order (the compile worker compiles them in this
   * order, and the app links each only once the worker has, so its link reads the cache).
   */
  issueOrder(): string[] {
    if (!this.asyncCompile || this.compileErr) return [];
    return this.priority().filter((g) => g.state === "spec").map((g) => g.src);
  }

  /**
   * K1738: issueOrder() for the route a frame will take (look, reveal), before any frame has set it: the
   * compile worker's first order when it starts at page load, ahead of the first frame with samples.
   */
  issueOrderFor(look: boolean, reveal: boolean): string[] {
    if (!this.asyncCompile || this.compileErr) return [];
    return this.priority(look, reveal).filter((g) => g.state === "spec").map((g) => g.src);
  }

  /**
   * K1456 S7: the sources the first picture waits for (the route's full programs: under halves, its two
   * halves), which the compile worker links before it starts anything else; none once drawn or off halves.
   */
  firstSources(look = !!this.lk, reveal = !!this.rv): string[] {
    if (!this.asyncCompile || this.compileErr || this.drawn || !GfPass.halves) return [];
    return GfPass.fullsOf(this.activeProgs(look, reveal)).filter((g) => g.state === "spec").map((g) => g.src);
  }

  /**
   * K1759: the programs this route draws: its set's full programs and the tier its cells route to, and during
   * the reveal the same of the set it ends on. The other sets and tiers are only warmed for later, so gf's
   * route-linked mark (gf_app.ts stats.compileRouteAt) waits on these alone (A_4's whole list never links).
   */
  routeSources(look = !!this.lk, reveal = !!this.rv): string[] {
    const pick = (set: GfProg[]): GfProg[] => {
      const full = GfPass.fullsOf(set);
      return [...full, ...set.filter((g) => !full.includes(g) && (!g.when || (g.when === "corners") === this.cellCorners))];
    };
    const active = this.activeProgs(look, reveal);
    const out = pick(active);
    if (reveal) {
      const rest = look && this.lplan ? this.lprogs[0] : this.progs;
      if (rest && rest !== active) out.push(...pick(rest));
    }
    return [...new Set(out.map((g) => g.src))];
  }

  /**
   * K1764: per program issued, its set (p plain, r reveal, l0 look, l1 look + reveal), its kind (full, its pass,
   * or a tier: t, tc corners, tn none), its fragment length, when (performance.now) it was issued and finished,
   * and how long the finish (status and uniform reads) held main. Probes read it (__knotGf.compileLog).
   */
  readonly compileLog: { set: string; kind: string; len: number; at: number; done: number; finMs: number }[] = [];
  private logOf = new Map<GfProg, number>();

  private issue(g: GfProg): void {
    if (!this.compileT0) this.compileT0 = performance.now();
    g.job = startProgram(this.gl, GF_VS, g.src);
    g.state = "compiling";
    this.compileIssued++;
    const si = this.allSets().findIndex((s) => !!s && s.includes(g));
    const kind = g.tier ? `t${g.when === "corners" ? "c" : g.when === "none" ? "n" : ""}` : g.part !== undefined ? `full${g.part}` : "full";
    this.logOf.set(g, this.compileLog.push({ set: ["p", "r", "l0", "l1", "q"][si] ?? "?", kind, len: g.src.length, at: performance.now(), done: -1, finMs: -1 }) - 1);
  }

  /** Create one not-yet-built set's specs (idle prewarm, one set a poll so its source build spreads out). */
  private prewarmNext(): void {
    if (!this.rplan || !this.lplan) return;
    if (!this.rprogs) { this.rprogs = this.rplan(); return; }
    if (!this.lprogs[0]) { this.lprogs[0] = this.lplan(false); return; }
    if (!this.lprogs[1]) { this.lprogs[1] = this.lplan(true); }
  }

  /**
   * K1456: one frame's compile step: finish every program the GPU reports complete, then issue the
   * next one in priority order (one at a time: the GPU compiles while the maze stays on screen, and
   * first-ready order stays the priority's). Never reads a status that can wait, except on a context
   * without KHR_parallel_shader_compile, where the completion poll is LINK_STATUS itself.
   */
  pollPrograms(prewarm = true): void {
    if (!this.asyncCompile || this.compileErr || this.wgHook) return; // K1805 s2: nothing compiles on GL under WebGPU
    const gl = this.gl;
    if (this.khr === null) this.khr = !this.forceNoKhr && !!gl.getExtension("KHR_parallel_shader_compile");
    // K1777 s1: no status read (it would wait) and no new compile while a first draw's compile runs
    if (this.khr === false && this.gpuBusy()) return;
    for (const set of this.allSets()) {
      for (const g of set ?? []) {
        if (g.state !== "compiling" || !g.job) continue;
        if (this.khr && !gl.getProgramParameter(g.job.prog, COMPLETION_STATUS_KHR)) continue;
        if (g.fence) {
          if (gl.getSyncParameter(g.fence, gl.SYNC_STATUS) !== gl.SIGNALED) continue;
          gl.deleteSync(g.fence);
          g.fence = null;
        }
        const ft = performance.now();
        try {
          g.prog = finishProgram(gl, g.job);
          g.u = this.uniformsOf(g.prog);
          const e = this.compileLog[this.logOf.get(g) ?? -1];
          if (e) { e.done = performance.now(); e.finMs = e.done - ft; }
        } catch (e) {
          g.state = "failed";
          g.job = null;
          // K1456 S22: a quick program that fails to link only takes the quick tier away
          if (this.quick?.[0] === g) { this.quick = null; continue; }
          this.compileErr = e instanceof Error ? e.message : String(e);
          return;
        }
        g.job = null;
        g.state = "ready";
        this.compileDone++;
        if (this.quick?.[0] === g) this.quickAt.ready = performance.now();

        if (this.compileFirstMs < 0 && this.compileT0) this.compileFirstMs = performance.now() - this.compileT0;
      }
    }
    this.reapQuick();
    // K1803: before the first picture, the routed set's full programs the worker has linked issue together: each app
    // link only reads the cache, so none waits for another to finish (cold A_4: A and B came back 10 ms apart and
    // linked one after the other, 0.07 s then 0.11 s)
    if (this.khr && this.compileGate && !this.drawn) {
      for (const g of GfPass.fullsOf(this.activeProgs())) if (g.state === "spec" && this.compileGate(g.src)) this.issue(g);
    }
    if (this.allSets().some((set) => (set ?? []).some((g) => g.state === "compiling"))) return;
    if (this.khr === false) {
      // K1764: without the extension every compile runs on the GPU process's main thread, which also draws the page,
      // and every status read waits for it (the Pixel, cold: l1's corner-free tier alone held the page 16.5 s
      // after the first picture). So only the routed set's full program(s) and the tier its cells want, and
      // after the first picture only in the app's idle slot, unless no ready set can stand in for the routed one.
      const n = this.lazyNext();
      if (!n) { if (prewarm) this.prewarmNext(); return; }
      if (this.drawn && !n.now && this.idleGate && !this.idleGate()) return;
      this.issue(n.g);
      if (this.drawn) {
        n.g.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }
      return;
    }
    let next = this.priority().find((g) => g.state === "spec");
    // K1456 S22: while the quick tier stands in, any program the worker has linked issues: the reveal the quick
    // tier draws can end before the set it started on lands, and that set (a stand-in for the one it ends on)
    // must not wait behind the new route's unlinked programs
    if (next && this.compileGate && !this.compileGate(next.src) && this.quickAt.shown >= 0 && !this.drawn) {
      next = this.priority().find((g) => g.state === "spec" && this.compileGate!(g.src)) ?? next;
    }
    // K1803: before the first picture, a program of the routed set's full ones that the worker has linked issues
    // while one ahead of it in priority waits for the worker: the picture draws once all of them are ready, so
    // only when they become ready moves (cold A_4: B came back from the worker 1 s before A, and linked after it)
    else if (next && this.compileGate && !this.compileGate(next.src) && !this.drawn) {
      const full = GfPass.fullsOf(this.activeProgs());
      if (full.includes(next)) next = full.find((g) => g.state === "spec" && this.compileGate!(g.src)) ?? next;
    }
    if (next) { if (!this.compileGate || this.compileGate(next.src)) this.issue(next); return; }
    if (prewarm) this.prewarmNext();
  }

  /**
   * K1764: without KHR_parallel_shader_compile, the next program worth compiling: the routed set's full
   * program(s), then the tier its cells want (the other tier waits until the cells want it, other sets until
   * they are routed). `now`: the picture needs it now (before the first draw; or the routed full when no ready
   * set stands in: a reveal form draws its rest form over a table that shows everything, draw()).
   */
  private lazyNext(): { g: GfProg; now: boolean } | null {
    const active = this.activeProgs();
    const full = GfPass.fullsOf(active);
    const tier = active.filter((g) => !full.includes(g) && (!g.when || (g.when === "corners") === this.cellCorners));
    const g = [...full, ...tier].find((x) => x.state === "spec");
    if (!g) return null;
    // K1777 s1: before the first picture, the full program(s) alone: the tier waits for the idle slot after it (cold,
    // it was a second compile in front of the picture: 63 s of FXC on the desktop, half the Pixel's first draw)
    if (!this.drawn) return full.includes(g) ? { g, now: true } : null;
    if (!full.includes(g)) return { g, now: false };
    const ready = (set: GfProg[] | null): boolean => !!set && GfPass.fullsOf(set).every((x) => x.state === "ready");
    const standIn = (active === this.lprogs[0] && ready(this.lprogs[1])) || (active === this.progs && ready(this.rprogs));
    return { g, now: !standIn };
  }

  /**
   * K1777 s1: without the extension, true while the GPU may still be compiling a program draw() used for the first
   * time (its fence has not signalled). Never waits: Chrome answers a sync's status from a cache the GPU process
   * fills once it is free. The app draws nothing while it is true (gf_status.ts gfGpuBusy).
   */
  gpuBusy(): boolean {
    const f = this.drawFence;
    if (!f) return false;
    const gl = this.gl;
    // a lost context answers null forever: never hold the page on it
    if (gl.isContextLost()) { this.drawFence = null; return false; }
    if (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    gl.deleteSync(f);
    this.drawFence = null;
    return false;
  }

  /** K1764: the queue runs without KHR_parallel_shader_compile (null until the first poll). */
  get noKhr(): boolean | null { return this.khr === null ? null : !this.khr; }

  /**
   * K1472 s2: when set, a program is issued only once this returns true for its source (the app's
   * compile worker has linked it, so the app's link reads the cache instead of compiling again).
   */
  compileGate: ((src: string) => boolean) | null = null;

  /** K1456: poll until every built set is ready (tests and probes on a stand-in context; a real one spins on the GPU). */
  flushPrograms(): void {
    // No prewarm: only the sets already built are flushed, and no idle set is created here.
    for (let i = 0; i < 100000 && this.pendingCompile(); i++) this.pollPrograms(false);
  }

  /** K1456: the routed set's full program can draw (the moment gf may take the screen over). */
  drawReady(): boolean {
    if (!this.asyncCompile) return true;
    const wg = this.wgHook;
    if (wg) { // K1805 s2: the routed set's pipelines (asked for here, once each)
      const full = this.wgWant(wg);
      return full.every((g) => wg.has(g.src));
    }
    // K1456 S22: or the quick tier, until a full set has drawn
    return GfPass.fullsOf(this.activeProgs()).every((g) => g.state === "ready") || this.quickDrawable();
  }

  /** K1456 S22: the quick tier is on screen and a full set could replace it (the app draws that frame, at rest too). */
  get swapDue(): boolean {
    return this.quickAt.shown >= 0 && !this.drawn && !this.quickHold
      && this.drawSets().some((set) => GfPass.fullsOf(set).every((g) => g.state === "ready"));
  }

  /** K1456: any built program still compiling, or a set still to prewarm. */
  pendingCompile(): boolean {
    if (!this.asyncCompile || this.compileErr) return false;
    if (this.wgHook) return this.wgHook.pending(); // K1805 s2
    // K1764: without the extension, only what lazyNext would issue (the rest is never compiled until wanted)
    if (this.khr === false) return this.allSets().some((set) => (set ?? []).some((g) => g.state === "compiling")) || !!this.lazyNext();
    return this.allSets().some((set) => (set ?? []).some((g) => g.state === "spec" || g.state === "compiling"));
  }

  compileError(): string | null { return this.compileErr; }

  /**
   * K1456: every program's (vertex, fragment) sources, the look set first (the first frame's route),
   * for the compile worker (gf_compile_worker.ts), which links them once on a KHR-free context so
   * they persist in the disk cache. Building the sets is source generation only; nothing compiles here.
   */
  compileSources(): [string, string][] {
    if (!this.asyncCompile) return [];
    this.prewarmNext(); this.prewarmNext(); this.prewarmNext();
    const out: [string, string][] = [];
    const seen = new Set<string>();
    for (const set of [this.lprogs[0], this.progs, this.rprogs, this.lprogs[1], this.quick]) {
      if (!set) continue;
      const full = GfPass.fullsOf(set);
      for (const g of [...full, ...set.filter((x) => !full.includes(x))]) {
        if (seen.has(g.src)) continue;
        seen.add(g.src);
        out.push([GF_VS, g.src]);
      }
    }
    return out;
  }

  /** K1456: the queue's numbers for __knotGf.stats. */
  compileInfo(): { issued: number; ready: number; firstMs: number } {
    return { issued: this.compileIssued, ready: this.compileDone, firstMs: this.compileFirstMs };
  }

  /** K1764: how many programs the sets hold, and how many are ready (probes: "every program ready"). */
  get programCount(): { total: number; ready: number } {
    let total = 0, ready = 0;
    for (const set of this.allSets()) for (const g of set ?? []) { total++; if (g.state === "ready") ready++; }
    return { total, ready };
  }

  get timed(): boolean { return !!this.ext; }

  /** K1383 s1: whether the reveal form can draw (the app's programs). */
  get revealable(): boolean { return !!this.rplan; }

  /**
   * K1383 s1: draw the reveal form over this reveal table until the next call; null draws the original programs.
   * The table rides texture unit 5 (the split's pieces use 1-4).
   */
  setReveal(R: GfRevealTable | null): void {
    if (!R || !this.rplan) { this.rv = null; return; }
    const gl = this.gl;
    this.ups++;
    if (!this.rprogs) this.rprogs = this.rplan();
    if (!this.rvTex) this.rvTex = gl.createTexture()!;
    const view = R.data.subarray(0, R.rows * GF_TW * 4);
    if (!this.wgOnly("rv", "rgba32float", R.rows, view)) {
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, this.rvTex);
      if (R.rows !== this.rvRows) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, R.rows, 0, gl.RGBA, gl.FLOAT, view);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        this.rvRows = R.rows;
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, R.rows, gl.RGBA, gl.FLOAT, view);
      this.wgUp("rv", "rgba32float", R.rows, view);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    }
    this.rv = { oK: R.oK };
  }

  /** K1456 S5: the show-everything reveal table (rvM reads 1 for every chain, every corner flag is 1 at uORvK 0),
   *  a row past the larger of the chain and corner counts. Its own texture: setReveal's stays the reveal's. */
  private revealAllTex(T: { nCh: number; nK: number }): WebGLTexture {
    const gl = this.gl;
    const rows = Math.ceil(Math.max(T.nCh, T.nK) / GF_TW) + 1;
    if (!this.rvAllTex) this.rvAllTex = gl.createTexture()!;
    if (rows !== this.rvAllRows) {
      const d = new Float32Array(rows * GF_TW * 4);
      for (let i = 0; i < d.length; i += 4) d[i] = 1;
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, this.rvAllTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, rows, 0, gl.RGBA, gl.FLOAT, d);
      this.wgUp("rvAll", "rgba32float", rows, d);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      this.rvAllRows = rows;
    }
    return this.rvAllTex;
  }

  /**
   * K1396 (24E): draw the look form's explore sites over this explore table until the next call;
   * null leaves them reading as 1 (the mode-off frame). The table rides texture unit 11.
   */
  setExplore(E: GfExploreTable | null, on = 0, look = 0, breath = 1, tw = 0): void {
    if (!E) { this.ex = null; return; }
    const gl = this.gl;
    this.ups++;
    if (!this.exTex) this.exTex = gl.createTexture()!;
    const view = E.data.subarray(0, E.rows * GF_TW * 4);
    if (!this.wgOnly("ex", "rgba32float", E.rows, view)) {
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE11);
      gl.bindTexture(gl.TEXTURE_2D, this.exTex);
      if (E.rows !== this.exRows) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, E.rows, 0, gl.RGBA, gl.FLOAT, view);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        this.exRows = E.rows;
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, E.rows, gl.RGBA, gl.FLOAT, view);
      this.wgUp("ex", "rgba32float", E.rows, view);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    }
    this.ex = { oK: E.oK, on, look, breath, tw };
  }

  /** K1389 s1: whether the look form can draw (the app's programs). */
  get lookable(): boolean { return !!this.lplan; }
  /** K1389 s1: the look table's texture (the composite reads the colours), null while the look is off. */
  get looking(): boolean { return !!this.lk; }

  /**
   * K1389 s1: draw the look form (o1 = the label's section colour, today's crossing gaps of width gap) over this
   * colour table and these sample positions (s2: gf_look.ts positions, pVer bumped with each new array) until the
   * next call; null draws the original programs. Each uploads only when it changed.
   */
  setLook(L: GfLookTable | null, gap = 0, P: Float32Array | null = null, pVer = 0, Pt: Float32Array | null = null, ptVer = 0, fade = 0, Dyn: Float32Array | null = null, dynVer = 0, teleAtU = 0, Fx: Float32Array | null = null, fxVer = 0, fxLive = false, rim: GfRimUniforms | null = null, Gw: Float32Array | null = null, gwVer = 0, Rt: { data: Float32Array; rows: number } | null = null, rtVer = 0, Mk: GfMarkerUniforms | null = null): void {
    if (!L || !P || !this.lplan) { this.lk = null; this.mk = null; this.fxLive = false; this.gwLive = false; return; }
    this.mk = Mk;
    this.fxLive = fxLive;
    const gl = this.gl;
    if (!this.lkTex) this.lkTex = gl.createTexture()!;
    if (!this.lkPTex) this.lkPTex = gl.createTexture()!;
    if (pVer !== this.lkPVer) {
      const t0 = performance.now();
      const rows = Math.max(1, Math.ceil(Math.max(1, L.nPos) / GF_TW));
      const view = P.subarray(0, rows * GF_TW);
      if (!this.wgOnly("lkP", "r32float", rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, this.lkPTex);
        if (rows !== this.lkPRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, GF_TW, rows, 0, gl.RED, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.lkPRows = rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, rows, gl.RED, gl.FLOAT, view);
        this.wgUp("lkP", "r32float", rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      this.lkPVer = pVer;
      this.lkPMs = performance.now() - t0;
    }
    // K1405: the baked gold paint rides unit 8 in the positions' layout (gf_look.ts GfPaintTable)
    if (!this.ptTex) this.ptTex = gl.createTexture()!;
    if (Pt && ptVer !== this.ptVer) {
      const rows = Math.max(1, Math.ceil(Math.max(1, L.nPos) / GF_TW));
      const view = Pt.subarray(0, rows * GF_TW);
      if (!this.wgOnly("pt", "r32float", rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE8);
        gl.bindTexture(gl.TEXTURE_2D, this.ptTex);
        if (rows !== this.ptRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, GF_TW, rows, 0, gl.RED, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.ptRows = rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, rows, gl.RED, gl.FLOAT, view);
        this.wgUp("pt", "r32float", rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      this.ptVer = ptVer;
    }
    // K1414 part 2 (24C): the pulse/telegraph geometry rides unit 9 in the positions' layout (4 texels a sample, K1447)
    if (!this.dynTex) this.dynTex = gl.createTexture()!;
    this.teleAtU = teleAtU;
    if (Dyn && dynVer !== this.dynVer) {
      const rows = Math.max(1, Math.ceil((Math.max(1, L.nPos) * 4) / GF_TW));
      const view = Dyn.subarray(0, rows * GF_TW * 4);
      if (!this.wgOnly("dyn", "rgba32float", rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE9);
        gl.bindTexture(gl.TEXTURE_2D, this.dynTex);
        // K1472: RGBA, as the shader's DT() reads it (9b48e44f made this R32F with the FX table below)
        if (rows !== this.dynRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, rows, 0, gl.RGBA, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.dynRows = rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, rows, gl.RGBA, gl.FLOAT, view);
        this.wgUp("dyn", "rgba32float", rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      this.dynVer = dynVer;
    }
    // K1395 (24D): the baked reveal FX rides unit 10 in the positions' layout (2 texels a sample)
    if (!this.fxTex) this.fxTex = gl.createTexture()!;
    if (Fx && fxVer !== this.fxVer) {
      const rows = Math.max(1, Math.ceil((Math.max(1, L.nPos) * 2) / GF_TW));
      const view = Fx.subarray(0, rows * GF_TW * 4);
      if (!this.wgOnly("fx", "rgba32float", rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE10);
        gl.bindTexture(gl.TEXTURE_2D, this.fxTex);
        // K1472: RGBA, as the shader's FT() reads it (lkFx's .y is the reveal alpha that scales ink and
        // coverage). 9b48e44f made this R32F, so .y read 0 and the reveal drew no thread ink at all.
        if (rows !== this.fxRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, rows, 0, gl.RGBA, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.fxRows = rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, rows, gl.RGBA, gl.FLOAT, view);
        this.wgUp("fx", "rgba32float", rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      this.fxVer = fxVer;
    }
    if (L.version !== this.lkVer || L.rows !== this.lkRows) {
      const view = L.data.subarray(0, L.rows * GF_TW * 4);
      if (!this.wgOnly("lk", "rgba32float", L.rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE6);
        gl.bindTexture(gl.TEXTURE_2D, this.lkTex);
        if (L.rows !== this.lkRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, L.rows, 0, gl.RGBA, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.lkRows = L.rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, L.rows, gl.RGBA, gl.FLOAT, view);
        this.wgUp("lk", "rgba32float", L.rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      } else this.lkRows = L.rows; // the test above reads it (glReplay sets it again)
      this.lkVer = L.version;
    }
    // K1423: the baked gap window rides unit 12 in the positions' layout (gf_look.ts GfGapTable)
    if (!this.gwTex) this.gwTex = gl.createTexture()!;
    this.gwLive = !!Gw;
    if (Gw && gwVer !== this.gwVer) {
      const rows = Math.max(1, Math.ceil(Math.max(1, L.nPos, this.gwTexels) / GF_TW));
      const view = Gw.subarray(0, rows * GF_TW * 4); // K1458: RGBA (winM, over chain, over arc, scan)
      if (!this.wgOnly("gw", "rgba32float", rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE12);
        gl.bindTexture(gl.TEXTURE_2D, this.gwTex);
        if (rows !== this.gwRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, rows, 0, gl.RGBA, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.gwRows = rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, rows, gl.RGBA, gl.FLOAT, view);
        this.wgUp("gw", "rgba32float", rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      this.gwVer = gwVer;
    }
    // K1414: the route bands ride unit 13 (gf_look.ts GfRouteTable)
    if (!this.rtTex) this.rtTex = gl.createTexture()!;
    if (Rt && rtVer !== this.rtVer) {
      const view = Rt.data.subarray(0, Rt.rows * GF_TW * 4);
      if (!this.wgOnly("rt", "rgba32float", Rt.rows, view)) {
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.activeTexture(gl.TEXTURE13);
        gl.bindTexture(gl.TEXTURE_2D, this.rtTex);
        if (Rt.rows !== this.rtRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, Rt.rows, 0, gl.RGBA, gl.FLOAT, view);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          this.rtRows = Rt.rows;
        } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, Rt.rows, gl.RGBA, gl.FLOAT, view);
        this.wgUp("rt", "rgba32float", Rt.rows, view);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      this.rtVer = rtVer;
    }
    this.rim = rim;
    this.lk = { gap, fade };
  }

  upload(T: GfTables, K?: GfKeys): void {
    const gl = this.gl;
    const t0 = performance.now();
    this.ups++;
    const Th = this.home && !T.homeOn ? withHome(T, true) : T; // K1439: the build differs from home: true only there (K1482 s20: its corners too); K1375: K is used only when it was built for Th itself, else built here (the home variant and the in-thread path)
    this.packed = packTables(Th, this.packed ?? undefined, K && Th === T ? K : buildKeys(Th));
    const t1 = performance.now();
    this.T = Th;
    let kc = false; for (let i = 0; i < Th.cellKN.length && !kc; i++) kc = Th.cellKN[i] > 0;
    this.cellCorners = kc;
    const { data, rows } = this.packed;
    const view = data.subarray(0, rows * GF_TW * 4);
    if (!this.wgOnly("tex", "rgba32float", rows, view)) {
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      if (rows !== this.texRows) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GF_TW, rows, 0, gl.RGBA, gl.FLOAT, view);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        this.texRows = rows;
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GF_TW, rows, gl.RGBA, gl.FLOAT, view);
      this.wgUp("tex", "rgba32float", rows, view);
    }
    if (this.uboN > 0) this.uploadUbo();
    this.packMs = t1 - t0;
    this.uploadMs = performance.now() - t1;
  }

  /** K1456 S18: the route the app's programs read Ch, KC and K by ("ubo" or "texture"), and the block's use. */
  get uboRoute(): { route: "ubo" | "texture"; n: number; used: number } {
    return { route: this.uboN > 0 ? "ubo" : "texture", n: this.uboN, used: this.uboData?.used ?? 0 };
  }

  /** K1456 S18: the block's contents (Ch, KC and K, copied from the packed data); a maze they do not fit flips the route. */
  private uploadUbo(): void {
    const gl = this.gl;
    const U = packUbo(this.packed!, this.uboN, this.uboData);
    if (!U) { this.dropUbo(); return; }
    this.uboData = U;
    if (!this.uboBuf) {
      this.uboBuf = gl.createBuffer()!;
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.uboBuf);
      gl.bufferData(gl.UNIFORM_BUFFER, 16 * this.uboN, gl.DYNAMIC_DRAW);
    } else gl.bindBuffer(gl.UNIFORM_BUFFER, this.uboBuf);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, U.data, 0, 4 * U.used);
    gl.bindBuffer(gl.UNIFORM_BUFFER, null);
    this.wgHook?.ubo(U.data, 16 * U.used, 16 * this.uboN); // K1805 s2
  }

  /**
   * K1456 S18: every program back to the texture route, for the rest of the page (a maze whose Ch, KC and K
   * outgrow the block; they recompile). Programs still in flight are kept until dispose.
   */
  private dropUbo(): void {
    const gl = this.gl;
    this.uboN = 0;
    this.uboData = null;
    if (this.uboBuf) { gl.deleteBuffer(this.uboBuf); this.uboBuf = null; }
    for (const set of this.allSets()) for (const g of set ?? []) {
      if (g.job) this.zombies.push(g.job);
      else if (g.prog) gl.deleteProgram(g.prog);
      if (g.fence) gl.deleteSync(g.fence);
      g.job = null; g.prog = null; g.fence = null;
    }
    this.rprogs = null;
    this.lprogs = [null, null];
    this.drawnSets.clear();
    this.remake?.();
  }

  /** The tables' grid, mapped to target pixels by the inverse of map: [x0, y0, x1, y1] clamped to w x h.
   *  K1649 s2: pad (world units, each side) grows the grid first: the flow's warp reaches that far past it. */
  gridRect(map: GfMap, w: number, h: number, pad = 0): [number, number, number, number] {
    const T = this.T!;
    const xs = [(T.gx0 - pad - map[1]) / map[0], (T.gx0 + T.gW * T.G + pad - map[1]) / map[0]];
    const ys = [(T.gy0 - pad - map[3]) / map[2], (T.gy0 + T.gH * T.G + pad - map[3]) / map[2]];
    const x0 = Math.max(0, Math.floor(Math.min(xs[0], xs[1]))); const x1 = Math.min(w, Math.ceil(Math.max(xs[0], xs[1])));
    const y0 = Math.max(0, Math.floor(Math.min(ys[0], ys[1]))); const y1 = Math.min(h, Math.ceil(Math.max(ys[0], ys[1])));
    return [x0, y0, Math.max(x0, x1), Math.max(y0, y1)];
  }

  /** Draw into target (bound and cleared here) over rect; the world point of fragment (fx, fy) is map's.
   *  K1456: false when no program that may draw is ready yet (the caller keeps today's frame). */
  /** K1649 s1: clip, when given, draws only that part of rect (clears included) over the target's last draw,
   *  provided nothing the draw reads but the pulses' clocks changed since (regionSig); else the whole rect. */
  draw(target: GfTarget, map: GfMap, rect: [number, number, number, number], time = true, clip: readonly [number, number, number, number] | null = null): boolean {
    const gl = this.gl;
    const T = this.T;
    const P = this.packed;
    if (!T || !P) return false;
    if (this.pack !== target.uint && !target.float) throw new Error("GfPass: a packed pass draws into a uint target, and only it");
    if (this.wgHook) return this.drawWg(target, map, rect); // K1805 s2: the WebGPU backend draws instead
    if (this.asyncCompile) this.pollPrograms();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.w, target.h);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);
    // The programs to draw: a half (mediump-int) tier only while every index fits mediump's 16 bits.
    const halfOk = Math.max(T.nV, T.nK, T.nA, T.nCh) < 32000;
    // K1362 s12 kz: a program for frames with (or without) a corner in some cell (cornerPlan).
    const corners = this.cellCorners;
    let rv = this.rv;
    let rvTex = this.rvTex;
    const lk = this.lk;
    // K1389 s2: the look form writes its colour to the target's second attachment; the original programs only o0.
    // K1468: a packed pass (one RGBA32UI attachment) keeps the target's [ATT0], the only layout ANGLE's D3D11 link compiles
    if (!target.float && !target.uint && target.n > 1) gl.drawBuffers(lk ? (target.n > 2 ? [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2] : [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]) : [gl.COLOR_ATTACHMENT0, gl.NONE]);
    if (lk && !this.lprogs[rv ? 1 : 0]) this.lprogs[rv ? 1 : 0] = this.lplan!(!!rv);
    // K1456: draw the routed set once its full program is ready; while a newly routed set (a reveal's
    // form, say) still compiles, the best ready set draws instead, so the maze never leaves the screen.
    let progs: GfProg[] | null = null;
    let from: GfProg[] | null = null;
    for (const set of this.drawSets()) {
      const cand = set.filter((g) => g.state === "ready" && (!g.tier || !g.tier.half || halfOk) && (!g.when || (g.when === "corners") === corners));
      if (cand.some((g) => !g.tier) && GfPass.fullsOf(set).every((g) => cand.includes(g))) { progs = cand; from = set; break; }
    }
    // K1456 S22: the quick tier draws while no full set can (or held, for probes); a full set's first draw is the
    // one swap frame, after which the quick program is freed and never drawn again
    const quick = this.quick && (!progs || this.quickHold) && this.quickDrawable() ? this.quick : null;
    if (quick) { progs = from = quick; if (this.quickAt.shown < 0) this.quickAt.shown = performance.now(); }
    if (!progs) return false;
    // K1456 S5: a reveal form with no reveal running (the reveal ended before the set it ends on compiled)
    // reads a table that shows every chain and corner, so it draws the rest picture, never a hidden maze
    if (!rv && (from === this.rprogs || from === this.lprogs[1] || quick)) { rvTex = this.revealAllTex(T); rv = { oK: 0 }; }
    if (!quick) {
      if (!this.drawn && this.quickAt.shown >= 0) this.quickAt.full = performance.now();
      this.drawn = true;
      this.reapQuick();
      if (from) this.drawnSets.add(from);
    }
    const routed = progs.length > 1;
    const pieces = this.pieces;
    // K1649 s1: a region draw scissors its clears too, so the target keeps the last draw outside the clip
    const sig = this.regionSig(target, map, rect, progs);
    const last = this.lastSig;
    this.lastSig = sig;
    this.region = clip !== null && last !== null && last.length === sig.length && sig.every((v, i) => Object.is(v, last[i]));
    const [x0, y0, x1, y1] = this.region ? [Math.max(rect[0], clip![0]), Math.max(rect[1], clip![1]), Math.min(rect[2], clip![2]), Math.min(rect[3], clip![3])] : rect;
    if (this.region) {
      if (x1 <= x0 || y1 <= y0) return true;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
    }
    if (routed) target.ensureStencil();
    if (target.float) for (let i = 0; i < target.n; i++) gl.clearBufferfv(gl.COLOR, i, [0, 0, 0, 0]);
    else if (target.uint) for (let i = 0; i < target.n; i++) gl.clearBufferuiv(gl.COLOR, i, [0, 0, 0, 0]);
    else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (routed && !pieces) { gl.stencilMask(0xff); gl.depthMask(true); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0); }
    if (x1 <= x0 || y1 <= y0) return true;
    if (pieces) {
      // K1362 s7: pass 1 draws into the pieces (over the target's depth-stencil): their old contents are never read
      // (pass 2 reads only the pixels pass 1 just wrote), so a tile-based GPU need not load them
      pieces.bind(target.w, target.h, target.depthStencil!);
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, pieces.tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
      gl.stencilMask(0xff); gl.depthMask(true); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0);
    }
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    // K1362 s15 zc: the route is the depth class P0 writes (gf_glsl.ts zClass), with no stencil: P0 always, then the
    // ramp tier at depth 0 (GEQUAL: class 0 only) and full at depth 1 (LEQUAL: class 1 only), neither writing depth
    const zc = progs.some((g) => g.tier?.zc === true);
    if (zc) gl.enable(gl.DEPTH_TEST);
    if (routed && !zc) {
      // stencil 0 = no program has drawn the pixel yet; a program that draws it (does not discard) moves it to 1
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 0xff);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    }
    if (rv) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, rvTex); }
    if (lk) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.lkTex); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.lkPTex); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, this.ptTex); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, this.dynTex); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, this.fxTex); if (this.exTex) { gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, this.exTex); } gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, this.gwTex); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, this.rtTex); }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    if (this.uboBuf) { gl.bindBufferBase(gl.UNIFORM_BUFFER, GF_UBO_BIND, this.uboBuf); gl.bindBuffer(gl.UNIFORM_BUFFER, null); } // K1456 S18
    gl.bindVertexArray(this.vao);
    const ext = time ? this.ext : null;
    let q: WebGLQuery | null = null; let e: WebGLQuery | null = null;
    if (ext) { q = gl.createQuery()!; gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    for (let pi = 0; pi < progs.length; pi++) {
      const g = progs[pi];
      if (zc) {
        if (g.tier?.zc) { gl.depthFunc(gl.ALWAYS); gl.depthMask(true); gl.depthRange(0, 1); }
        else if (g.tier) { gl.depthFunc(gl.GEQUAL); gl.depthMask(false); gl.depthRange(0, 0); }
        else { gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.depthRange(1, 1); }
      } else if (routed && pi === progs.length - 1) {
        // the last program writes no route: KEEP lets the stencil test run before the shader even though it discards
        gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        if (this.skip) { gl.enable(gl.STENCIL_TEST); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); }
      }
      if (g.split === 1) {
        // pass 1 keeps a pixel (stencil 1) unless it discards; it runs on every pixel of the rect
        gl.stencilFunc(gl.ALWAYS, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        if (this.skip) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.depthMask(true); }
      } else if (g.split === 2) {
        // pass 2 draws exactly pass 1's pixels into the target, reading their pieces
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.stencilFunc(gl.EQUAL, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        if (this.skip) { gl.disable(gl.STENCIL_TEST); gl.depthFunc(gl.GREATER); gl.depthMask(false); }
        // piece j at unit 1 + j, the corners at unit 4 (uP3); a piece the tier does not hold, nothing
        for (let i = 0; i < 4; i++) { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, pieces!.unit(i)); }
        gl.activeTexture(gl.TEXTURE0);
      }
      if (g.part === 0) {
        // K1456 S9: pass C draws the carried values into its own target over the same route, cleared to 0 (none)
        const C = (this.cjT ??= new GfHalf(gl));
        C.bind(target.w, target.h, target.depthStencil!);
        gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0]);
        gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      } else if (g.part === 1) {
        // K1456 S6: pass A draws the look's inputs into its own target over the route (the stencil test the full
        // program has, EQUAL 0 / KEEP), cleared first to w = ~0: a pixel A discards, B discards too (gf_halves.ts)
        const H = (this.halfT ??= new GfHalf(gl));
        H.bind(target.w, target.h, target.depthStencil!);
        gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0xffffffff]);
        gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        if (this.cjT) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.cjT.tex); gl.activeTexture(gl.TEXTURE0); }
      } else if (g.part === 2) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.halfT!.tex); gl.activeTexture(gl.TEXTURE0);
      }
      gl.useProgram(g.prog);
      const u = (n: string): WebGLUniformLocation | null => g.u.get(n) ?? null;
      gl.uniform1i(u("uD"), 0);
      if (g.split === 2) for (let i = 0; i < 4; i++) gl.uniform1i(u(`uP${i}`), 1 + i);
      if (g.part === 2) gl.uniform1i(u("uHA"), 1);
      if (g.part === 1) gl.uniform1i(u("uCJ"), 2);
      if (rv) { gl.uniform1i(u("uRv"), 5); gl.uniform1i(u("uORvK"), rv.oK); }
      if (lk) { gl.uniform1i(u("uLk"), 6); gl.uniform1i(u("uLkP"), 7); gl.uniform1f(u("uLkG"), lk.gap); gl.uniform1f(u("uLkF"), lk.fade); gl.uniform1i(u("uPt"), 8); const G = knotUniformValues().uKGold; gl.uniform3f(u("uGold"), G ? G[0] : 1, G ? G[1] : 0.8235, G ? G[2] : 0.2902); gl.uniform1i(u("uDyn"), 9); const U = knotUniformValues(); const KP = U.uKPulse; gl.uniform4f(u("uKPulseU"), KP ? KP[0] : 0, KP ? KP[1] : 0, KP ? KP[2] : 2.5, KP ? KP[3] : 1); const KR = U.uKReach; const KH = U.uKHead; gl.uniform4f(u("uKReachU"), KR ? KR[0] : 1e6, KR ? KR[1] : 1, U.uKPaint ? U.uKPaint[3] : 0.5, KH ? KH[0] : 0); gl.uniform2f(u("uKPulse2U"), KH ? KH[1] : 0, KH ? KH[2] : 0); const PC = U.uKHlPulse; gl.uniform3f(u("uPulseCol"), PC ? PC[0] : 1, PC ? PC[1] : 1, PC ? PC[2] : 1); const TU = U.uKTele; gl.uniform4f(u("uTeleU"), TU ? TU[0] : 0, TU ? TU[1] : 0, TU ? TU[2] : 0, TU ? TU[3] : 0); gl.uniform1f(u("uTeleAtU"), this.teleAtU); const HV = U.uKHlHover; gl.uniform1f(u("uTeleScale"), HV ? HV[3] : 1); const PW = U.uKPath; gl.uniform1f(u("uPulseW"), PW ? PW[2] : 1); gl.uniform1i(u("uFx"), 10); gl.uniform1f(u("uFxStyle"), U.uKFx ? U.uKFx[0] : 0); const FP = U.uKFx2; gl.uniform4f(u("uFxPh"), FP ? FP[0] : 0, FP ? FP[1] : 0, FP ? FP[2] : 0, FP ? FP[3] : 0); gl.uniform1f(u("uFxLive"), this.fxLive ? 1 : 0); const EX = this.ex; gl.uniform1i(u("uEx"), 11); gl.uniform1i(u("uOExK"), EX ? EX.oK : 0); gl.uniform1f(u("uExLive"), EX ? 1 : 0); gl.uniform1i(u("uExLook"), EX ? EX.look : 0); gl.uniform1f(u("uExTw"), EX ? EX.tw : 0); gl.uniform1f(u("uExOn"), EX ? EX.on : 0); gl.uniform1f(u("uExBr"), EX ? EX.breath : 1); const RM = this.rim; gl.uniform4f(u("uRimA"), RM ? RM.a[0] : -1, RM ? RM.a[1] : 0, RM ? RM.a[2] : 0, RM ? RM.a[3] : 0); gl.uniform4f(u("uRimB"), RM ? RM.b[0] : 0, RM ? RM.b[1] : 0, RM ? RM.b[2] : 1, RM ? RM.b[3] : 0); gl.uniform4f(u("uRimC"), RM ? RM.c[0] : 1, RM ? RM.c[1] : 0, RM ? RM.c[2] : 1, RM ? RM.c[3] : 0); gl.uniform3f(u("uHov"), RM ? RM.hov[0] : 1, RM ? RM.hov[1] : 1, RM ? RM.hov[2] : 1); gl.uniform1i(u("uGw"), 12); gl.uniform1f(u("uGwLive"), this.gwLive ? 1 : 0);  gl.uniform1i(u("uRt"), 13); const MK = this.mk; gl.uniform4fv(u("uMkA[0]"), MK ? MK.a : NO_MARKERS); gl.uniform4fv(u("uMkB[0]"), MK ? MK.b : NO_MARKERS_B); }
      gl.uniform1i(u("uGi"), lk && this.gwLive ? this.gwInh : 0); // K1604 s11: the inherited windows (gf_inherit.ts)
      gl.uniform1f(u("uGapSh"), lk && this.pack ? this.gapShadow : 0); // K1688: the shadow gap
      const o = P.o;
      const B = g.ubo && this.uboData ? this.uboData.o : o; // K1456 S18: Ch, KC and K at the block's offsets
      gl.uniform1i(u("uOCh"), B.ch); gl.uniform1i(u("uOV"), o.v); gl.uniform1i(u("uOPin"), o.pin); gl.uniform1i(u("uOArm"), o.arm);
      gl.uniform1i(u("uOK"), B.k); gl.uniform1i(u("uOChk"), o.chk); gl.uniform1i(u("uOCell"), o.cell); gl.uniform1i(u("uOChL"), o.chl); gl.uniform1i(u("uOKL"), o.kl);
      gl.uniform1i(u("uOKC"), B.kc); gl.uniform1i(u("uOKB"), o.kb); gl.uniform1i(u("uOKA"), o.ka); gl.uniform1i(u("uOKP"), o.kp);
      gl.uniform1f(u("uH"), T.h); gl.uniform1f(u("uW"), T.W); gl.uniform1f(u("uAA"), T.aa); gl.uniform1f(u("uSigma"), T.sigma);
      gl.uniform1f(u("uZt"), T.zt); gl.uniform1f(u("uWin"), T.win); gl.uniform1f(u("uRc"), T.rc);
      if (this.home) gl.uniform1f(u("uHomeZ"), (Math.max(0, this.homeFade) * T.amp) / T.win);
      gl.uniform4f(u("uGrid"), T.gx0, T.gy0, T.G, 0);
      gl.uniform2i(u("uGDim"), T.gW, T.gH);
      gl.uniform4f(u("uMap"), map[0], map[1], map[2], map[3]);
      const FL = this.flow; // K1649 s2: the flow's warp (gf_flow.ts)
      gl.uniform4f(u("uFlow"), FL[0], FL[1], FL[2], 0);
      if (FL[0] > 0) gl.uniform4uiv(u("uFlowPerm[0]"), this.flowPerm);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (routed) {
      gl.disable(gl.STENCIL_TEST);
      if (zc) { gl.disable(gl.DEPTH_TEST); gl.depthRange(0, 1); gl.depthMask(true); gl.depthFunc(gl.LESS); }
      // the route is per pass: a tile-based GPU need not store it
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_STENCIL_ATTACHMENT]);
    }
    if (pieces) {
      for (let i = 0; i < 4; i++) { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
      gl.activeTexture(gl.TEXTURE0);
    }
    if (progs.some((g) => g.part === 2)) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
    if (progs.some((g) => g.part === 1)) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
    if (rv) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
    if (lk) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); }
    if (ext && q) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      e = gl.createQuery()!;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, e);
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      this.pending.push({ q, e });
    }
    gl.bindVertexArray(null);
    gl.disable(gl.SCISSOR_TEST);
    // K1777 s1: without the extension a program's first draw may compile it (the Pixel), so fence the draw: until it
    // signals nothing reads a status that would wait behind that compile (gpuBusy)
    if (this.khr === false && progs.some((g) => !this.drawnProgs.has(g))) {
      for (const g of progs) this.drawnProgs.add(g);
      if (this.drawFence) gl.deleteSync(this.drawFence);
      this.drawFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
    return true;
  }

  /**
   * K1649 s1: everything draw() reads but the pulses' clocks (uKPulse x, y, w and uKPaint w: lkPulse's alone, so
   * they change only the pixels gf_pulse_region.ts bounds). A region draw needs it unchanged since the last draw.
   * A uniform or state draw() starts reading goes in here too: gf_pulse_region.test.ts lists draw()'s uniforms.
   */
  private regionSig(target: GfTarget, map: GfMap, rect: readonly number[], progs: GfProg[]): unknown[] {
    const U = knotUniformValues();
    const s: unknown[] = [target, target.fbo, target.tex[0], target.w, target.h, ...map, ...rect, progs.length, ...progs,
      this.T, this.packed, this.ups, this.cellCorners, this.texRows, this.home, this.homeFade, this.pieces, this.skip,
      this.lkPVer, this.ptVer, this.dynVer, this.fxVer, this.lkVer, this.lkRows, this.gwVer, this.gwLive, this.gwInh,
      this.rtVer, this.teleAtU, this.fxLive, this.lk?.gap, this.lk?.fade, this.rv?.oK, this.rvRows,
      this.ex?.oK, this.ex?.on, this.ex?.look, this.ex?.breath, this.ex?.tw, this.exRows,
      ...this.flow, this.flowPermVer, this.gapShadow];
    const at =(a: ArrayLike<number> | null | undefined, ...i: number[]): void => { for (const k of i) s.push(a ? a[k] : undefined); };
    at(U.uKGold, 0, 1, 2); at(U.uKPulse, 2); at(U.uKReach, 0, 1); at(U.uKHead, 0); at(U.uKHlPulse, 0, 1, 2);
    at(U.uKTele, 0, 1, 2, 3); at(U.uKHlHover, 3); at(U.uKPath, 2); at(U.uKFx, 0); at(U.uKFx2, 0, 1, 2, 3);
    // values, not objects: setLook gets new rim and marker objects most frames
    const RM = this.rim;
    s.push(!RM);
    if (RM) { at(RM.a, 0, 1, 2, 3); at(RM.b, 0, 1, 2, 3); at(RM.c, 0, 1, 2, 3); at(RM.hov, 0, 1, 2); }
    const MK = this.mk;
    s.push(!MK);
    if (MK) { s.push(MK.a.length, MK.b.length); for (let i = 0; i < MK.a.length; i++) s.push(MK.a[i]); for (let i = 0; i < MK.b.length; i++) s.push(MK.b[i]); }
    return s;
  }

  /**
   * K1805 s2: draw()'s frame through the WebGPU backend: the first set (drawSets' order) whose full programs all have
   * pipelines, each full program over every pixel of the rect (no tier route, no region draw), with the uniform
   * values draw() sets (the same conditions) and its tables by slot. WebGPU's fragment y runs top-down, so the scissor
   * is flipped here and every target stays in that row order (the composite reads at its own pixel). The world map is
   * WebGL's own: the port evaluates it on WebGL's row, gfFcH - y, as WebGL's fused multiply-add (K1805 s9b, wgFmaMap).
   */
  private drawWg(target: GfTarget, map: GfMap, rect: [number, number, number, number]): boolean {
    const wg = this.wgHook!;
    const T = this.T!;
    const P = this.packed!;
    const lk = this.lk;
    let rv = this.rv;
    let rvSlot = "rv";
    this.wgWant(wg);
    let from: GfProg[] | null = null;
    for (const set of this.drawSets()) if (GfPass.fullsOf(set).every((g) => wg.has(g.src))) { from = set; break; }
    if (!from) return false;
    if (!rv && (from === this.rprogs || from === this.lprogs[1])) { this.revealAllTex(T); rvSlot = "rvAll"; rv = { oK: 0 }; }
    const H = target.h;
    const o = P.o;
    const steps: GfWgStep[] = GfPass.fullsOf(from).map((g) => {
      const v: Record<string, number | ArrayLike<number>> = {};
      if (rv) v.uORvK = rv.oK;
      if (lk) {
        const U = knotUniformValues();
        const G = U.uKGold; v.uLkG = lk.gap; v.uLkF = lk.fade; v.uGold = G ? [G[0], G[1], G[2]] : [1, 0.8235, 0.2902];
        const KP = U.uKPulse; v.uKPulseU = KP ? [KP[0], KP[1], KP[2], KP[3]] : [0, 0, 2.5, 1];
        const KR = U.uKReach; const KH = U.uKHead;
        v.uKReachU = [KR ? KR[0] : 1e6, KR ? KR[1] : 1, U.uKPaint ? U.uKPaint[3] : 0.5, KH ? KH[0] : 0];
        v.uKPulse2U = [KH ? KH[1] : 0, KH ? KH[2] : 0];
        const PC = U.uKHlPulse; v.uPulseCol = PC ? [PC[0], PC[1], PC[2]] : [1, 1, 1];
        const TU = U.uKTele; v.uTeleU = TU ? [TU[0], TU[1], TU[2], TU[3]] : [0, 0, 0, 0];
        v.uTeleAtU = this.teleAtU;
        const HV = U.uKHlHover; v.uTeleScale = HV ? HV[3] : 1;
        const PW = U.uKPath; v.uPulseW = PW ? PW[2] : 1;
        v.uFxStyle = U.uKFx ? U.uKFx[0] : 0;
        const FP = U.uKFx2; v.uFxPh = FP ? [FP[0], FP[1], FP[2], FP[3]] : [0, 0, 0, 0];
        v.uFxLive = this.fxLive ? 1 : 0;
        const EX = this.ex;
        v.uOExK = EX ? EX.oK : 0; v.uExLive = EX ? 1 : 0; v.uExLook = EX ? EX.look : 0; v.uExTw = EX ? EX.tw : 0;
        v.uExOn = EX ? EX.on : 0; v.uExBr = EX ? EX.breath : 1;
        const RM = this.rim;
        v.uRimA = RM ? RM.a : [-1, 0, 0, 0]; v.uRimB = RM ? RM.b : [0, 0, 1, 0]; v.uRimC = RM ? RM.c : [1, 0, 1, 0];
        v.uHov = RM ? RM.hov : [1, 1, 1];
        v.uGwLive = this.gwLive ? 1 : 0;
        const MK = this.mk; v.uMkA = MK ? MK.a : NO_MARKERS; v.uMkB = MK ? MK.b : NO_MARKERS_B;
      }
      v.uGi = lk && this.gwLive ? this.gwInh : 0;
      v.uGapSh = lk && this.pack ? this.gapShadow : 0;
      const B = g.ubo && this.uboData ? this.uboData.o : o;
      v.uOCh = B.ch; v.uOV = o.v; v.uOPin = o.pin; v.uOArm = o.arm; v.uOK = B.k; v.uOChk = o.chk; v.uOCell = o.cell;
      v.uOChL = o.chl; v.uOKL = o.kl; v.uOKC = B.kc; v.uOKB = o.kb; v.uOKA = o.ka; v.uOKP = o.kp;
      v.uH = T.h; v.uW = T.W; v.uAA = T.aa; v.uSigma = T.sigma; v.uZt = T.zt; v.uWin = T.win; v.uRc = T.rc;
      if (this.home) v.uHomeZ = (Math.max(0, this.homeFade) * T.amp) / T.win;
      v.uGrid = [T.gx0, T.gy0, T.G, 0];
      v.uGDim = [T.gW, T.gH];
      v.uMap = map;
      v.gfFcH = H; // translate.ts WG_FC_H (a literal here, so the no-key path imports nothing of the port)
      const FL = this.flow;
      v.uFlow = [FL[0], FL[1], FL[2], 0];
      if (FL[0] > 0) v.uFlowPerm = this.flowPerm;
      return {
        src: g.src, out: g.part === 0 ? "cj" : g.part === 1 ? "half" : "out",
        clear: g.part === 1 ? [0, 0, 0, 0xffffffff] : [0, 0, 0, 0], vals: v,
        tex: { uD: "tex", uHA: "half", uCJ: "cj", uRv: rvSlot, uLk: "lk", uLkP: "lkP", uPt: "pt", uDyn: "dyn", uFx: "fx", uEx: "ex", uGw: "gw", uRt: "rt" },
      };
    });
    const [x0, y0, x1, y1] = rect;
    if (!wg.draw(steps, target.w, target.h, [x0, H - y1, Math.max(0, x1 - x0), Math.max(0, y1 - y0)])) return false;
    this.drawn = true;
    this.drawnSets.add(from);
    this.region = false;
    this.lastSig = null;
    return true;
  }

  /** Collect finished timer queries. */
  poll(): void {
    const gl = this.gl;
    const ext = this.ext;
    if (!ext) return;
    while (this.pending.length) {
      const { q, e } = this.pending[0];
      if (!gl.getQueryParameter(e, gl.QUERY_RESULT_AVAILABLE) || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      this.pending.shift();
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) this.disjoint++;
      else {
        this.gpuMs.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
        this.emptyMs.push(gl.getQueryParameter(e, gl.QUERY_RESULT) / 1e6);
      }
      gl.deleteQuery(q);
      gl.deleteQuery(e);
    }
  }

  dispose(): void {
    const gl = this.gl;
    for (const { q, e } of this.pending) { gl.deleteQuery(q); gl.deleteQuery(e); }
    this.pending = [];
    for (const set of this.allSets()) for (const g of set ?? []) {
      if (g.job) { gl.deleteProgram(g.job.prog); gl.deleteShader(g.job.vs); gl.deleteShader(g.job.fs); g.job = null; }
      if (g.prog) gl.deleteProgram(g.prog);
      if (g.fence) { gl.deleteSync(g.fence); g.fence = null; }
    }
    for (const j of this.zombies) { gl.deleteProgram(j.prog); gl.deleteShader(j.vs); gl.deleteShader(j.fs); } // K1456 S18
    this.zombies = [];
    if (this.uboBuf) { gl.deleteBuffer(this.uboBuf); this.uboBuf = null; }
    this.halfT?.dispose();
    this.halfT = null;
    this.cjT?.dispose();
    this.cjT = null;
    if (this.rvTex) gl.deleteTexture(this.rvTex);
    if (this.rvAllTex) gl.deleteTexture(this.rvAllTex);
    if (this.fxTex) gl.deleteTexture(this.fxTex);
    if (this.exTex) gl.deleteTexture(this.exTex);
    this.pieces?.dispose();
    gl.deleteVertexArray(this.vao);
    gl.deleteTexture(this.tex);
  }
}

// The app's composite: the pass's (ink, coverage) target over the canvas,
// premultiplied (ink over the fill).
export const COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uC;
uniform vec3 uFill;
uniform vec3 uInk;
uniform float uFlip;
out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  if (uFlip > 0.5) q.y = textureSize(uC, 0).y - 1 - q.y;
  vec4 c = texelFetch(uC, q, 0);
  float ink = c.x; float cov = c.y;
  o = vec4(uInk * ink + uFill * cov * (1.0 - ink), ink + (1.0 - ink) * cov);
}`;

// K1468: ONE OUTPUT PER PROGRAM. ANGLE's D3D11 link compiles a pixel shader for one output layout only: the first
// output alone (GetDefaultOutputLayoutFromShader). The look forms wrote three targets, so their first draw compiled
// the [ATT0, ATT1, ATT2] variant synchronously on the GPU process's main thread: 50-70 s on a cold shader cache, and
// the GPU watchdog killed the process (context lost, gf recompiled, the loop repeated). KHR_parallel_shader_compile
// never reaches that compile. packForm gives every app program one RGBA32UI output instead (x, y, z = the three
// targets' bytes, w 0), and packComp reads it, so the link's variant is the one every draw uses.
// Bit-exact with the RGBA8 targets on the desktop's AMD (.claude/probes/K1468/exact.mjs, 697k values, NaN and
// infinities included): AMD exports colour to an 8-bit target as fp16 rounded toward zero, then rounds that to the
// byte, so gfB truncates the float to fp16's 10 mantissa bits before rounding (byte = fp16 * 255 + 0.5 has no ties).
// Other GPUs round the fp32 itself: there gfB's byte can be 1 lower where x * 255's fraction is in [0.5, 0.63).
// The read: RGBA8 -> float is k / 255 correctly rounded, which a shader division is not (504 of 1024 bytes 1 ulp off
// on D3D11), so the bytes index a table of those floats (GF_U8, exact).
const PACK_BLOCK = "layout(location = MAXP) out uvec2 o3;\n#else\n";
const PACK_END = "#if defined(SPLIT1) && defined(SPLITSKIP)\n";
const PACK_DECL = `layout(location = 0) out highp uvec4 oP; // K1468: packForm's one output
vec4 o0 = vec4(0.0); vec4 o1 = vec4(0.0); vec4 o2 = vec4(0.0);
highp uint gfB(highp vec4 v) {
  highp vec4 c = uintBitsToFloat(floatBitsToUint(clamp(v, 0.0, 1.0)) & 0xffffe000u);
  highp uvec4 b = uvec4(c * 255.0 + 0.5);
  return b.x | (b.y << 8) | (b.z << 16) | (b.w << 24);
}
`;
const PACK_WRITE = "#if !defined(PROBE) && !defined(SPLIT1)\n  oP = uvec4(gfB(o0), gfB(o1), gfB(o2), 0u); // K1468\n#endif\n";
// K1688: a look form (it declares lkSh) also writes lane w, the shadow gap (gf_look's lkSh, lkShB, lkShE; all 0
// unless uGapSh > 0, so gfB(oSh) is 0u, the background gap's word); the plain forms keep their text byte for byte (no
// cold compile for them). Not `oS`: gf_glsl's main declares a local float oS, which hides a global of that name.
const PACK_SH_DECL = "#define GF_PACKED 1\nvec4 oSh = vec4(0.0); // K1688: lane w\n";
const PACK_SH_WRITE = PACK_WRITE.replace("gfB(o2), 0u); // K1468", "gfB(o2), gfB(oSh)); // K1468; K1688: lane w");

/** K1468: a program's outputs (one to three vec4 targets: the plain and look forms) as one packed RGBA32UI output. */
export function packForm(src: string): string {
  const a = src.indexOf(PACK_BLOCK);
  const b = a < 0 ? -1 : src.indexOf("#endif\n", a);
  if (a < 0 || b < 0 || src.indexOf(PACK_BLOCK, a + 1) >= 0 || src.split(PACK_END).length !== 2) throw new Error("packForm: the output block or main's end moved");
  const head = a + PACK_BLOCK.length;
  if (!/^(?:(?:layout\(location = [0-2]\) )?out vec4 o[0-2];\n)+$/.test(src.slice(head, b))) throw new Error("packForm: unexpected outputs");
  const sh = src.includes("float lkSh = 0.0;");
  return src.slice(0, head) + PACK_DECL + (sh ? PACK_SH_DECL : "") + src.slice(b).replace(PACK_END, (sh ? PACK_SH_WRITE : PACK_WRITE) + PACK_END);
}

const GF_U8 = `const float GF_U8[256] = float[256](${Array.from({ length: 256 }, (_, k) => { const s = Math.fround(k / 255).toPrecision(9); return /[.e]/.test(s) ? s : `${s}.0`; }).join(", ")});
vec4 gfU8(highp uint w) { return vec4(GF_U8[w & 255u], GF_U8[(w >> 8) & 255u], GF_U8[(w >> 16) & 255u], GF_U8[w >> 24]); }
`;

/** K1468 s2: gf_look.ts LOOK_COMP_FS's fringe search after the generic rewrite, and its lazy form. */
const FRINGE: [string, string][] = [
  ["vec4 j = gfU8(texelFetch(uC, r, 0).y);", "highp uint jw = texelFetch(uC, r, 0).y;"],
  ["float bd = 1e9;", "float bd = 1e9; ivec2 rb = q;"],
  ["if (j.a > 0.0 && dd < bd) { bd = dd; k = j; hh = gfU8(texelFetch(uC, r, 0).z); }\n    }\n",
    "if ((jw >> 24) != 0u && dd < bd) { bd = dd; rb = r; }\n    }\n    if (bd < 1e9) { highp uvec2 wb = texelFetch(uC, rb, 0).yz; k = gfU8(wb.x); hh = gfU8(wb.y); }\n"],
];

/** K1468: a composite over the RGBA8 targets uC (o0), uCo (o1) and uHi (o2) made to read packForm's one uint target uC. */
export function packComp(fs: string): string {
  const lane: Record<string, string> = { uC: "x", uCo: "y", uHi: "z", uSh: "w" };
  let out = fs.replace("uniform sampler2D uC;\n", "uniform highp usampler2D uC;\n" + GF_U8).replace("uniform sampler2D uCo;\n", "").replace("uniform sampler2D uHi;\n", "").replace("uniform sampler2D uSh;\n", "");
  out = out.replace(/texelFetch\((uC|uCo|uHi|uSh), ((?:[^(),]|\([^()]*\))+), 0\)/g, (_m, s: string, at: string) => `gfU8(texelFetch(uC, ${at}, 0).${lane[s]})`);
  out = out.replace(/textureSize\((uCo|uHi), 0\)/g, "textureSize(uC, 0)");
  // K1468 s2: the look composite's 5x5 fringe search tests each tap's label alpha only. Converting all four
  // bytes of 25 taps through GF_U8 doubled the composite's GPU time (0.25 vs 0.13 ms on link A, the RGBA8
  // targets' figure); the search now tests the alpha byte and converts the chosen texel once, same output.
  if (out.includes(FRINGE[0][0])) for (const [a, b] of FRINGE) {
    if (!out.includes(a)) throw new Error(`packComp: the fringe search changed (${a})`);
    out = out.replace(a, b);
  }
  if (!out.includes("usampler2D uC;") || /\buCo\b|\buHi\b|\buSh\b|sampler2D uC;/.test(out.replace("usampler2D uC;", ""))) throw new Error("packComp: a target read was not converted");
  return out;
}

/**
 * K1389 s1: the look's composite inputs: the colour table's texture and first colour texel (GfLookTable.oK), the
 * thread look (0 fill, 1 border, 2 both) and the border colour (w 1 when one is set, else the section's own stroke).
 */
/** gm (K1688): the shadow gap's composite, packed only: 0 the cut to the background, 1 the shadow (lane w). */
export interface GfLookComp { mode: number; bd: [number, number, number, number]; fx?: boolean; gm?: number }

export class GfComposite {
  // K1456: both composite programs compile async like the pass's (startProgram): on a cold cache even
  // this 525-char program waited 34 s in the queue behind gf's programs when its status was read.
  private job: ProgJob | null;
  private ljob: ProgJob | null;
  private prog: WebGLProgram | null = null;
  private lprog: WebGLProgram | null = null;
  private lu = new Map<string, WebGLUniformLocation | null>();
  private vao: WebGLVertexArrayObject;
  private uC: WebGLUniformLocation | null = null; private uFill: WebGLUniformLocation | null = null; private uInk: WebGLUniformLocation | null = null; private uFlip: WebGLUniformLocation | null = null;
  private khr: boolean | null = null;
  private err: string | null = null;
  /** K1764: when each composite program finished and how long its finish held main (probes). */
  readonly compileLog: { prog: string; done: number; finMs: number }[] = [];
  readonly gl: WebGL2RenderingContext;
  /** K1468: reads a packed pass's one RGBA32UI target (packComp). */
  readonly packed: boolean;
  constructor(gl: WebGL2RenderingContext, opts: { packed?: boolean } = {}) {
    this.gl = gl;
    this.packed = !!opts.packed;
    const pc = this.packed ? packComp : (fs: string): string => fs;
    this.job = startProgram(gl, GF_VS, pc(COMP_FS));
    this.ljob = startProgram(gl, GF_VS, pc(LOOK_COMP_FS));
    this.vao = gl.createVertexArray()!;
  }

  /** K1456: one frame's poll of the two composite programs. */
  poll(): void {
    if (this.err) return;
    const gl = this.gl;
    if (this.khr === null) this.khr = !!gl.getExtension("KHR_parallel_shader_compile");
    const step = (job: ProgJob | null, take: (p: WebGLProgram) => void): ProgJob | null => {
      if (!job) return null;
      if (this.khr && !gl.getProgramParameter(job.prog, COMPLETION_STATUS_KHR)) return job;
      const ft = performance.now();
      try {
        take(finishProgram(gl, job));
        this.compileLog.push({ prog: job === this.job ? "comp" : "lcomp", done: performance.now(), finMs: performance.now() - ft });
      } catch (e) {
        this.err = e instanceof Error ? e.message : String(e);
      }
      return null;
    };
    this.job = step(this.job, (p) => {
      this.prog = p;
      this.uC = gl.getUniformLocation(p, "uC");
      this.uFill = gl.getUniformLocation(p, "uFill");
      this.uInk = gl.getUniformLocation(p, "uInk");
      this.uFlip = gl.getUniformLocation(p, "uFlip");
    });
    if (!this.err) this.ljob = step(this.ljob, (p) => { this.lprog = p; });
  }

  /** K1456: the plain composite can draw / the look composite can draw / a compile failed. */
  get ready(): boolean { return !!this.prog; }
  get lookReady(): boolean { return !!this.lprog; }
  compileError(): string | null { return this.err; }
  /** Into the currently bound framebuffer (the canvas, or with `dest` the ripple filter's texture: its viewport, Y flipped), viewport w x h.
   *  K1456: false while the needed composite program still compiles (the caller keeps today's frame). */
  draw(src: GfTarget, fill: [number, number, number], ink: [number, number, number], look?: GfLookComp | null, dest?: { flip: boolean; w: number; h: number } | null): boolean {
    this.poll();
    if (look ? !this.lprog : !this.prog) return false;
    const gl = this.gl;
    gl.viewport(0, 0, dest ? dest.w : src.w, dest ? dest.h : src.h);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    // K1454: in the ripple filter's texture the composite writes its own alpha. K1474: on the canvas in
    // the fill look too: with a transparent backdrop (background "none", or intensity 0) keeping the
    // alpha left thread pixels at alpha 0, and the browser composited the page's CSS colour over the
    // premultiplied thread colour (section colours read exactly the backdrop, (21, 27, 40), too
    // light). The written coverage alpha is the standard over: over an opaque backdrop the
    // resulting alpha and colour are the ones keeping it produced, so that frame cannot move. The
    // border and both looks (and the look-off frame) keep the destination alpha exactly as before:
    // their captures must not move (K1474's scope is the fill look only).
    if (dest?.flip || look?.mode === 0) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    if (look) {
      if (!this.lu.size) for (const n of ["uC", "uCo", "uHi", "uLook", "uBd", "uFill", "uRvFx", "uFlip", "uGapM"]) this.lu.set(n, gl.getUniformLocation(this.lprog!, n));
      const u = (n: string): WebGLUniformLocation | null => this.lu.get(n) ?? null;
      gl.useProgram(this.lprog);
      // K1389 s2: the pass's second attachment holds the colours; K1425: the third holds the border indication
      // (K1468: a packed target holds all three in its one texture)
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.packed ? null : src.tex[1]);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.packed ? null : src.tex[2] ?? src.tex[0]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex[0]);
      gl.uniform1i(u("uC"), 0);
      gl.uniform1i(u("uCo"), 1);
      gl.uniform1i(u("uHi"), 2);
      gl.uniform1i(u("uLook"), look.mode);
      gl.uniform4f(u("uBd"), look.bd[0], look.bd[1], look.bd[2], look.bd[3]);
      gl.uniform3f(u("uFill"), fill[0], fill[1], fill[2]);
      gl.uniform1f(u("uRvFx"), look.fx ? 1 : 0);
      gl.uniform1f(u("uFlip"), dest?.flip ? 1 : 0);
      gl.uniform1f(u("uGapM"), this.packed ? look.gm ?? 0 : 0); // K1688
      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      return true;
    }
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex[0]);
    gl.uniform1i(this.uC, 0);
    gl.uniform3f(this.uFill, fill[0], fill[1], fill[2]);
    gl.uniform3f(this.uInk, ink[0], ink[1], ink[2]);
    gl.uniform1f(this.uFlip, dest?.flip ? 1 : 0);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    return true;
  }
  dispose(): void {
    const gl = this.gl;
    for (const job of [this.job, this.ljob]) if (job) { gl.deleteProgram(job.prog); gl.deleteShader(job.vs); gl.deleteShader(job.fs); }
    if (this.prog) gl.deleteProgram(this.prog);
    if (this.lprog) gl.deleteProgram(this.lprog);
    gl.deleteVertexArray(this.vao);
  }
}

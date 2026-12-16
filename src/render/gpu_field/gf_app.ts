// K1362 s2: form B's look drawn per pixel on the GPU in the app, under the
// link flag `rp=gf` (frame_loop.ts's label slot). Each changed frame the
// scene export and the tables (tables.ts) are built on main, packed and
// uploaded (gf_pack.ts), and the pass (gf_pass.ts) shades the tables' grid
// into an RGBA8 target of (ink, coverage); a RenderContainer in the ribbon's
// place composites it: the fill (one colour; section colours are a later
// stage) under the ink. The ribbon's base and fillets (root children 0, 1)
// are hidden while it runs.
//
// K1362 c1: the build leaves main. A frame whose samples moved gathers a lean
// input (`gatherSceneInputLean`: copies of the sample buffers, the crossing
// and junction slots; no diag) and posts it to the gf build worker
// (gf_worker.ts), which runs `gfBuild` (gf_build.ts: the lean scene and
// `buildTables`) and transfers the tables back; the frame after they arrive
// uploads them. One build in flight; a renderer change drops the one in
// flight. The first build after a renderer change, and every build without a
// worker (none, failed, or `__knotGfOpts.worker === false`), runs the same
// `gfBuild` in-thread. `__knotGf.verify = true` also builds each frame's
// tables the old way (the full export) in-thread and compares them bit for
// bit with what the pass receives (stats.verified, stats.mismatch).
//
// Probe access: globalThis.__knotGf (stats: build, pack, upload ms on main;
// the GPU pass's timer-query ms and the empty query's; pixels shaded; and
// counts(), the probe variant's candidates per pixel at the current frame).
import { Matrix, RenderContainer, Sprite, type Container, type WebGLRenderer } from "pixi.js";
import { buildFieldScene, type SceneExportInput } from "../field/scene_export";
import { gatherLeanSkeleton, gatherSceneInput, gatherSceneInputLean, type SceneExportCtx } from "../field/scene_export_hook";
import { splineBend, type SplineSamples } from "../../geometry/spline_generator";
import { buildTables, withHome, type GfTables } from "./tables";
import { CTRL_ARC, gfBuild, gfDepth, gfLookDraws, tablesDiff } from "./gf_build";
import type { GfKeys } from "./gf_keys";
import { GfRevealTable, gfRevealing } from "./gf_reveal";
import { GfExploreTable, gfExploring } from "./gf_explore";
import { knotUniformValues } from "../paint_model";
import { GfDynTable, GfFxTable, GfGapTable, GfLookGate, GfLookTable, GfPaintTable, dynKey, gfJointArcs, gfJointClear, gfMarkerUniforms, lookFade, lookGap, lookKey, paintKey, rimKey, rimUniforms, type GfDynSource, type GfGapSource, type GfMarkerUniforms, type GfPaintSource, type GfRimSource, GfRouteTable, routeDeclKey, type GfRouteSource } from "./gf_look";
import { kArcU, kChain, kWrap, type KChain, type KData } from "../paint_math";
import { gfInheritGw, gfInheritGwCache, gfInheritRowCache } from "./gf_inherit";
import { gfGapHeadsOf, type GfGapArg } from "./gf_gap"; // K1774 s2
import { GF_STAT_RING, GfComposite, GfPass, GfTarget, type GfMap } from "./gf_pass";
import type { QuickOpts } from "./gf_quick";
import { pulseClip, pulseReach, pulseSampleBox, type PulseRegionSource, type PxRect } from "./gf_pulse_region";
import { FLOW_AMP, FLOW_FREQ, FLOW_TIME_SCALE, flowPerm, flowPermPacked } from "./gf_flow";
import { GF_LOSS_LIMIT, GPU_LOST_EVENT, GPU_RESTORED_EVENT, GfLossGuard, sessionLossStore } from "../../app/context_loss";
import { gfWgFellBack, gfWgPictured } from "./gf_backend";
import { statRing } from "../../util/stat_ring";
import { gfBackend, gfFault, gfFaultHits, gfGpuName, gfQuick, gfTakesReveal, markGfPresented, setGfGpuBusy, setGfStatus } from "./gf_status";
import { GfWg, type GfUnderSprite } from "./gf_wgpu";
import { underQuad } from "./gf_backdrop";
import { backgroundMirror } from "../background";
import { rippleUniformValues } from "../pluck_ripple";

// K1688: the gapLook param's `shadow`: the under thread's fill and borders stay drawn in a crossing's
// gap and a soft dark shadow of this strength falls across both (Levi's pick of stage 1's look c)
const GAP_SHADOW = 0.45;
// K1713: while a pulse is lit and the knot moves, the border look's junction cut re-bakes (the hidden fans'
// rebuild plus the FX table) take at most this share of the wall clock; a layout held still this long re-bakes at once
const FX_JC_DUTY = 0.02;
const FX_JC_STILL_MS = 120;

interface GfReply {
  hello?: boolean;
  id?: number;
  T?: GfTables;
  K?: GfKeys;
  keysMs?: number;
  exportMs?: number;
  tablesMs?: number;
  workMs?: number;
  pool?: number;
  error?: string;
  // K1369 s4: a channel build (its channel's id) and what it carries; or,
  // with `why`, the worker closed that channel.
  chan?: number | "closed";
  cid?: number;
  why?: string;
  samples?: SplineSamples[];
  snapSeq?: number;
  snapAbs?: number;
  gatherMs?: number;
}
const FILL: [number, number, number] = [0.96, 0.93, 0.86];
const INK_AUTO: [number, number, number] = [0.12, 0.11, 0.09];
/** K1456 s2 (K1481): the idle compile poll's period while programs compile (pollCompileSoon). */
const COMPILE_POLL_MS = 250;
/** K1456 S6: how many programs the compile worker links side by side (`__knotGfOpts.cpar` overrides). */
const COMPILE_PAR = 2;
/** K1456 S22: a quick link in the compile worker at most this long (ms) is a disk cache hit: a warm visit, no quick
 *  tier (`__knotGfOpts.qwarm` overrides). */
const QUICK_WARM_MS = 300;
/**
 * K1764: without KHR_parallel_shader_compile every compile holds the GPU process's main thread (the page's every
 * draw) for its whole length, so programs the picture can do without wait for this long with no input, no reveal and
 * the loader gone (gf_pass.ts lazyNext).
 */
const IDLE_COMPILE_MS = 2000;
// K1764: the page's last input and the pointers down, for that idle slot (one set of listeners a page)
let lastInputAt = -1;
const pointersDown = new Set<number>();
let inputWatched = false;
const watchInput = (): void => {
  if (inputWatched || typeof window === "undefined") return;
  inputWatched = true;
  const note = (): void => { lastInputAt = performance.now(); };
  const o = { capture: true, passive: true } as const;
  const up = (e: PointerEvent): void => { pointersDown.delete(e.pointerId); note(); };
  window.addEventListener("pointerdown", (e) => { pointersDown.add(e.pointerId); note(); }, o);
  window.addEventListener("pointerup", up, o);
  window.addEventListener("pointercancel", up, o);
  window.addEventListener("pointermove", (e) => { if (e.buttons) note(); }, o);
  window.addEventListener("keydown", note, o);
  window.addEventListener("wheel", note, o);
};
/** K1680: the snapshot channel's builds use up to this many slice workers (false = the gf worker alone, as K1643 s5
 * left it). 4 on A's drag: installs 17.3 -> 19.1 a second (8 gains 0.3 more but moves main's gap window +0.7 ms). */
const CHAN_SLICES: boolean | number = 4;

export interface GfApp { frame(): void; after(): void; dispose(): void; busy(): boolean }
// K1369 s4: the builds in flight by gesture (gf_build.ts gfDepth; the
// `__knotGfOpts` knobs `depth` and `gesture` override it).
let warned = false;
// K1468: the context-loss guard, one per page (app/context_loss.ts GfLossGuard): gf apps come and go across a restore.
let lossGuard: GfLossGuard | null = null;
// K1725 s1: `gfx=lost` starts the guard at its limit (the page after a second loss's Reload), storing nothing.
const gfLossGuard = (): GfLossGuard =>
  (lossGuard ??= new GfLossGuard(gfFault() === "lost" ? { read: () => String(GF_LOSS_LIMIT), write: () => {} } : sessionLossStore()));

// K1725 s1: the GPU's name for the status line (gf_status.ts gfGpuName; main reads it too, K1456 S12).
const gpuName = gfGpuName;

// The `__knotGfOpts` knobs (createGfApp's probe-only knobs comment lists the K1369 ones).
type GfOpts = {
  worker?: boolean; verify?: boolean; pool?: boolean; chanPool?: boolean | number; freeze?: boolean; redraw?: boolean; cap?: number;
  depth?: number; gate?: boolean; fillets?: boolean; gesture?: boolean; chan?: boolean;
  /** K1383 s1: false draws no reveal (the pre-K1383 gf look, for A/Bs). */
  reveal?: boolean;
  /** K1389 s1: false draws the pre-K1389 look (cream fill, ink outlines) in place of today's thread look. */
  look?: boolean;
  /** K1472 s3: true lets gf take over while a reveal runs (probes that pin the reveal clock). */
  midReveal?: boolean;
  /** K1649 s2: false keeps the flow's sway in the ribbon update (today's displaced samples; for A/Bs). */
  sflow?: boolean;
  /** K1456 S6: programs the compile worker links side by side (1: one at a time, as before S6). */
  cpar?: number;
  /** K1456 S11: the first picture's programs linked side by side (default: all of them; 0: `cpar`, as before S11). */
  cfpar?: number;
  /** K1456 S7: false lets the compile worker start other programs beside the first picture's (as before S7). */
  cgate?: boolean;
  /** K1456 S22: the quick first tier (gf_quick.ts); unset: `gfx=quick`. */
  quick?: boolean;
  /** K1456 S23: probes only: the quick program's form (gf_quick.ts QuickOpts: S22's, the first S23 form, cuts). */
  qform?: QuickOpts;
  /** K1456 S22: "alone" links the quick program first and alone; default "with": beside the first picture's full
   * ones (cold A_4 / daily, medians of 3: full look 22.6 / 22.1 s against 24.4 / 24.3, first picture 3.8 / 4.4
   * against 3.4 / 3.6). */
  cquick?: "alone" | "with";
  /** K1456 S22: the quick tier keeps drawing after the full programs are ready (probes: its pictures). */
  qhold?: boolean;
  /** K1456 S22: a quick link in the compile worker at most this long (ms) means a warm visit: no quick tier. */
  qwarm?: number;
  /** K1456 S6: the full programs as two passes (gf_halves.ts); unset: only on ANGLE's Direct3D. */
  halves?: boolean;
  /** K1456 S18: Ch, KC and K read from a uniform block (gf_ubo.ts); unset: only on ANGLE's Direct3D. */
  ubo?: boolean;
  /** K1738: false starts the compile worker with the first frame that has samples (as before), not with the app;
   *  K1803: and no gfPrestart. */
  early?: boolean;
};
const opts = (): GfOpts => (globalThis as unknown as { __knotGfOpts?: GfOpts }).__knotGfOpts ?? {};
// K1439: home membership, the `gfh=1` render flag (gf_status.ts gfBootGlobals sets it before the URL rewrite)
const gfHome = (): boolean => (globalThis as { __knotGfHome?: boolean }).__knotGfHome === true;
// K1482 s23: the corner retry, on with `gfh=1` unless `gfk=0` (gf_status.ts gfBootGlobals, K1524); undefined = off
const gfKRetry = (): true | undefined => ((globalThis as { __knotGfKRetry?: boolean }).__knotGfKRetry === true && gfHome() ? true : undefined);

/** The app pass's two class switches for the context `g` (makePass, gfPrestart). */
const passStatics = (g: WebGL2RenderingContext): void => {
  // K1456 S6: the two-pass full programs only where FXC compiles them (ANGLE on Direct3D): elsewhere the
  // second pass's cost is unmeasured (the Pixel: K1740)
  GfPass.halves = opts().halves ?? /Direct3D/.test(gpuName(g));
  // K1456 S18/S26: FXC's compile time grows with the texture loads; the block's reads are a StructuredBuffer's (elsewhere unmeasured)
  GfPass.ubo = opts().ubo ?? /Direct3D/.test(gpuName(g));
};
/** A fresh app pass on `g`: specs only, nothing compiles (makePass, gfPrestart). */
const newAppPass = (g: WebGL2RenderingContext): GfPass => {
  passStatics(g);
  // K1456 S22: `gfx=quick` adds the quick first tier (gf_quick.ts), off by default
  return new GfPass(g, false, undefined, undefined, false, { home: gfHome(), pack: true, kRetry: gfKRetry(), quick: opts().quick ?? gfQuick(), quickForm: opts().qform });
};
// K1764: without KHR_parallel_shader_compile (the Pixel's Chrome; `gfx=nokhr` hides it) there is no compile worker
const hasKhr = (g: WebGL2RenderingContext): boolean =>
  gfFault() !== "nokhr" && (g.getSupportedExtensions() ?? []).includes("KHR_parallel_shader_compile");
/** The (look, reveal) route the first frame will take (K1738), for a pass `p` and whether the appearance is instant. */
const firstRoute = (p: GfPass, instant: boolean): [boolean, boolean] =>
  [opts().look !== false && p.lookable, p.revealable && opts().reveal !== false && !instant];
// The one place gf's compile worker is made (startCompileWorker, gfPrestart): one Vite worker entry.
const spawnCompileWorker = (): Worker =>
  new Worker(new URL("./gf_compile_worker.ts", import.meta.url), { type: "module", name: "knot-gf-compile" });

/** What the compile worker is sent at its start, composed on a pass nothing has linked from (startCompileWorker). */
interface CompileJob {
  /** fragment source -> worker index */
  index: Map<string, number>;
  /** the issue order as worker indices */
  order: number[];
  /** K1738: the route's issue order at the start (route given), else null */
  earlyKey: string | null;
  /** K1456 S22: the quick program's worker index (-1: none) */
  quickIdx: number;
  msg: { sources: [string, string][]; order: number[]; par: number; first: number[]; fpar: number; pre: number[] };
}
const compileJob = (pass: GfPass, route?: [boolean, boolean]): CompileJob | null => {
  const sources = pass.compileSources();
  if (!sources.length) return null;
  const index = new Map<string, number>();
  sources.forEach(([, fs], i) => index.set(fs, i));
  const order: number[] = [];
  for (const src of route ? pass.issueOrderFor(...route) : pass.issueOrder()) {
    const i = index.get(src);
    if (i !== undefined && !order.includes(i)) order.push(i);
  }
  const earlyKey = route ? pass.issueOrderFor(...route).map((s) => index.get(s)).join(",") : null;
  // K1456 S7: the first picture's programs link before anything else starts beside them (a third link
  // beside the first picture's pass A, the other look set's pass A, slowed it by a third).
  let first = opts().cgate === false ? [] : (route ? pass.firstSources(...route) : pass.firstSources())
    .map((s) => index.get(s)).filter((i): i is number => i !== undefined);
  // K1456 S22: the quick program links beside the first ones, or with `cquick: "alone"` first and alone (`pre`)
  let pre = (route ? pass.preSources(route[0]) : pass.preSources()).map((s) => index.get(s)).filter((i): i is number => i !== undefined);
  const quickIdx = pre[0] ?? -1;
  if (opts().cquick !== "alone" && pre.length) { first = [...pre, ...first]; pre = []; }
  // K1456 S11: and all of them side by side (cold A_4, par 2: C beside A', then B alone after C, 28.5 s;
  // all three at once, 25.5 s, medians of five). Off halves `first` is empty: `par` alone, as before.
  return { index, order, earlyKey, quickIdx, msg: { sources, order, par: opts().cpar ?? COMPILE_PAR, first, fpar: opts().cfpar ?? first.length, pre } };
};

/**
 * K1803: gf's first compiles, started before createGfApp. main.ts calls gfPrestart right after app.init (it imports
 * this module while Pixi starts), so the compile worker gets the first set's sources about 0.4 s sooner than from
 * createGfApp, which runs only on the first frame after the first build. createGfApp's early start (K1738) adopts the
 * pass and the worker when it would have made the same ones (the same context, inputs and route), replaying what
 * the worker said meanwhile; otherwise it makes its own, and the prestart's worker runs to its end unheard (a link
 * is never cut short: render-gpu-field.md).
 */
interface GfPre {
  g: WebGL2RenderingContext;
  /** the inputs the pass and its job read (passKey) */
  key: string;
  pass: GfPass;
  khr: boolean;
  route: [boolean, boolean];
  job: CompileJob | null;
  w: Worker | null;
  /** when the job was posted (performance.now()) */
  at: number;
  heard: MessageEvent[];
  erred: boolean;
}
let pre: GfPre | null = null;
// a gf app has been made this page: no prestart after it
let appMade = false;
const passKey = (g: WebGL2RenderingContext): string =>
  JSON.stringify([opts(), gfHome(), gfKRetry() ?? false, gfQuick(), gfFault(), gpuName(g), gfBackend()]);

/** K1805 s2: the WebGPU backend failed (or is absent): logged, and WebGL from now on, this page. K1805 s8: the
 *  outcome is remembered (gf_backend.ts gfWgFellBack). K1805 s9d: the failed GfWg drops its own device. */
const wgDemote = (why: string): void => {
  console.warn(`K1805 gf wgpu: falling back to WebGL: ${why}`);
  gfWgFellBack(why);
};
// K1805 s8 (the plan's 3.3): gf has drawn a picture through WebGPU this page (after(): its first composites
// presented), so a failure from now on is a LOSS: the page's loss cover (app/context_loss.ts GPU_LOST_EVENT) and a
// new device once; a second loss (or a failure while the first recovers) falls back to WebGL. Before it, any failure
// falls back at once, under the hold's loader. The episode ends when gf has drawn again (GPU_RESTORED_EVENT).
let wgDrew = false;
let wgLosses = 0;
let wgLossOpen = false;
/** K1805 s2: under `gfb=wgpu`, a WebGPU backend for `pass`, its first pipelines (the route's full programs and the
 *  composites) asked for now; null without the key, or with no WebGPU at all (logged; WebGL). K1805 s9d: every
 *  caller names the (look, reveal) route (firstRoute): a pass made on a frame, after a WebGL restore or for a device
 *  recovered after a loss has no route of its own yet, and its first pipelines were the plain set's. */
const wgAttach = (pass: GfPass, route: [boolean, boolean]): GfWg | null => {
  if (gfBackend() !== "wgpu") return null;
  if (pass.wg instanceof GfWg) return pass.wg;
  if (!(navigator as Navigator & { gpu?: unknown }).gpu) { wgDemote("WebGPU is absent (no navigator.gpu)"); return null; }
  const w = new GfWg();
  w.bg = backgroundMirror; // K1805 s7: the backdrop and the ripple it draws as Pixi does
  w.ripples = rippleUniformValues;
  pass.wg = w;
  for (const s of pass.wgSources(route[0], route[1])) w.want(s);
  return w;
};

/** K1803: make gf's pass and start its compile worker now (main.ts, right after app.init). `instant`: the
 *  appearance sequence is "instant" (no reveal route). Never throws. Returns, when a worker was started, a promise
 *  that settles on the worker's first word (its first links issued, or a failure); K1805 s11b: under WebGPU, one
 *  that settles a task after its first pipelines are issued (GfWg.issued); else null. */
export function gfPrestart(renderer: unknown, instant: boolean): Promise<void> | null {
  try {
    if (pre || appMade || opts().early === false) return null;
    const g = (renderer as { gl?: unknown } | null)?.gl;
    if (gfFault() === "nogl2" || typeof WebGL2RenderingContext === "undefined" || !(g instanceof WebGL2RenderingContext)) return null;
    if (gfLossGuard().off) return null;
    const pass = newAppPass(g);
    const route = firstRoute(pass, instant);
    // K1805 s2: under `gfb=wgpu` the device and the first pipelines start here, and no GL compile worker
    const wg = wgAttach(pass, route);
    if (wg) wg.onFail = (why) => { wgDemote(why); if (pass.wg === wg) pass.wg = null; };
    const p: GfPre = { g, key: passKey(g), pass, khr: hasKhr(g), route, job: null, w: null, at: -1, heard: [], erred: false };
    pre = p;
    // K1805 s11b: under WebGPU, a promise that settles once the first pipelines are issued (or the backend failed),
    // then a task later, so Chromium has sent them to the GPU process before main's boot runs (s11b tr1: issued
    // only after the boot's long task, at 0.53 s)
    if (wg) return wg.issued().then(() => new Promise<void>((r) => setTimeout(r, 0)));
    if (!p.khr) return null;
    const job = compileJob(pass, p.route);
    if (!job) return null;
    const w = spawnCompileWorker();
    let told = (): void => {};
    const word = new Promise<void>((r) => { told = r; });
    // heard until createGfApp adopts the worker (its handlers replace these); unadopted, it ends itself
    w.onmessage = (e: MessageEvent<{ all?: boolean; error?: string }>) => {
      p.heard.push(e);
      told();
      if (pre !== p && (e.data?.all || e.data?.error)) w.terminate();
    };
    w.onerror = () => { p.erred = true; told(); };
    p.at = performance.now();
    try { w.postMessage(job.msg); } catch (err) { w.terminate(); throw err; } // no job, no link yet
    p.job = job; p.w = w;
    return word;
  } catch {
    // createGfApp makes its own (GfPass's constructor makes no program: a throw there leaves nothing to drop)
    if (pre && !pre.w) {
      try { pre.pass.dispose(); } catch { /* nothing compiled on it */ }
      pre = null;
    }
    return null;
  }
}

/** K1803: the prestart's pass and worker when they are what createGfApp's early start would make now; else null (the
 *  prestart's pass is dropped and its worker, if any, runs to its end unheard). */
const takePre = (g: WebGL2RenderingContext | null, instant: boolean): GfPre | null => {
  const p = pre;
  pre = null;
  if (!p) return null;
  const route = firstRoute(p.pass, instant);
  if (g && p.g === g &&!g.isContextLost() && p.key === passKey(g) && p.khr === hasKhr(g) && p.route[0] === route[0] && p.route[1] === route[1]) return p;
  if (p.pass.wg instanceof GfWg) { p.pass.wg.dispose(); p.pass.wg = null; } // K1805 s2
  try { p.pass.dispose(); } catch { /* nothing compiled on it */ }
  // a worker that already said it is done is idle: let it go (one still linking ends itself when it is)
  if (p.w && p.heard.some((e) => (e.data as { all?: boolean; error?: string } | null)?.all || (e.data as { error?: string } | null)?.error)) p.w.terminate();
  return null;
};

// K1745: `failed(why, gpu, retry)` hears a fallback (frame_loop: one retry of the whole pass where `retry`, else
// the failure card). Without it a fallback only says "off" in the status.
export function createGfApp(
  ctx: SceneExportCtx,
  requestFrame: () => void,
  failed?: (why: string, gpu: string, retry: boolean) => void,
): GfApp {
  appMade = true;
  setGfStatus({ phase: "compiling" });
  let pass: GfPass | null = null;
  let target: GfTarget | null = null;
  let comp: GfComposite | null = null;
  // K1805 s2: the WebGPU backend (`gfb=wgpu`), null under WebGL
  let wg: GfWg | null = null;
  let T: GfTables | null = null;
  // K1649 s2: the shown tables' samples carry the CPU flow's displacement (then the pass warps nothing)
  let tFlowed = false;
  // K1649 s2: the flow permutation the pass holds (keyed by the renderer's flow seed)
  let flowPermSeed = -1;
  // K1633 28B: the inherited bake's last-build memos (gf_inherit.ts): the rows' (in-thread builds) and main's finish/pack
  const inhRowCache = gfInheritRowCache();
  const inhGwCache = gfInheritGwCache();
  let off = false;
  // K1468: when gf's first composite drew (performance.now()), -1 before it
  let firstCompAt = -1;
  let lastR: unknown = null;
  let builtCount = -1;
  let builtScale = 0;
  let tightSeen: unknown = undefined; // K1762 s3: the tight-corner mode the tables were last asked for
  let drawnKey = "";
  let dirty = true;
  let rect: [number, number, number, number] = [0, 0, 0, 0];
  let map: GfMap = [1, 0, 1, 0];
  // K1649 s1: the pulses' sample box of each dyn table (from the same samples and declaration as the table), the
  // shown table's, and the label reach of the tables it was taken for. A new box comes with dynVer++, which
  // GfPass's region signature holds, so the frame that changes the box draws whole.
  const dynBoxes = new WeakMap<Float32Array, PxRect | null>();
  let dynBox: PxRect | null = null;
  let reachT: GfTables | null = null;
  let reachV = Infinity;
  // K1369 s2: the renderer whose fillet layer attach() took, and the layer.
  let filletsOff: { r: { filletLayer: Container | null }; layer: Container } | null = null;
  // K1649 s2: the renderer whose flow gf's shader draws (frame() sets flowInShader, detach() clears it).
  let flowOn: { flowInShader: boolean } | null = null;
  // K1538: the pluck overlay attach() told that gf draws the outline (its border strokes match gf's).
  let gfPlucks: { gfLook: boolean } | null = null;
  let rc: RenderContainer | null = null;
  // K1456: true once gf has taken the screen over (attach() added its composite). K1745: today's ribbons never
  // draw (app/scene.ts hides them and makes the renderer lean at construction), so before the switch the
  // threads are simply not drawn; the hold's loader covers that stretch.
  let switched = false;
  // K1456: the composite's first presentation lags a frame or two (the RenderContainer's first render): the
  // hold's loader goes only once composites have presented (after(): markGfPresented).
  let hidePending = false;
  let compositesAtSwitch = 0;
  let drawn: (Float32Array | null)[] = [];
  // K1396 (24E): the explore table (gf_explore.ts), rebuilt when the declaration or the installed positions move
  let exTab: GfExploreTable | null = null;
  let exDrawn = false;
  let exKey = "";
  let rvTab: GfRevealTable | null = null;
  let rvDrawn = false;
  // K1389 s1: today's thread look. s2: the static colour table, its gate and the key it was built with; the
  // installed tables' sample positions (taken when their build was gathered) and their version; spare position
  // arrays; the gap drawn
  let lkTab: GfLookTable | null = null;
  const lkGate = new GfLookGate();
  let lkKey = -1;
  let lkP: Float32Array | null = null;
  let lkPVer = 0;
  const lkPool: Float32Array[] = [];
  let lkGap = -1;
  let lkFadeV = -1;
  // K1405: the baked gold paint (gf_look.ts GfPaintTable), snapshotted like the look positions
  let ptTab: GfPaintTable | null = null;
  let ptP: Float32Array | null = null;
  let ptVer = 0;
  let ptKey = -1;
  const ptPool: Float32Array[] = [];
  // K1423: the baked gap window (gf_look.ts GfGapTable), snapshotted at install like the positions
  // (the channel path snapshots the paint the same way: from the followed samples)
  let gwTab: GfGapTable | null = null;
  let gwP: Float32Array | null = null;
  let gwVer = 0;
  const gwPool: Float32Array[] = [];
  // K1414 part 2 (24C): the baked pulse/telegraph geometry (gf_look.ts GfDynTable), snapshotted like the paint
  let dynTab: GfDynTable | null = null;
  let dynP: Float32Array | null = null;
  let dynVer = 0;
  let dynKeyV = -1;
  const dynPool: Float32Array[] = [];
  // K1414: the route bands (gf_look.ts GfRouteTable), snapshotted like the paint
  let rtTab: GfRouteTable | null = null;
  let rtCur: { data: Float32Array; rows: number } | null = null;
  let rtVer = 0;
  let rtKey = -1;
  const rtPool: Float32Array[] = [];
  let teleAtU = 0;
  // K1395 (24D): the baked reveal FX (gf_look.ts GfFxTable), re-baked every revealing frame
  let fxTab: GfFxTable | null = null;
  let fxP: Float32Array | null = null;
  let fxVer = 0;
  // K1713: the look layout (lkPVer) the border look's junction cut margins were last baked for (-2 = none), when
  // (performance.now) and what the bake cost, and when the layout last moved
  let fxJcKey = -2;
  let fxJcAt = -1e9;
  let fxJcMs = 0;
  let lkMovedAt = 0;
  let lkSeen = -1;
  const fxPool: Float32Array[] = [];
  let rimKeyV = -1;
  const stats = {
    rebuilds: 0, passes: 0, composites: 0, fallback: "",
    /** K1805 s9c: frames whose pluck overlay gf took into its one ripple image (plovFrame) */
    povFrames: 0,
    exportMs: [] as number[], tablesMs: [] as number[], keysMs: [] as number[], packMs: [] as number[], uploadMs: [] as number[],
    // K1650 s3: rings (the last GF_STAT_RING; length still counts every pass), as showMs and showAt below.
    px: statRing(GF_STAT_RING), cpuPassMs: statRing(GF_STAT_RING),
    // K1649 s1: pulse-only frames drawn as their region (px holds the clip's), and those GfPass drew whole (a
    // changed input its signature caught)
    regionPasses: 0, regionMisses: 0,
    // K1383 s1: the reveal table's CPU build per drawn reveal frame, its knots and active chains, the reveal
    // frames drawn and the frame the reveal form was last drawn on (performance.now()).
    rvMs: [] as number[], rvKnots: [] as number[], rvActive: [] as number[], rvPasses: 0, rvLast: 0,
    // K1389 s1: the look table's CPU builds (ms) and its colour texels. s2: the hashes the gate let through, the
    // table's rows and positions, each build's positions walk and each positions upload (ms)
    lkMs: [] as number[], lkColors: 0, lkKeys: 0, lkRows: 0, lkPos: 0, lkPosMs: [] as number[], lkUpMs: [] as number[],
    // K1405: the paint table's CPU bakes per snapshot (ms)
    ptMs: [] as number[],
    // K1423: the gap window table's CPU bakes per snapshot (ms)
    gwMs: [] as number[],
    // K1713: the FX table's bakes (fxSnap, ms) and the fillet rebuilds inside them (jnEntries, ms)
    fxMs: statRing(GF_STAT_RING), jnMs: statRing(GF_STAT_RING),
    /** K1604 s12: gap window bakes whose inherited rows came with the tables (worker) / were baked on main. */
    inhRows: { tables: 0, main: 0 },
    // K1396 (24E): the explore table's CPU builds per declaration change (ms, knots)
    exMs: [] as number[], exKnots: [] as number[],
    // K1414 part 2 (24C): the dyn table's CPU bakes per snapshot (ms)
    dynMs: [] as number[],
    rtMs: [] as number[],
    // c1: where builds ran, main's share per rebuild (gather + post, then
    // pack + upload; in-thread builds add the export and tables), the
    // worker's whole build and the post-to-arrival latency.
    worker: "none", workerBuilds: 0, threadBuilds: 0, stale: 0, pool: 0,
    gatherMs: [] as number[], mainMs: [] as number[], workMs: [] as number[], latencyMs: [] as number[],
    verified: 0, mismatch: [] as string[], verifyMs: [] as number[],
    // K1369 s2: post to install (the frame that uploads it), the replies a
    // newer one replaced before install, and the frames busy() let main skip
    // the ribbon update on. showAt: [post, install] time pairs, flat.
    showMs: statRing(GF_STAT_RING), showAt: statRing(2 * GF_STAT_RING), superseded: 0, gated: 0,
    // K1369 s4: each worker post's depth in force (a probe's window slices it).
    postDepth: [] as number[],
    // K1369 s4, the snapshot channel: its state, opens, builds installed,
    // the gf worker's sample + gather ms per build, and the replies dropped
    // (an older channel's).
    chan: "", chanOpens: 0, chanBuilds: 0, chanGatherMs: [] as number[], chanStale: 0,
    // K1456: the async compiles (gf_pass): programs issued / ready, the first ready program's ms from
    // the first issue, and the ms (performance.now) gf took the screen over (-1 while today's draws).
    compileIssued: 0, compileReady: 0, compileFirstMs: -1, switchedMs: -1,
    // K1456: the compile worker's state (gf_compile_worker.ts): "" until started, then its count/error.
    compileWorker: "", compileWarmed: 0,
    // K1738: when (performance.now) the worker got its sources, and whether at the app's creation ("early")
    compileStartAt: -1, compileStart: "", compileEarlyOk: null as boolean | null,
    // K1803: the worker was gfPrestart's, adopted (compileStartAt is then when the prestart posted the sources)
    compilePre: false,
    // K1759: when (performance.now) the worker had linked every program the route draws (GfPass.routeSources),
    // the "all linked" a probe waits for; the worker's own `all` (stats.compileWorker "done") also waits
    // on programs only warmed for later (A_4 never draws 10, 14 and 15).
    compileRouteAt: -1,
    // K1456 S22: the compile worker's link of the quick program (ms; -1: none), and whether that made the visit warm
    // (no quick tier); the pass's quickAt has when it was ready, first drew, and gave way to a full set
    quickLinkMs: -1, quickWarm: false,
    // K1650: frames before the switch that only polled the compile (no build, no bake: nothing to draw with).
    waitFrames: 0,
  };

  // The build worker: started on the first frame; until it says hello (and
  // after it fails) builds run in-thread.
  let worker: Worker | null = null;
  let ready = false;
  // K1369 s2: the builds in flight (id -> its generation, post time and
  // main's share), up to `depth` at once; the worker queues them in order.
  // K1649 s2: `flowed` = the build's samples carry the CPU flow's displacement (the pass then warps nothing).
  const flights = new Map<number, { gen: number; t0: number; main: number; lk: Float32Array | null; pt: Float32Array | null; dyn: Float32Array | null; rt: { data: Float32Array; rows: number } | null; flowed: boolean }>();
  let flightId = 0;
  let gen = 0;
  let pending: { T: GfTables; K?: GfKeys; main: number; t0: number; samples?: SplineSamples[]; lk?: Float32Array | null; pt?: Float32Array | null; dyn?: Float32Array | null; rt?: { data: Float32Array; rows: number } | null; flowed?: boolean } | null = null;
  // K1375: the installed tables' worker-built keys (the probe pass packs with them).
  let TK: GfKeys | null = null;
  // K1369 s4: THE SNAPSHOT CHANNEL (on by default since K1643 s4;
  // `__knotGfOpts.chan = false` turns it off). Once gf has taken over
  // (switched) and the first tables exist, gf_app asks the physics host for a port to
  // the physics worker (worker_host.ts gfPort) and hands it to the gf
  // worker, which then builds from the physics' own snapshots (gf_worker.ts)
  // and returns the samples with the tables: main skips the ribbon update
  // (busy() is true), installs both and updates the fabric overlay from the
  // installed samples. Off, back to the posted path (force), while a pluck
  // is live (it draws from the full update), with flow (a displaced copy
  // of the controls) or the bend bound on, without a port (phw=0), and while
  // main's gap solve gates crossings by the reveal (r.fxLive, K1390).
  let chanOn = false;
  let chanId = 0;
  let chanDone = 0;
  let chanDepth = 0;
  let chanKey = "";
  let chanRefused: unknown = null;
  const refs = new Map<number, GfTables>();
  let force = false;
  // Probe-only knobs (K1369 A/Bs, all off by default): `freeze` stops
  // rebuilding once tables exist (the pass keeps the last ones), `redraw`
  // draws the pass every frame even when nothing changed (the GPU's load
  // without the build's CPU). K1369 s2: `depth` is the builds in flight
  // (default DEPTH); `gate: false` keeps main's ribbon update on every frame
  // (frame_loop.ts asks busy()); `fillets: true` keeps the joinery's fan
  // rebuild, which attach() otherwise switches off (see there). (K1369 s3's
  // `lean: false` went with K1745: the renderer is lean from its construction.)
  // The knobs' type (GfOpts), opts(), gfHome() and gfKRetry() sit at the module's top since K1803 (gfPrestart reads them).
  // K1369 s4: by gesture (a thread grabbed or not); an A/B's `depth` wins.
  const depth = (): number => gfDepth(opts(), (ctx.scene.ps?.grabbedParticle ?? -1) >= 0);
  const verifying = (): boolean => !!api.verify || !!opts().verify;
  const wantWorker = (): boolean => typeof Worker !== "undefined" && opts().worker !== false;

  const dropWorker = (why: string): void => {
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
    }
    worker = null;
    ready = false;
    flights.clear();
    chanOn = false;
    stats.worker = why;
    requestFrame();
  };

  // K1456 / K1472 s2: the compile worker links each gf program first, on a context of its own whose
  // links reach the disk cache (gf_compile_worker.ts); the app links a program only once the worker
  // has (pass.compileGate), so its own link reads the cache. Started with the pass, fed the app's
  // issue order whenever it changes. A failed worker opens the gate: the app compiles on its own.
  let compileWorkerDone = false;
  // K1456 s2 (K1481): while programs compile, the compile poll asks for a frame on a timer, not every
  // frame: a frame that only polls redraws today's whole scene (the GEOM flag), 27-56 a second at rest
  // through a cold visit's 60-100 s of compiles. The worker's per-program message still asks at once,
  // and a reveal or input asks on its own, so only an idle wait slows to the timer's rate.
  let compilePollTimer: ReturnType<typeof setTimeout> | null = null;
  const pollCompileSoon = (): void => {
    if (compilePollTimer !== null) return;
    compilePollTimer = setTimeout(() => { compilePollTimer = null; if (!off) requestFrame(); }, COMPILE_POLL_MS);
  };
  let cwWorker: Worker | null = null;
  const cwIndex = new Map<string, number>();
  const cwLinked = new Set<number>();
  let cwOrderKey = "";
  let quickIdx = -1; // K1456 S22: the quick program's worker index (-1: none)
  let earlyKey: string | null = null;
  /** The app's pass, its target and its composite (the first frame with samples, or K1738's early start). */
  // K1764: the context has KHR_parallel_shader_compile (makePass); when gf's loader went (after())
  let khrCtx = true;
  let presentedAt = -1;
  /** K1764: an idle slot for a compile the picture can do without (IDLE_COMPILE_MS). */
  const idleSlot = (): boolean => {
    const now = performance.now();
    return presentedAt >= 0 && now - presentedAt > IDLE_COMPILE_MS && now - lastInputAt > IDLE_COMPILE_MS
      && pointersDown.size === 0 && !rvDrawn && (ctx.scene.ps?.grabbedParticle ?? -1) < 0;
  };
  /** adopt: gfPrestart's pass for this context (K1803; startEarly's takePre checked it is the one this would make).
   *  instant: no reveal on the first frame (the appear sequence, or a frame with no reveal running), for the WebGPU
   *  backend's first pipelines (K1805 s9d). */
  const makePass = (g: WebGL2RenderingContext, instant: boolean, adopt?: GfPass): GfPass => {
    // K1468: every program writes one packed RGBA32UI output (gf_pass.ts packForm): the look's three targets
    // made its first draw compile a second shader on the GPU process's main thread (cold: watchdog kill)
    if (adopt) { passStatics(g); pass = adopt; } else pass = newAppPass(g);
    // K1764: without KHR_parallel_shader_compile (the Pixel's Chrome; `gfx=nokhr` hides it) the pass compiles the
    // first picture's programs, then the rest only when wanted and in an idle slot; no compile worker
    khrCtx = hasKhr(g);
    pass.forceNoKhr = gfFault() === "nokhr";
    if (!khrCtx) { watchInput(); pass.idleGate = idleSlot; }
    // K1777 s1: the page draws nothing while a program gf drew first may still be compiling (no extension only)
    setGfGpuBusy(khrCtx ? null : () => pass?.gpuBusy() ?? false);
    target = new GfTarget(g, 1, false, true);
    comp = new GfComposite(g, { packed: true });
    // K1805 s2: under `gfb=wgpu` the pass draws through WebGPU (the prestart's backend, adopted, or one made now)
    wg = wgAttach(pass, firstRoute(pass, instant));
    if (wg) { wg.onFail = wgFailed; wg.onReady = requestFrame; wg.under = underSprites; }
    return pass;
  };
  /** K1805 s2: the WebGPU backend failed: WebGL from here (the GL programs compile now; gf's screen waits for them). */
  const wgFailed = (why: string): void => {
    if (pass && pass.wg === wg) pass.wg = null;
    wg = null;
    // K1805 s8: after gf's first WebGPU picture, a loss (wgDrew): the cover, then one new device
    if (wgDrew || wgLossOpen) {
      wgLosses++;
      console.warn(`K1805 gf wgpu: lost after the first picture (${wgLosses}): ${why}`);
      if (!wgLossOpen) {
        wgLossOpen = true;
        ctx.app.canvas.dispatchEvent(new Event(GPU_LOST_EVENT));
      }
      if (switched) detach();
      const g = (ctx.app.renderer as unknown as { gl?: WebGL2RenderingContext }).gl;
      if (g?.isContextLost()) {
        // the GPU process went: the WebGL restore makes gf's app, and its device, again (frame_loop); the failed
        // GfWg has dropped its own (K1805 s9d)
        return;
      }
      if (wgLosses === 1 && pass) {
        // K1805 s9d: the new device's first pipelines are the route the frames take now (the reveal's, while it runs)
        wg = wgAttach(pass, firstRoute(pass, !gfRevealing(ctx.scene.renderer)));
        if (wg) {
          wg.onFail = wgFailed;
          wg.onReady = requestFrame;
          wg.under = underSprites;
          requestFrame();
          return;
        }
      }
    }
    wgDemote(why);
    if (switched) detach();
    requestFrame();
  };
  /** Undo a makePass that threw part way (K1738's early start). */
  const dropPass = (): void => {
    pass?.dispose(); pass = null; target?.dispose(); target = null; comp?.dispose(); comp = null;
  };
  /** route: the (look, reveal) route the first frame will take, for a start before any frame set it (K1738).
   *  early: gfPrestart's job and worker, already linking, for this pass and route (K1803). */
  const startCompileWorker = (route?: [boolean, boolean], early?: GfPre | null): void => {
    if (compileWorkerDone || !pass) return;
    if (pass.wg) { stats.compileWorker = "none (WebGPU)"; return; } // K1805 s2: until it fails
    compileWorkerDone = true;
    // K1764: the worker only warms the cache through the extension (without it, it linked two programs on the GPU
    // process's main thread before failing, ahead of the first picture's)
    if (!khrCtx) { stats.compileWorker = "none (no KHR)"; return; }
    try {
      const adopt = early?.job && early.w ? early : null;
      const job = adopt ? adopt.job! : compileJob(pass, route);
      if (!job) { stats.compileWorker = "none"; return; }
      job.index.forEach((i, fs) => cwIndex.set(fs, i));
      const w = adopt ? adopt.w! : spawnCompileWorker();
      cwWorker = w;
      stats.compileWorker = "compiling";
      const end = (state: string): void => {
        stats.compileWorker = state;
        cwWorker = null;
        try { w.terminate(); } catch { /* gone */ }
        requestFrame();
      };
      const hear = (e: MessageEvent<{ idx?: number; done?: number; all?: boolean; error?: string; ms?: number }>): void => {
        stats.compileWarmed = e.data?.done ?? stats.compileWarmed;
        // K1456 S22: the quick program's link came from the disk cache (a warm visit): the full programs are a
        // few frames away, so no quick tier (its picture would show for those frames, then swap)
        if (e.data?.idx !== undefined && e.data.idx === quickIdx) {
          stats.quickLinkMs = Math.round(e.data.ms ?? -1);
          if ((e.data.ms ?? Infinity) <= (opts().qwarm ?? QUICK_WARM_MS)) { pass?.dropQuick(); stats.quickWarm = true; }
        }
        if (typeof e.data?.idx === "number") { cwLinked.add(e.data.idx); routeLinked(); requestFrame(); }
        if (e.data?.all) end("done");
        else if (e.data?.error) end(`failed (${e.data.error})`);
      };
      const fail = (): void => end("failed (onerror)");
      w.onmessage = hear;
      w.onerror = fail;
      pass.compileGate = (src: string): boolean => {
        if (stats.compileWorker !== "compiling") return true;
        const i = cwIndex.get(src);
        return i === undefined || cwLinked.has(i);
      };
      // K1456 S5: the order rides with the sources. The worker starts its first link the moment the sources
      // arrive, so an order posted after them came too late for the first pick (the worker took sources[0],
      // `look`, whatever the order said: 85-95 s cold before the program the first picture needs could start).
      // The job (compileJob) is composed on a pass nothing has linked from: its order is compileOrder(route)'s.
      cwOrderKey = job.order.join(",");
      stats.compileStartAt = adopt ? adopt.at : performance.now();
      stats.compileStart = route ? "early" : "frame";
      stats.compilePre = !!adopt;
      if (route) earlyKey = job.earlyKey;
      quickIdx = job.quickIdx;
      if (!adopt) w.postMessage(job.msg);
      else {
        // K1803: what the worker said before this app heard it, in order
        for (const e of adopt.heard) hear(e);
        if (adopt.erred) fail();
      }
    } catch (err) {
      stats.compileWorker = `failed (${err instanceof Error ? err.message : String(err)})`;
    }
  };
  /** The app's current issue order as worker source indices (programs the worker has not linked yet). */
  const compileOrder = (route?: [boolean, boolean]): number[] => {
    const order: number[] = [];
    if (!pass) return order;
    for (const src of route ? pass.issueOrderFor(...route) : pass.issueOrder()) {
      const i = cwIndex.get(src);
      if (i !== undefined && !cwLinked.has(i) && !order.includes(i)) order.push(i);
    }
    return order;
  };
  /** K1759: stamp stats.compileRouteAt once the worker has linked every program the route draws (the route is
   *  the one a frame set: checked only from the first compile poll on, then on each of the worker's links). */
  let routeSeen = false;
  const routeLinked = (): void => {
    if (!routeSeen || stats.compileRouteAt >= 0 || !pass) return;
    const ix = pass.routeSources().map((s) => cwIndex.get(s));
    if (ix.length && ix.every((i) => i === undefined || cwLinked.has(i))) stats.compileRouteAt = performance.now();
  };
  /** Tell the worker the app's current issue order (only when it changed). */
  const postCompileOrder = (): void => {
    if (!pass) return;
    // K1738: the first frame's order against the early start's guess (stats.compileEarlyOk; a probe reads it)
    if (earlyKey !== null && stats.compileEarlyOk === null) {
      stats.compileEarlyOk = pass.issueOrder().map((s) => cwIndex.get(s)).join(",") === earlyKey;
    }
    if (!cwWorker) return;
    const order = compileOrder();
    const key = order.join(",");
    if (key === cwOrderKey) return;
    cwOrderKey = key;
    cwWorker.postMessage({ order });
  };

  const startWorker = (): void => {
    if (worker || stats.worker !== "none") return;
    if (!wantWorker()) {
      stats.worker = "off";
      return;
    }
    try {
      worker = new Worker(new URL("./gf_worker.ts", import.meta.url), { type: "module", name: "knot-gf-build" });
    } catch (e) {
      stats.worker = `failed (${e instanceof Error ? e.message : String(e)})`;
      return;
    }
    stats.worker = "starting";
    worker.onerror = (e) => dropWorker(`failed (onerror: ${e.message || "worker failed to load"})`);
    worker.onmessageerror = () => dropWorker("failed (messageerror)");
    worker.onmessage = (e: MessageEvent<GfReply>) => {
      const d = e.data;
      if (d.hello) {
        // K1725 s1: `gfx=worker` fails at the worker's hello as a failed build reply would (below): a page at
        // rest may post no build to the worker at all, so the reply's own path cannot be relied on to run
        if (gfFault() === "worker") {
          // K1745: a failed worker is not the end of gf: its builds run on main (dropWorker), as for onerror.
          dropWorker("failed (forced by gfx=worker)");
          force = true;
          return;
        }
        ready = true;
        stats.worker = "ready";
        return;
      }
      if (d.chan === "closed") {
        // The gf worker gave up the channel (a mirror or snapshot error):
        // back to posted builds, and no reopen for this renderer.
        if (chanOn && d.cid === chanId) {
          chanOn = false;
          chanRefused = lastR;
          stats.chan = `closed (${d.why ?? "worker"})`;
          force = true;
          requestFrame();
        }
        return;
      }
      if (typeof d.chan === "number") {
        if (!chanOn || d.chan !== chanId || off) {
          stats.chanStale++;
          return;
        }
        if (d.error !== undefined || !d.T || !d.samples) {
          // K1745: builds move to main (dropWorker) rather than gf giving up.
          dropWorker(`failed (worker channel: ${d.error ?? "no tables"})`);
          force = true;
          return;
        }
        stats.exportMs.push(d.exportMs ?? 0);
        stats.tablesMs.push(d.tablesMs ?? 0);
        stats.keysMs.push(d.keysMs ?? 0);
        stats.workMs.push(d.workMs ?? 0);
        stats.chanGatherMs.push(d.gatherMs ?? 0);
        stats.workerBuilds++;
        stats.pool = d.pool ?? 0;
        // A newer reply replaces a pending older one: consumed, uninstalled.
        if (pending) {
          stats.superseded++;
          if (pending.samples) chanDone++;
        }
        // t0: the snapshot's arrival at the gf worker, on main's clock.
        const t0 = d.snapAbs !== undefined ? d.snapAbs - performance.timeOrigin : performance.now();
        stats.latencyMs.push(performance.now() - t0);
        pending = { T: d.T, K: d.K, main: 0, t0, samples: d.samples };
        requestFrame();
        return;
      }
      const fl = d.id === undefined ? undefined : flights.get(d.id);
      if (!fl || d.id === undefined) return;
      flights.delete(d.id);
      const ref = refs.get(d.id);
      refs.delete(d.id);
      if (fl.gen !== gen || off) {
        stats.stale++;
        requestFrame();
        return;
      }
      if (d.error !== undefined || !d.T) {
        // K1745: builds move to main (dropWorker) rather than gf giving up.
        dropWorker(`failed (worker: ${d.error ?? "no tables"})`);
        force = true;
        return;
      }
      stats.exportMs.push(d.exportMs ?? 0);
      stats.tablesMs.push(d.tablesMs ?? 0);
      stats.keysMs.push(d.keysMs ?? 0);
      stats.workMs.push(d.workMs ?? 0);
      stats.latencyMs.push(performance.now() - fl.t0);
      stats.workerBuilds++;
      stats.pool = d.pool ?? 0;
      if (ref) check(d.T, ref);
      // Replies come in post order: a newer one replaces a pending older one.
      if (pending) stats.superseded++;
      pending = { T: d.T, K: d.K, main: fl.main, t0: fl.t0, lk: fl.lk, pt: fl.pt, dyn: fl.dyn, rt: fl.rt, flowed: fl.flowed };
      requestFrame();
    };
  };

  // The old path (s2's): the full export of the same state, in-thread.
  const reference = (aa: number): GfTables => {
    const t0 = performance.now();
    const ps = ctx.scene.ps!;
    const { input } = gatherSceneInput(
      ctx,
      { zPos: new Float64Array(ps.positions.length / 2), positions: ps.positions, simTime: 0 },
      "field",
      "field"
    );
    const { scene } = buildFieldScene(input);
    scene.look.ctrlArc ??= CTRL_ARC;
    const R = buildTables(scene, { aa, kRetry: gfKRetry() });
    stats.verifyMs.push(performance.now() - t0);
    return R;
  };
  const check = (got: GfTables, ref: GfTables): void => {
    const bad = tablesDiff(got, ref);
    if (bad.length) stats.mismatch.push(`${stats.rebuilds}:${bad.join("+")}`);
    else stats.verified++;
  };

  const snapshot = (): void => {
    const ss = ctx.scene.renderer?.chainSamples ?? [];
    drawn = ss.map((s) => (s ? s.positions.slice(0, s.count * 2) : null));
  };
  const moved = (): boolean => {
    const ss = ctx.scene.renderer?.chainSamples ?? [];
    if (ss.length !== drawn.length) return true;
    for (let c = 0; c < ss.length; c++) {
      const s = ss[c];
      const d = drawn[c];
      if (!s || !d) {
        if (s !== null || d !== null) return true;
        continue;
      }
      const n = s.count * 2;
      if (n !== d.length) return true;
      const p = s.positions;
      for (let i = 0; i < n; i++) if (p[i] !== d[i]) return true;
    }
    return false;
  };

  const gl = (): WebGL2RenderingContext | null => {
    const g = (ctx.app.renderer as unknown as { gl?: unknown }).gl;
    if (gfFault() === "nogl2") return null;
    return typeof WebGL2RenderingContext !== "undefined" && g instanceof WebGL2RenderingContext ? g : null;
  };

  const attach = (): void => {
    const r = ctx.scene.renderer;
    if (!r) return;
    detach();
    const root = r.root;
    // K1745: hidden since the renderer's construction (app/scene.ts); kept hidden here for any other caller.
    for (const c of root.children.slice(0, 2)) c.visible = false;
    // K1369 s2: the fan layer (child 1) is hidden, so its rebuild (joinery
    // rebuildFillets, on every geometry change: ~7 ms of main's ~30 per
    // build on the desktop) draws nothing. A null layer is the renderer's
    // own no-fillets state (rebuildFillets returns at once); gf's tables
    // read none of what it writes at rest (recBaseByJn feeds the ribbon's
    // paint, jointGate the fans). The one reader is the reveal's FX bake
    // (K1459's side cuts read junctionCutEntries): jnEntries() rebuilds into
    // the hidden layer on the frames that bake (K1395 s2). detach() puts the
    // layer back and the next paint tick rebuilds it.
    if (!opts().fillets && r.filletLayer) {
      filletsOff = { r, layer: r.filletLayer };
      r.filletLayer = null;
    }
    // K1369 s3: the renderer's LEAN mode (ribbon_renderer.ts `lean`). Of update()'s per-crossing gap solve
    // (~8.8 ms of a desktop drag update) gf's gather reads only diagData's x, y (slottedEmergent's dedupe), and
    // it reads none of the base fill meshes (~2.5 ms), which it hides; lean computes only the former and skips
    // both. While a pluck is live the renderer solves in full only the slots on a plucked chain (their
    // footprints and gap ids, what the pluck reads; K1648), and it refreshes before a pick or a pluck, so a
    // pluck looks as it does without lean. K1745: on from the renderer's construction (app/scene.ts), never off.
    gfPlucks = r.pluckHost.plucks;
    gfPlucks.gfLook = true;
    rc = new RenderContainer({
      render: (renderer) => {
        if (!comp || !target || off || !T) return;
        if (wg) {
          // K1805 s2: WebGPU composites into its own canvas under Pixi's (no GL state touched); s7: over the backdrop,
          // bent by the live ripples (gf_wgpu.ts composite)
          const bc = ctx.scene.renderer?.borderColor ?? 0;
          const ink: [number, number, number] = bc ? [((bc >> 16) & 255) / 255, ((bc >> 8) & 255) / 255, (bc & 255) / 255] : INK_AUTO;
          const lr = ctx.scene.renderer;
          const look = pass?.looking && lr ? { mode: lr.threadLook, bd: (bc ? [ink[0], ink[1], ink[2], 1] : [0, 0, 0, 0]) as [number, number, number, number], fx: rvDrawn, gm: lr.gapLook ? 1 : 0 } : null;
          if (wg.composite(ctx.app.canvas as HTMLCanvasElement, FILL, ink, look)) {
            stats.composites++;
            if (firstCompAt < 0) firstCompAt = performance.now();
          }
          return;
        }
        const g = comp.gl;
        // K1450: the composite fetches its target at gl_FragCoord, so it can only draw into a
        // framebuffer whose pixel grid is the canvas's. A bound framebuffer while a frame is bound
        // for the canvas means Pixi is drawing the world into a filter's texture: the pluck ripple's
        // filter on the world container (pluck_ripple.ts) while a ripple lives, which music mode's
        // auto plucks keep live most of the time. Returning there dropped the maze from every such
        // frame (K1450's blink). K1454: composite INTO that texture instead, in its own viewport:
        // Pixi renders a non-root target with its Y flipped against the canvas
        // (calculateProjection's flipY), so the composite reads its target at the mirrored row
        // (uFlip in gf_pass.ts / gf_look.ts) and the ripple's displacement then bends the threads
        // as it bends everything else in the texture. Any other render target (a RenderTexture
        // of the scene) still gets nothing.
        const fb = g.getParameter(g.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
        const wr0 = renderer as unknown as WebGLRenderer;
        if (fb !== null && !wr0.renderTarget.renderingToScreen) return;
        const vp = fb !== null ? (g.getParameter(g.VIEWPORT) as Int32Array) : null;
        try {
          const bc = ctx.scene.renderer?.borderColor ?? 0;
          const ink: [number, number, number] = bc ? [((bc >> 16) & 255) / 255, ((bc >> 8) & 255) / 255, (bc & 255) / 255] : INK_AUTO;
          const lt = !!pass?.looking;
          const lr = ctx.scene.renderer;
          // K1389 s1: today's thread look (gf_look.ts): the section colours by fill / border / both
          comp.draw(target, FILL, ink, lt && lr ? { mode: lr.threadLook, bd: bc ? [ink[0], ink[1], ink[2], 1] : [0, 0, 0, 0], fx: rvDrawn, gm: lr.gapLook ? 1 : 0 } : null, fb !== null && vp ? { flip: true, w: vp[2], h: vp[3] } : null);
          stats.composites++;
          if (firstCompAt < 0) firstCompAt = performance.now();
        } finally {
          if (vp) g.viewport(vp[0], vp[1], vp[2], vp[3]);
          const wr = renderer as unknown as WebGLRenderer;
          wr.shader.resetState();
          wr.geometry.resetState();
          wr.texture.resetState();
          wr.state.resetState();
          wr.buffer.resetState();
        }
      },
    });
    root.addChildAt(rc, Math.min(2, root.children.length));
    if (wg) { backdrop(true); underHide(true); }
    // K1456: the loader goes once the first composites present (see hidePending). K1745: today's ribbons
    // stay hidden (no un-hide until then: the loader covers the switch).
    hidePending = true;
    compositesAtSwitch = stats.composites;
  };
  // K1805 s6: under `gfb=wgpu` gf's canvas lies under Pixi's (gf_wgpu.ts), so every Pixi layer below the knot is
  // drawn over it instead. Two are: the backdrop (background.ts, the stage's "background" child), which would cover
  // it, is not drawn while gf draws (s7 draws it in gf's canvas); frame() hides it again should the shader warm-up's
  // wave 1 turn it on meanwhile, and detach() gives back what it was. The under-weave layer (fabric.underContainer,
  // app/scene.ts: the head glow, the reveal halo) is the other: K1805 s9a (K1838) draws its sprites in gf's canvas
  // between the backdrop and the knot (GfWg.under, underSprites below) and hides it on Pixi's the same way
  // (underHide; a new scene's layer is hidden by the next frame()).
  let bgLayer: Container | null | undefined;
  let bgHidden = false;
  let bgWas = false;
  const backdrop = (hide: boolean): void => {
    if (bgLayer === undefined) bgLayer = ctx.app.stage.children.find((c) => c.label === "background") ?? null;
    const b = bgLayer;
    if (!b) return;
    if (hide) {
      if (!bgHidden) { bgHidden = true; bgWas = b.renderable; } else if (b.renderable) bgWas = true;
      b.renderable = false;
    } else if (bgHidden) { bgHidden = false; b.renderable = bgWas; }
  };
  /** K1805 s9a: the current scene's under-weave layer (null: knot mode, or no scene) */
  const fabricUnder = (): Container | null =>
    (ctx.scene as unknown as { fabric?: { underContainer?: Container } | null }).fabric?.underContainer ?? null;
  let ulLayer: Container | null = null;
  let ulWas = false;
  /** K1805 s9a: hide the current scene's under-weave layer on Pixi's canvas (gf draws it), or give back what it was;
   *  a layer of an earlier scene gets its own back. */
  const underHide = (hide: boolean): void => {
    const u = hide ? fabricUnder() : null;
    if (ulLayer && ulLayer !== u) {
      if (!ulLayer.destroyed) ulLayer.renderable = ulWas;
      ulLayer = null;
    }
    if (!u) return;
    if (ulLayer !== u) { ulLayer = u; ulWas = u.renderable; } else if (u.renderable) ulWas = true;
    u.renderable = false;
  };
  const ulM = new Matrix();
  /** K1805 s9a: the under-weave sprites gf draws (GfWg.under), in Pixi's order: each visible, renderable Sprite of
   *  the layer, by its global transform, quad, uvs, alpha and tint as Pixi's batcher reads them, the layer and every
   *  ancestor up to the stage visible and renderable (the layer's own renderable: what it was before underHide).
   *  all=false: only the layer gf hides now (never one Pixi draws too); all=true: the current one either way. */
  const underSprites = (all: boolean): GfUnderSprite[] => {
    const out: GfUnderSprite[] = [];
    const u = fabricUnder();
    if (!u || u.destroyed || (!all && ulLayer !== u)) return out;
    if (!u.visible || !(ulLayer === u ? ulWas : u.renderable)) return out;
    for (let p = u.parent; p; p = p.parent) {
      if (!p.visible || !p.renderable) return out;
      if (!p.parent && p !== ctx.app.stage) return out; // not on the stage
    }
    const sx = ctx.app.canvas.width / ctx.app.screen.width;
    const sy = ctx.app.canvas.height / ctx.app.screen.height;
    const walk = (c: Container): void => {
      for (const ch of c.children) {
        if (!ch.visible || !ch.renderable) continue;
        if (ch instanceof Sprite) {
          const t = ch.texture;
          const src = t.source;
          const img = src.resource as GfUnderSprite["img"] | undefined;
          if (img && src.pixelWidth > 0 && src.pixelHeight > 0) {
            const q = underQuad(ch.getGlobalTransform(ulM, false), sx, sy, ch.visualBounds, t.uvs, ch.getGlobalAlpha(false), ch.getGlobalTint(false));
            if (q && q.sc[3] > 0) out.push({ ...q, key: src, img, w: src.pixelWidth, h: src.pixelHeight, premul: src.alphaMode !== "no-premultiply-alpha" });
          }
        }
        if (ch.children.length) walk(ch);
      }
    };
    walk(u);
    return out;
  };
  // K1805 s9c (K1844): ONE RIPPLE IMAGE. WebGL's ripple filter bends one texture holding the under-weave layer, the
  // knot and the pluck overlay (pluck_ripple.ts). Under `gfb=wgpu` the overlay stayed on Pixi's canvas, bent by that
  // filter apart from the knot gf bends, and the two bent images differed along the plucked thread. While a ripple
  // lives and gf's one-image pipelines are built, each frame draws the overlay alone onto Pixi's canvas (cleared to
  // transparent, at its place in the world, unbent; app.render() clears and redraws the canvas after), hands that
  // picture to gf (GfWg.overlay), which lays it on the knot before the bend, and hides the layer on Pixi's own render.
  // plLayer/plWas: the layer gf hides now and its own renderable (given back when the ripple ends or gf detaches).
  let plLayer: Container | null = null;
  let plWas = true;
  const plM = new Matrix();
  const plGive = (): void => {
    if (plLayer && !plLayer.destroyed) plLayer.renderable = plWas;
    plLayer = null;
  };
  const plovFrame = (): void => {
    const l = ctx.scene.renderer?.pluckHost.plucks.layer ?? null;
    if (plLayer && plLayer !== l) plGive();
    const was = l && plLayer === l ? plWas : !!l?.renderable;
    let take = !off && switched && !!wg && !!l && !l.destroyed && l.visible && was && (rippleUniformValues()?.uCount ?? 0) > 0 && wg.oneReady();
    for (let p = l?.parent ?? null; take && p; p = p.parent) {
      if (!p.visible) take = false;
      else if (!p.parent && p !== ctx.app.stage) take = false; // not on the stage
    }
    if (!take || !l || !wg) { plGive(); return; }
    const renderer = ctx.app.renderer;
    const group = l.isRenderGroup;
    l.renderable = true;
    try {
      // the layer as Pixi's filter holds it: its global transform, the canvas's MSAA, no filter (gf bends it)
      renderer.render({ container: l, transform: l.getGlobalTransform(plM, false), clear: true, clearColor: [0, 0, 0, 0] });
    } finally {
      if (!group) l.disableRenderGroup();
    }
    if (wg.overlay(ctx.app.canvas as HTMLCanvasElement)) {
      if (plLayer !== l) { plLayer = l; plWas = was; }
      l.renderable = false;
      stats.povFrames++;
    } else {
      plGive();
      l.renderable = was;
    }
  };
  // K1745: today's ribbons stay hidden and the renderer stays lean after a detach (a rebuild, a dispose, a
  // retry): nothing but gf ever draws the threads.
  const detach = (): void => {
    wg?.show(false); // K1805 s2: its overlay too (the next composite shows it)
    backdrop(false);
    underHide(false); // K1805 s9a
    plGive(); // K1805 s9c
    switched = false;
    hidePending = false;
    presentedAt = -1;
    if (filletsOff) {
      if (filletsOff.r.filletLayer === null) filletsOff.r.filletLayer = filletsOff.layer;
      filletsOff = null;
    }

    if (flowOn) {
      flowOn.flowInShader = false;
      flowOn = null;
    }
    if (gfPlucks) {
      gfPlucks.gfLook = false;
      gfPlucks = null;
    }
    if (rc) {
      rc.parent?.removeChild(rc);
      rc.destroy();
      rc = null;
    }
  };

  const release = (): void => {
    wg?.dispose(); // K1805 s2
    wg = null;
    pass?.dispose();
    pass = null;
    target?.dispose();
    target = null;
    comp?.dispose();
    comp = null;
    T = null;
    pending = null;
    gen++;
    if (compilePollTimer !== null) { clearTimeout(compilePollTimer); compilePollTimer = null; }
    // K1738: the compile worker is left to finish. Terminating it mid-link froze the GPU process's main thread (every
    // present) until its in-flight FXC compiles ended: a gfx=compile fallback drew at 35 s instead of 11 s.
    detach();
  };

  // K1745: gf gives up. `retry`: a failed link or compile, or a throw in a frame: frame_loop starts the pass over
  // once (`failed`) before the failure card; without `retry` (no WebGL 2, the loss guard's limit) the card at once.
  const fallback = (why: string, retry = false): void => {
    off = true;
    stats.fallback = why;
    const gpu = gpuName((ctx.app.renderer as unknown as { gl?: unknown }).gl);
    if (!warned) {
      warned = true;
      console.warn(`K1362 gf: ${why}`);
    }
    release();
    if (failed) failed(why, gpu, retry);
    else setGfStatus({ phase: "off", why, gpu });
    requestFrame();
  };

  // K1468: a context lost while gf compiles, or before or just after its first composite, counts toward the page's
  // guard (app/context_loss.ts GfLossGuard); the second turns gf off for the tab's session.
  const LOSS_WHY = "the WebGL context was lost twice while gf compiled or first drew (K1468)";
  const onGlLost = (): void => {
    if (off || !pass) return;
    const compiling = pass.pendingCompile() || !comp?.ready;
    if (gfLossGuard().lost(compiling, firstCompAt < 0 ? null : performance.now() - firstCompAt)) fallback(LOSS_WHY);
  };
  const lossCanvas = ctx.app.canvas as HTMLCanvasElement;
  lossCanvas.addEventListener("webglcontextlost", onGlLost);

  // The camera: world to device pixels (field_b_app.ts's), and its inverse
  // as the pass's map from gl_FragCoord (bottom-up) to world.
  const camera = (): { a: number; d: number; e: number; f: number; w: number; h: number; scale: number } => {
    const canvas = ctx.app.canvas as HTMLCanvasElement;
    const w = canvas.width;
    const h = canvas.height;
    const sx = w / ctx.app.screen.width;
    const sy = h / ctx.app.screen.height;
    const root = ctx.root;
    return { a: root.scale.x * sx, d: root.scale.y * sy, e: root.position.x * sx, f: root.position.y * sy, w, h, scale: root.scale.x * sx };
  };

  // K1389 s2: the sample positions of this frame's state (gf_look.ts positions), into a spare array; null while the
  // look is off or its table not built. Taken when a build is gathered, so they match its samples.
  const lkSnap = (): Float32Array | null => {
    const r = ctx.scene.renderer;
    if (!r || !lkTab || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    const t0 = performance.now();
    const P = lkTab.positions(r, lkPool.pop());
    stats.lkPosMs.push(performance.now() - t0);
    return P;
  };
  // the positions to draw from now on (the old array back to the spares)
  const lkShow = (P: Float32Array | null): void => {
    if (!P) return;
    if (lkP && lkP !== P && lkPool.length < 4) lkPool.push(lkP);
    lkP = P;
    lkPVer++;
  };

  // K1405: this frame's baked gold paint (gf_look.ts GfPaintTable), into a spare array; null on
  // the same gates as lkSnap (the layout is the look positions', so it needs the look table).
  const ptSnap = (): Float32Array | null => {
    const r = ctx.scene.renderer;
    if (!r || !ptTab || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    const t0 = performance.now();
    const ps = (r as unknown as { paintState: { paintSpans: GfPaintSource["paintSpans"]; paintCaps: GfPaintSource["paintCaps"] } }).paintState;
    const src = r as unknown as GfPaintSource;
    const P = ptTab.values({ kd: src.kd, kcv: src.kcv, chainSamples: src.chainSamples, paintSpans: ps.paintSpans, paintCaps: ps.paintCaps, routedArms: (r as unknown as { routedArms: Set<string> }).routedArms }, ptPool.pop());
    stats.ptMs.push(performance.now() - t0);
    return P;
  };
  const ptShow = (P: Float32Array | null): void => {
    if (!P) return;
    if (ptP && ptP !== P && ptPool.length < 4) ptPool.push(ptP);
    ptP = P;
    ptVer++;
  };

  // K1423: this build's baked gap window (gf_look.ts GfGapTable), into a spare array; null on
  // the same gates as ptSnap. The crossings come from the particle system's current passes.
  // K1604 s12: the look's (margin, fade) a build posts, so the worker bakes the inherited rows with the tables
  // (GfTables.inhR); gfInheritGw takes them only when they still match the look at install
  // K1774 s2: and the gap bake's inputs (gf_gap.ts GfGapArg), so the worker bakes the gap table with the tables
  // (GfTables.gwV, gf_build.ts gfKeysFor); gwSnap takes it only when they still match the look at install.
  // `__knotGfOpts.gww = false` keeps the bake on main; `gwVerify` also bakes on main and compares (stats.gwW).
  type GwOpts = { gww?: boolean; gwVerify?: boolean };
  const gwLook = (r: NonNullable<typeof ctx.scene.renderer>): { fillHalf: number; margin: number; fade: number; jointClear: number } => {
    const xr = r as unknown as { style: { threadWidth: number }; FILLET_REACH_PER_HALF: number; cuspRadius: number };
    const fillHalf = xr.style.threadWidth / 2, margin = lookGap(r), fade = lookFade(r);
    return { fillHalf, margin, fade, jointClear: gfJointClear(fillHalf, xr.FILLET_REACH_PER_HALF, xr.cuspRadius, margin) };
  };
  const inhArg = (): { inh?: [number, number]; gw?: GfGapArg } => {
    const r = ctx.scene.renderer;
    if (!r) return {};
    const inh: [number, number] = [lookGap(r), lookFade(r)];
    if (!gwTab || opts().look === false || (opts() as GwOpts).gww === false) return { inh };
    const joints: [number, number[]][] = [];
    for (const [c, l] of (r as unknown as { junctionArcCtrls: ReadonlyMap<number, readonly { ctrl: number }[]> }).junctionArcCtrls) joints.push([c, l.map((j) => j.ctrl)]);
    return { inh, gw: { ...gwLook(r), joints } };
  };
  // K1774 s2: installs whose gap table came from the worker (taken) or was baked here (main), the worker's bake ms
  // summed over the taken ones, and gwVerify's comparisons (same / diff, bit for bit; last: the latest, 1 = same)
  const gwW = { taken: 0, main: 0, wMs: 0, same: 0, diff: 0, last: -1 };
  Object.assign(stats, { gwW });
  const gwSnap = (): Float32Array | null => {
    const r = ctx.scene.renderer;
    if (!r || !gwTab || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    const t0 = performance.now();
    const xr = r as unknown as {
      ps: { crossings: readonly { over: { chain: number }; under: { chain: number } }[] };
      renderCtrl: (p: never) => number;
      junctionArcCtrls: ReadonlyMap<number, readonly { ctrl: number }[]>;
    };
    const src = r as unknown as GfGapSource;
    const L = gwLook(r);
    const here = (): GfGapSource => ({
      kd: src.kd, kcv: src.kcv, chainSamples: src.chainSamples,
      crossings: xr.ps.crossings.map((c) => ({
        overChain: c.over.chain, overCtrl: xr.renderCtrl(c.over as never),
        underChain: c.under.chain, underCtrl: xr.renderCtrl(c.under as never),
      })),
      fillHalf: L.fillHalf, margin: L.margin, fade: L.fade,
      joints: xr.junctionArcCtrls, jointClear: L.jointClear,
      jointArcs: gwJoints(), jointLats: gwJl, jointPartners: gwJp, jointWedges: gwJw,
    });
    const wv = T?.gwV, wg = T?.gwG, wh = T?.gwH, go = opts() as GwOpts;
    let P: Float32Array, heads: Parameters<typeof gfInheritGw>[1];
    if (T && wv && wg && wh && gwTab.wins === null && go.gww !== false &&
      wg[0] === L.fillHalf && wg[1] === L.margin && wg[2] === L.fade && wg[3] === L.jointClear) {
      // the worker's, once (the array goes to gwPool when replaced): positions, crossings and samples of its build
      P = wv; T.gwV = undefined; gwTab.nPos = wg[4]; heads = gfGapHeadsOf(wh);
      gwW.taken++; gwW.wMs += wg[5];
      if (go.gwVerify) {
        const M = new GfGapTable().values(here());
        let same = M.length === P.length;
        const a = new Uint32Array(M.buffer, M.byteOffset, M.length), b = new Uint32Array(P.buffer, P.byteOffset, P.length);
        for (let i = 0; same && i < a.length; i++) same = a[i] === b[i];
        if (same) gwW.same++; else gwW.diff++;
        gwW.last = same ? 1 : 0;
      }
    } else {
      P = gwTab.values(here(), gwPool.pop()); heads = src; gwW.main++;
    }
    // K1604 s11: the inherited windows (gf_inherit.ts), appended to the gap table and flagged on it
    const I = T ? gfInheritGw(T, heads, P, gwTab.nPos, { fillHalf: L.fillHalf, margin: L.margin, fade: L.fade }, inhGwCache, inhRowCache) : null;
    pass.setGwInherit(I ? I.gi : 0, I ? I.texels : 0);
    gwInh = [I ? I.gi : 0, I ? I.texels : 0];
    if (I) { if (I.bake.rowsHere) stats.inhRows.main++; else stats.inhRows.tables++; }
    stats.gwMs.push(performance.now() - t0);
    return I ? I.V : P;
  };
  let gwInh: [number, number] = [0, 0]; // K1643 s6: gwSnap's last (gi, texels), for the probe getter `gw`
  // K1584 s3: the joint corners' tangent points per chain (gfJointArcs), once per tables build; s4: and their sides
  // (the joint flag and its membership reads, K1482 s15-s18, gave way to per-border rooms); s7: and each corner's
  // other chain (the corner rule's pair corners); s11: and whether it is a tight wedge (its border bakes the ordinary gap)
  let gwJa: Map<number, number[]> | undefined, gwJaT: GfTables | null = null, gwJl: Map<number, number[]> | undefined;
  let gwJp: Map<number, number[]> | undefined, gwJw: Map<number, number[]> | undefined;
  const gwJoints = (): Map<number, number[]> | undefined => {
    if (!T) { gwJl = undefined; gwJp = undefined; gwJw = undefined; return undefined; }
    if (gwJaT !== T) { gwJaT = T; gwJl = new Map(); gwJp = new Map(); gwJw = new Map(); gwJa = gfJointArcs(T, gwJl, gwJp, gwJw); }
    return gwJa;
  };
  // K1500: the marker discs' gap uniforms (gf_look.ts gfMarkerUniforms), recomputed with the gap bake
  // (their windows march with margin and fade, so a slider move re-derives them with it)
  let mkU: GfMarkerUniforms | null = null;
  const mkSnap = (): GfMarkerUniforms | null => {
    const r = ctx.scene.renderer;
    if (!r || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    const xr = r as unknown as {
      markerOccluders: readonly { chain: number; ctrl: number; radius: number }[];
      ps: { crossings: readonly { under: { chain: number } }[] };
      renderCtrl: (p: never) => number;
      junctionArcCtrls: ReadonlyMap<number, readonly { ctrl: number }[]>;
      cuspRadius: number;
      style: { threadWidth: number };
    };
    if (!xr.markerOccluders?.length) return null;
    const src = r as unknown as { kd: Parameters<typeof gfMarkerUniforms>[0]["kd"]; kcv: Parameters<typeof gfMarkerUniforms>[0]["kcv"]; chainSamples: Parameters<typeof gfMarkerUniforms>[0]["chainSamples"] };
    const junctionArcs: (number[] | undefined)[] = [];
    const underArcs: (number[] | undefined)[] = [];
    for (const mk of xr.markerOccluders) {
      const ch = mk.chain;
      if (junctionArcs[ch] !== undefined || ch < 0 || ch >= src.kcv.length) continue;
      junctionArcs[ch] = (xr.junctionArcCtrls.get(ch) ?? []).map((j) => kArcU(src.kd, src.kcv[ch], j.ctrl));
      underArcs[ch] = [];
    }
    for (const c of xr.ps.crossings) {
      const ch = c.under.chain;
      if (underArcs[ch]) underArcs[ch].push(kArcU(src.kd, src.kcv[ch], xr.renderCtrl(c.under as never)));
    }
    return gfMarkerUniforms({
      kd: src.kd, kcv: src.kcv, chainSamples: src.chainSamples,
      markers: xr.markerOccluders,
      fillHalf: xr.style.threadWidth / 2, margin: lookGap(r), fade: lookFade(r),
      cuspRadius: xr.cuspRadius, junctionArcs, underArcs,
    });
  };
  const gwShow = (P: Float32Array | null): void => {
    if (!P) return;
    if (gwP && gwP !== P && gwPool.length < 4) gwPool.push(gwP);
    gwP = P;
    gwVer++;
  };

  // K1414 part 2 (24C): this frame's baked pulse/telegraph geometry, into a spare array; null on
  // the same gates as ptSnap (the layout is the look positions', so it needs the look table).
  const dynSnap = (): Float32Array | null => {
    const r = ctx.scene.renderer;
    if (!r || !dynTab || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    const t0 = performance.now();
    const ps = (r as unknown as { paintState: { paintSpans: GfDynSource["paintSpans"]; paintCaps: GfDynSource["paintCaps"]; paintPulses: GfDynSource["paintPulses"]; paintTele: GfDynSource["paintTele"]; rimGap(): number } }).paintState;
    const src = r as unknown as GfDynSource;
    const P = dynTab.values({ kd: src.kd, kcv: src.kcv, chainSamples: src.chainSamples, paintSpans: ps.paintSpans, paintCaps: ps.paintCaps, paintPulses: ps.paintPulses, paintTele: ps.paintTele, teleGap: ps.rimGap() }, dynPool.pop());
    dynBoxes.set(P, pulseSampleBox({ kd: src.kd, kcv: src.kcv, chainSamples: src.chainSamples, paintPulses: ps.paintPulses } as PulseRegionSource));
    stats.dynMs.push(performance.now() - t0);
    return P;
  };
  // K1395 s2: today's junction side cuts for the reveal's FX bake. Only the fan rebuild publishes
  // junctionCutEntries, and it returns at once while attach() holds the layer off, so under gf the
  // list stayed empty and the bake cut no wedge side: whole arm stretches inside a junction's cut
  // window coloured where today's ribbons draw nothing (comet at 0.4: 427 entries today, 0 under
  // gf). The entries follow the joint gate (a record before its tOn publishes none), so while the
  // reveal runs the rebuild runs each baking frame, as today's paint tick does (revealOn skips its
  // key), into the layer that stays hidden.
  const jnEntries = (r: NonNullable<typeof ctx.scene.renderer>): void => {
    if (!filletsOff || filletsOff.r !== r || r.filletLayer !== null) return;
    r.filletLayer = filletsOff.layer;
    const t0 = performance.now();
    try {
      r.rebuildFillets();
    } finally {
      r.filletLayer = null;
      stats.jnMs.push(performance.now() - t0);
    }
  };
  // K1395 (24D): this frame's baked reveal FX (gf_look.ts GfFxTable), in the look positions' layout
  const fxSnap = (): Float32Array | null => {
    const r = ctx.scene.renderer;
    if (!r || !fxTab || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    // K1713: the border look's pulse highlight reads the side cuts at rest too (gf_look.ts lkPulseHi)
    if (rvDrawn || (r as unknown as { threadLook: number }).threadLook === 1) jnEntries(r);
    const src = r as unknown as GfPaintSource;
    // K1459: today's junction cuts for the FX bake (paint_state's reach formula over the
    // renderer's live style; the caps and side entries ride the same renderer)
    const xr = r as unknown as { style: { threadWidth: number }; cuspRadius: number; FILLET_REACH_PER_HALF: number; g3Caps?: ArrayLike<number>; junctionCutEntries?: ReadonlyArray<{ chain: number; center: number; lo: number; hi: number; left: boolean; right: boolean }> };
    const jfh = xr.style.threadWidth / 2;
    const jL = jfh * xr.FILLET_REACH_PER_HALF * xr.cuspRadius;
    const jn = xr.cuspRadius > 0.05 && jL > jfh * 0.97 * 0.3 ? { L: jL, caps: xr.g3Caps ?? null, entries: xr.junctionCutEntries ?? null } : null;
    const t1 = performance.now();
    const fx = fxTab.values({ kd: src.kd, kcv: src.kcv, chainSamples: src.chainSamples }, fxPool.pop(), jn);
    stats.fxMs.push(performance.now() - t1);
    return fx;
  };
  const fxShow = (P: Float32Array | null): void => {
    if (!P) return;
    if (fxP && fxP !== P && fxPool.length < 4) fxPool.push(fxP);
    fxP = P;
    fxVer++;
  };
  const dynShow = (P: Float32Array | null): void => {
    if (!P) return;
    if (dynP && dynP !== P && dynPool.length < 4) dynPool.push(dynP);
    dynP = P;
    dynBox = dynBoxes.get(P) ?? null;
    dynVer++;
  };
  // K1649 s1: the target clip a pulse-only frame redraws (gf_pulse_region.ts); null = the whole rect
  const pulseRegion = (): PxRect | null => {
    if (!T || !dynBox) return null;
    if (reachT !== T) { reachT = T; reachV = pulseReach(T); }
    // K1649 s2: the pass's flow warp moves a drawn pixel up to its amplitude from the samples' box
    return pulseClip(dynBox, reachV + (pass?.flow[0] ?? 0), map, rect);
  };
  // The riding telegraph end's arc in the baked frame (dynTab's ride frame), from the live spot ctrl.
  const dynTeleAtU = (): number => {
    const r = ctx.scene.renderer;
    if (!r || !dynTab || dynTab.rideChain < 0) return 0;
    const src = r as unknown as GfDynSource;
    const c = src.kcv[dynTab.rideChain];
    if (!c) return 0;
    const at = (r as unknown as { paintState: { teleAt: number } }).paintState.teleAt;
    const a = kArcU(src.kd, c, at);
    return dynTab.rideClosed ? dynTab.rideA0 + kWrap(a - dynTab.rideA0, dynTab.rideTotal) : a;
  };

  // Pack and upload a build's tables (main's last share of a rebuild).
  const rimSrc = (r: NonNullable<typeof ctx.scene.renderer>): GfRimSource => {
    const x = r as unknown as {
      kd: GfRimSource["kd"]; kcv: GfRimSource["kcv"]; chainSamples: GfRimSource["chainSamples"];
      paintState: { paintRim: GfRimSource["paintRim"]; rimAt: number; rimGap: () => number };
      hoverGlow: number; hoverGlowLength: number; hoverGlowFade: number; hoverGlowWidth: number;
    };
    return {
      kd: x.kd, kcv: x.kcv, chainSamples: x.chainSamples,
      paintRim: x.paintState.paintRim, rimAt: x.paintState.rimAt, rimGap: x.paintState.rimGap(),
      hoverGlow: x.hoverGlow, hoverGlowLength: x.hoverGlowLength, hoverGlowFade: x.hoverGlowFade, hoverGlowWidth: x.hoverGlowWidth,
    };
  };
  // K1414: this frame's route bands, snapshotted like the paint (they follow the samples' arcs)
  const routeSrc = (r: NonNullable<typeof ctx.scene.renderer>): GfRouteSource => {
    const x = r as unknown as GfRouteSource & { armNextJointCtrl: (jn: number, a: { chain: number; slot: number; dir: 1 | -1 }) => number | null };
    // K1424 (26C): no fan-record source: attach() nulls filletLayer, so joinery's
    // records freeze without the walk's routes; bands build from the live
    // declaration (routesByJn) and the fan bake in GfRouteTable.
    return {
      kd: x.kd, kcv: x.kcv, chainSamples: x.chainSamples,
      style: x.style, cuspRadius: x.cuspRadius, junctionArms: x.junctionArms,
      routesByJn: x.routesByJn, fullJn: x.fullJn,
      armNextJointCtrl: (jn, a) => x.armNextJointCtrl(jn, a),
    };
  };
  const rtSnap = (): { data: Float32Array; rows: number } | null => {
    const r = ctx.scene.renderer;
    if (!r || !rtTab || lkKey < 0 || !pass?.lookable || opts().look === false) return null;
    const S = rtTab.snapshot(routeSrc(r), rtPool.pop());
    stats.rtMs.push(rtTab.ms);
    return S;
  };
  const rtShow = (S: { data: Float32Array; rows: number } | null): void => {
    if (!S) return;
    if (rtCur && rtCur.data !== S.data && rtPool.length < 4) rtPool.push(rtCur.data);
    rtCur = S;
    rtVer++;
  };

  const install = (next: GfTables, mainSoFar: number, lkNext?: Float32Array | null, ptNext?: Float32Array | null, dynNext?: Float32Array | null, rtNext?: { data: Float32Array; rows: number } | null, keysNext?: GfKeys | null, flowed = false): void => {
    const t0 = performance.now();
    T = next;
    tFlowed = flowed;
    // K1389 s2: the positions gathered with this build (else this frame's: an in-thread or channel build)
    lkShow(lkNext ?? lkSnap());
    ptShow(ptNext ?? ptSnap());
    gwShow(gwSnap());
    mkU = mkSnap();
    dynShow(dynNext ?? dynSnap());
    rtShow(rtNext ?? rtSnap());
    TK = keysNext ?? null;
    pass!.upload(T, keysNext ?? undefined);
    stats.packMs.push(pass!.packMs);
    stats.uploadMs.push(pass!.uploadMs);
    stats.mainMs.push(mainSoFar + performance.now() - t0);
    stats.rebuilds++;
    dirty = true;
  };

  // Gather this frame's input; build it in the worker when one is ready and
  // the tables already show something (else in-thread, now). Returns false
  // when a build is already in flight (the caller retries next frame).
  const rebuild = (scale: number): boolean => {
    const aa = 0.5 / scale;
    const useWorker = !!worker && ready && !!T;
    const d = depth();
    if (useWorker && flights.size >= d) return false;
    if (useWorker) stats.postDepth.push(d);
    const t0 = performance.now();
    const { input, transfer }: { input: SceneExportInput; transfer: ArrayBuffer[] } = gatherSceneInputLean(ctx, "field");
    if (useWorker) {
      flightId++;
      worker!.postMessage({ id: flightId, input, aa, pool: opts().pool !== false, ...(gfKRetry() ? { kr: true } : {}), ...(gfHome() ? { home: true } : {}), ...inhArg() }, transfer);
      const main = performance.now() - t0;
      flights.set(flightId, { gen, t0, main, lk: lkSnap(), pt: ptSnap(), dyn: dynSnap(), rt: rtSnap(), flowed: !!ctx.scene.renderer?.flowBaked });
      stats.gatherMs.push(main);
      // The reference reads the same state now (outside main's share).
      if (verifying()) refs.set(flightId, reference(aa));
      return true;
    }
    const tg = performance.now() - t0;
    const r = gfBuild(input, aa, gfKRetry(), gfHome(), inhArg().inh, inhRowCache);
    stats.gatherMs.push(tg);
    stats.exportMs.push(r.exportMs);
    stats.tablesMs.push(r.tablesMs);
    stats.keysMs.push(r.keysMs);
    stats.threadBuilds++;
    const mainSoFar = performance.now() - t0;
    if (verifying()) check(r.T, reference(aa));
    install(r.T, mainSoFar, undefined, undefined, undefined, undefined, r.K, !!ctx.scene.renderer?.flowBaked);
    return true;
  };

  // K1369: `cap` (probe-only) is the Pixi ticker's maxFPS while gf runs (0 = none; restored on dispose). Pixi
  // truncates the frame delta to whole ms, so 31 keeps a 30 Hz pair of 60 Hz vsyncs (33 ms) and 30 would not.
  let capped = 0;
  const applyCap = (fps: number): void => {
    if (fps === capped) return;
    ctx.app.ticker.maxFPS = fps;
    capped = fps;
  };
  // K1369 s4: the snapshot channel's open, close, and what its skeleton
  // depends on per frame (the camera and the look; the rest is per scene).
  type Rnd = NonNullable<SceneExportCtx["scene"]["renderer"]>;
  // K1643 s4: open once gf has taken over (before that main's renderer update runs anyway; since K1745 a it never draws).
  const chanWanted = (r: Rnd): boolean =>
    opts().chan !== false && switched && !!worker && ready && !!T && chanRefused !== r &&
    // K1649 s2: flow closes it only while the sway is baked into main's samples (the shader warps channel builds)
    r.pluckHost.plucks.activeCount === 0 && (!(r.flowStrength > 0) || r.flowInShader) && !splineBend.enabled &&
    // K1383 s1: closed until the reveal ends (its masks follow main's samples: the reveal table reads them).
    // K1643 s4 (K1390): and through its FX tail, while main's gap solve gates crossings by the reveal
    // (ribbon_renderer.ts: `if (this.fxLive)`, GATE_LEAD): a gated crossing keeps its stale diagData, which
    // the worker's every-crossing diag would not, so the channel never builds where the two could differ.
    !r.fxLive;
  // K1649 s2: the pass's flow warp (gf_flow.ts) for the installed tables: on while they lack the sway
  // (tFlowed false at flowStrength > 0), at this frame's flow clock. True when it changed (a redraw).
  const flowSet = (r: Rnd): boolean => {
    if (!pass) return false;
    const on = !tFlowed && r.flowStrength > 0;
    if (on && flowPermSeed !== r.flowSeed) {
      flowPermSeed = r.flowSeed;
      pass.flowPerm.set(flowPermPacked(flowPerm(r.flowSeed)));
      pass.flowPermVer++;
    }
    const f = pass.flow;
    const amp = on ? FLOW_AMP * r.flowStrength : 0;
    const freq = on ? FLOW_FREQ : 0;
    const t = on ? r.flowTime * FLOW_TIME_SCALE : 0;
    if (f[0] === amp && f[1] === freq && f[2] === t) return false;
    f[0] = amp;
    f[1] = freq;
    f[2] = t;
    return true;
  };
  const skelKey = (r: Rnd, scale: number): string => {
    const root = ctx.root;
    const p = ctx.params;
    return [root.scale.x, root.position.x, root.position.y, ctx.app.screen.width, ctx.app.screen.height,
      ctx.app.renderer.resolution, scale, r.style.threadWidth, r.borderWidth, r.cornerRoundShare,
      p.cuspRadius, p.backgroundBase, p.borderColor, p.tightCorners].join(","); // K1762 s3: tight corners rebuild
  };
  const chanClose = (why: string): void => {
    if (!chanOn) return;
    chanOn = false;
    try { worker?.postMessage({ chan: "close" }); } catch { /* worker gone */ }
    stats.chan = why;
    // A pending channel build is dropped: the ribbon update's samples
    // follow from here, and the next frame builds the posted way.
    if (pending?.samples) pending = null;
    force = true;
  };
  const chanOpen = (r: Rnd, scale: number): void => {
    const host = ctx.host as unknown as { gfPort?: () => { port: MessagePort; gen: number; graph: unknown } | null };
    const h = host.gfPort?.() ?? null;
    if (!h) {
      chanRefused = r;
      stats.chan = "unavailable";
      return;
    }
    chanId++;
    try {
      worker!.postMessage({
        chan: "open", cid: chanId, port: h.port, gen: h.gen, graph: h.graph,
        skel: gatherLeanSkeleton(ctx, "field"),
        passCounts: (r as unknown as { passCounts: number[] }).passCounts.slice(),
        // K1643 s5 built the channel in the gf worker alone: its ack starts the next build while main installs
        // this one, and 8 slices beside main's install then slowed main's gap windows ~45%. K1680 (after s13's
        // gap window): up to CHAN_SLICES slices; `chanPool` true = every slice, a number = up to that many.
        threadWidth: r.style.threadWidth, aa: 0.5 / scale, pool: opts().pool === false ? false : opts().chanPool ?? CHAN_SLICES, depth: depth(),
        ...(gfKRetry() ? { kr: true } : {}), ...(gfHome() ? { home: true } : {}), ...inhArg(),
      }, [h.port]);
    } catch (e) {
      chanRefused = r;
      stats.chan = `failed (${e instanceof Error ? e.message : String(e)})`;
      try { h.port.close(); } catch { /* gone */ }
      return;
    }
    chanOn = true;
    chanDone = 0;
    chanDepth = depth();
    chanKey = skelKey(r, scale);
    stats.chan = "open";
    stats.chanOpens++;
  };
  const chanFrame = (r: Rnd, scale: number): void => {
    if (opts().chan === false) {
      if (chanOn) chanClose("off");
      return;
    }
    const want = chanWanted(r);
    if (chanOn && !want) chanClose(r.fxLive ? "closed (reveal)" : "closed (pluck, flow or bend)");
    else if (!chanOn && want) chanOpen(r, scale);
    else if (chanOn) {
      const k = skelKey(r, scale);
      if (k !== chanKey) {
        chanKey = k;
        worker!.postMessage({ chan: "skel", skel: gatherLeanSkeleton(ctx, "field"), aa: 0.5 / scale, ...inhArg() });
      }
      const d = depth();
      if (d !== chanDepth) {
        chanDepth = d;
        worker!.postMessage({ chan: "ack", done: chanDone, depth: d, ...inhArg() });
      }
    }
  };
  // The gameplay overlay follows the installed samples (frame_loop.ts runs
  // it after the ribbon update, which the channel skips).
  const fabricFollow = (): void => {
    const sc = ctx.scene as unknown as { fabric?: { update(c: unknown): void } | null; fabricController?: unknown };
    if ((ctx.params as unknown as { mazeFabric?: boolean }).mazeFabric && sc.fabric && sc.fabricController) {
      sc.fabric.update(sc.fabricController);
    }
  };
  // K1456: the routed set's full program and its composite are ready (gf can take the screen over).
  // K1725 s1: `gfx=hang` holds it false (a compile that never finishes: since K1745 a the hold's note stays up).
  const canDraw = (): boolean => gfFault() !== "hang" && pass!.drawReady()
    && (wg ? wg.compReady(pass!.looking) : pass!.looking ? comp!.lookReady : comp!.ready); // K1805 s2: WebGPU's composite
  // K1725 s1: the status line before gf takes the screen (K1745 a: the hold's loader covers it): compiling, or ready and
  // waiting for the reveal's end.
  const noteWait = (): void => {
    if (canDraw()) { setGfStatus({ phase: "waiting" }); return; }
    const ci = pass!.compileInfo();
    setGfStatus({ phase: "compiling", ready: ci.ready, issued: ci.issued });
  };
  // K1456: one compile poll a frame. While a program is outstanding the frame loop stays alive;
  // a failed compile falls back to today's renderer for good, never a blank (true: it fell back).
  const compilePoll = (): boolean => {
    startCompileWorker();
    postCompileOrder();
    const ci0 = pass!.compileInfo();
    pass!.pollPrograms();
    comp!.poll();
    routeSeen = true;
    routeLinked();
    const ci = pass!.compileInfo();
    stats.compileIssued = ci.issued; stats.compileReady = ci.ready; stats.compileFirstMs = ci.firstMs;
    // K1725 s1: `gfx=compile` fails the first poll as a driver's compile error would
    const compileFailed = (gfFaultHits("compile") ? `forced by gfx=${gfFault()}` : null) ?? pass!.compileError() ?? comp!.compileError();
    if (compileFailed) { fallback(`failed (shader compile: ${compileFailed})`, true); return true; }
    // a poll that issued or finished a program asks for the next frame at once (a warm visit's links
    // run one a frame, as before); a poll that only waited on the driver waits for the timer
    if (pass!.pendingCompile()) {
      if (ci.issued !== ci0.issued || ci.ready !== ci0.ready) requestFrame();
      else pollCompileSoon();
    }
    return false;
  };

  // K1805 s9c: the pluck overlay's frame for gf's one ripple image runs after every frame (plovFrame)
  const frame = (): void => {
    frameCore();
    plovFrame();
  };
  const frameCore = (): void => {
    if (off) return;
    applyCap(opts().cap ?? 0);
    const r = ctx.scene.renderer;
    const ps = ctx.scene.ps;
    if (!r || !ps) return;
    // Before the renderer's first update there are no samples yet: wait
    // for them (the export throws on a chain without any).
    if (r.chainSamples.length < ps.chains.length || r.chainSamples.some((s) => !s)) return;
    let pulsing = false;
    try {
      const g = gl();
      if (!g) return fallback("no WebGL2 context");
      if (!pass && gfLossGuard().off) return fallback(LOSS_WHY);
      if (!pass) pass = makePass(g, !gfRevealing(r));
      startWorker();
      if (wg) { if (switched) { backdrop(true); underHide(true); } wg.wantBackdrop(); } // K1805 s6; s7: its pipelines build from the start; s9a: the under-weave layer
      if (r !== lastR) {
        lastR = r;
        builtCount = -1;
        drawn = [];
        // A build in flight read the old renderer: drop it, and build the
        // new one's first tables in-thread (no stale or empty frame).
        gen++;
        if (chanOn) chanClose("renderer changed");
        chanRefused = null;
        pending = null;
        T = null;
        // K1456: no attach() here: today's renderer keeps drawing until gf's first program is ready;
        // the switch below attaches (hiding it) on the first frame gf can actually draw.
        if (switched) detach();
      }
      // K1649 s2: once gf has taken over it draws the flow's sway itself (the pass warps the plane; the
      // ribbon update then leaves its samples undisplaced and the flow builds no tables), unless a pluck's
      // overlay, the bend bound or the reveal's FX tail draws from main's samples. The tables' own
      // `tFlowed` decides the warp, so a switch either way draws the sway exactly once.
      const sflow = switched && opts().sflow !== false && r.flowStrength > 0 &&
        r.pluckHost.plucks.activeCount === 0 && !splineBend.enabled && !r.fxLive;
      if (sflow !== r.flowInShader) {
        r.flowInShader = sflow;
        flowOn = sflow ? r : null;
        requestFrame();
      }
      // K1650: before the switch, once the first frame has built (its tables and look set the compile
      // order) and while gf has no program to draw with, build nothing: only the compile poll runs (a
      // cold visit spent minutes building 18 tables a second at 99.9 % of main for nothing on screen).
      // The frame the program is ready, the tables are dropped and built afresh in-thread below, so
      // the first drawn frame reads this frame's state.
      if (!switched && T && target && !canDraw()) {
        stats.waitFrames++;
        // the reveal's end still reroutes the pass (priority() and drawReady() read it)
        if (rvDrawn && !(pass.revealable && opts().reveal !== false && gfRevealing(r))) {
          pass.setReveal(null);
          rvDrawn = false;
        }
        if (compilePoll()) return;
        noteWait();
        if ((rvDrawn || r.fxLive) && !opts().midReveal) requestFrame();
        if (!canDraw()) return;
        gen++;
        pending = null;
        T = null;
      }
      if (pending) {
        const p = pending;
        pending = null;
        if (p.samples) {
          // K1369 s4: the channel build's samples become the renderer's.
          const ss = r.chainSamples;
          for (let c = 0; c < p.samples.length; c++) ss[c] = p.samples[c];
          // K1649 s2: the worker samples the physics without the flow
          r.flowBaked = false;
          // K1643 s4: and so do their arc tables (KGEOM and kcv, which update() writes right after sampling):
          // the look's positions, gold paint and gap windows walk them, and main skips update() while the
          // channel is open, so without this the look drew at the arcs of main's last update.
          const xr = r as unknown as {
            paintScene: { writeGeom(c: number, t: number, n: number, cl: boolean, a: ArrayLike<number>, fx?: number): void; flushGeom(): void };
            revealFx: { chainFxDone(c: number): number }; kd: KData; kcv: KChain[];
          };
          for (let c = 0; c < p.samples.length; c++) {
            const s = p.samples[c];
            xr.paintScene.writeGeom(c, s.totalLength, s.count, s.closed, s.controlArcLengths, xr.revealFx.chainFxDone(c));
            xr.kcv[c] = kChain(xr.kd, c, xr.kcv[c]);
          }
          // K1643 s5: and the steps update() runs around its sampling (the overlays' under windows; ribbon_renderer.ts).
          r.chanUpdate();
          xr.paintScene.flushGeom();
          fabricFollow();
          chanDone++;
          stats.chanBuilds++;
          worker?.postMessage({ chan: "ack", done: chanDone, depth: depth(), ...inhArg() });
        }
        install(p.T, p.main, p.lk, p.pt, p.dyn, p.rt, p.K, p.flowed ?? false);
        const now = performance.now();
        stats.showMs.push(now - p.t0);
        stats.showAt.push(p.t0, now);
      }
      const cam = camera();
      const count = r.updateCount;
      const o = opts();
      if (o.redraw) dirty = true;
      // K1762 s3: a new tight-corner mode is a new table build even on a still knot (the chan path's skelKey has it).
      if (ctx.params.tightCorners !== tightSeen) { if (tightSeen !== undefined) force = true; tightSeen = ctx.params.tightCorners; }
      chanFrame(r, cam.scale);
      if (chanOn) builtCount = count;
      else if (o.freeze && T && !force) builtCount = count;
      else if (force || count !== builtCount || cam.scale !== builtScale || !T) {
        if (force || !T || cam.scale !== builtScale || moved()) {
          if (rebuild(cam.scale)) {
            builtCount = count;
            builtScale = cam.scale;
            force = false;
            snapshot();
          }
        } else builtCount = count;
      }
      if (!T || !target) return;
      // K1439: the home fade follows fadeLength live (a uniform: no table rebuild)
      if (pass.home) { const hf = lookFade(r); if (hf !== pass.homeFade) { pass.homeFade = hf; dirty = true; } }
      // K1383 s1: while the appearance reveal runs, draw its form over this frame's masks (gf_reveal.ts); the
      // frame it ends, the original programs again
      if (pass.revealable && o.reveal !== false && gfRevealing(r)) {
        rvTab ??= new GfRevealTable();
        rvTab.build(r, withHome(T, pass.home || T.homeOn)); // K1482 s20: the packed corner count
        pass.setReveal(rvTab);
        rvDrawn = true;
        dirty = true;
        stats.rvMs.push(rvTab.ms); stats.rvKnots.push(rvTab.nKnots); stats.rvActive.push(rvTab.nActive);
      } else if (rvDrawn) {
        pass.setReveal(null);
        rvDrawn = false;
        dirty = true;
      }
      // K1389 s1: today's thread look. s2: the colour table is static: rebuilt only when what knotSection reads
      // changes (the gate's revisions, then the hash), and the positions with it; each build's positions arrive
      // with its tables (install).
      if (pass.lookable && o.look !== false) {
        lkTab ??= new GfLookTable();
        ptTab ??= new GfPaintTable();
        gwTab ??= new GfGapTable();
        dynTab ??= new GfDynTable();
        rtTab ??= new GfRouteTable();
        fxTab ??= new GfFxTable();
        if (lkGate.changed(r)) {
          stats.lkKeys++;
          const key = lookKey(r);
          if (key !== lkKey) {
            lkKey = key;
            if (lkTab.build(r)) dirty = true;
            stats.lkMs.push(lkTab.ms); stats.lkColors = lkTab.nColors; stats.lkRows = lkTab.rows; stats.lkPos = lkTab.nPos;
            lkShow(lkSnap());
            dirty = true;
          }
        }
        if (!lkP) lkShow(lkSnap());
        if (!ptP) ptShow(ptSnap());
        if (!dynP) dynShow(dynSnap());
        if (!fxP) fxShow(fxSnap());
        // K1396 (24E): while the renderer declares explore pieces, keep the explore table beside
        // the look (rebuilt when the declaration or the installed sample positions move)
        if (gfExploring(r) && T) {
          exTab ??= new GfExploreTable();
          const E = knotUniformValues().uKExplore ?? [0, 0, 1, 0];
          const pieces = r.explorePieces ?? [];
          let ekey = `${lkPVer}|${E[0]},${E[1]},${E[2]},${E[3]}|${pieces.length}`;
          // K1434: the burn (char spans, fronts, smolder, gate pieces) rebakes too
          const burn = r.exploreBurn;
          if (burn) {
            ekey += `|B${burn.char ? burn.char.length : -1},${burn.fronts?.length ?? -1},${burn.smolder?.length ?? -1},${burn.gate?.length ?? -1}`;
            for (const s of burn.char ?? []) ekey += `|c${s.chain},${s.b0},${s.b1}`;
            for (const f of burn.fronts ?? []) ekey += `|f${f.chain},${f.c},${f.dir},${f.kind}`;
            for (const s of burn.smolder ?? []) ekey += `|s${s.chain},${s.b0},${s.b1}`;
            for (const p of burn.gate ?? []) ekey += `|g${p.chain},${p.c0},${p.c1},${p.f0},${p.f1}`;
          }
          for (const p of pieces) ekey += `|${p.chain},${p.c0},${p.c1},${p.f0},${p.f1},${p.tip0 ? 1 : 0}${p.tip1 ? 1 : 0}`;
          if (ekey !== exKey || !exDrawn) {
            exKey = ekey;
            exTab.build(r, withHome(T, pass.home || T.homeOn));
            pass.setExplore(exTab, E[0] ?? 1, Math.round(E[1] ?? 0), E[2] ?? 1, E[3] ?? 0);
            exDrawn = true;
            dirty = true;
            stats.exMs.push(exTab.ms); stats.exKnots.push(exTab.nKnots);
          }
        } else if (exDrawn) {
          pass.setExplore(null);
          exDrawn = false;
          exKey = "";
          dirty = true;
        }
        // K1405: a moved paint declaration (a walk, a trail shift) re-bakes and redraws at once,
        // even at rest, when no tables build follows it
        const pk = paintKey({ paintSpans: r.paintState.paintSpans, paintCaps: r.paintState.paintCaps, routedArms: (r as unknown as { routedArms: Set<string> }).routedArms });
        if (pk !== ptKey) { ptKey = pk; ptShow(ptSnap()); dirty = true; }
        // K1414 part 2 (24C): a moved pulse/telegraph declaration re-bakes at once; live pulses
        // (their clocks) and a riding telegraph end redraw every frame, as today's paint tick does
        const dk = dynKey({ paintPulses: r.paintState.paintPulses, paintTele: r.paintState.paintTele, teleGap: r.paintState.rimGap() });
        if (dk !== dynKeyV) { dynKeyV = dk; dynShow(dynSnap()); dirty = true; }
        if (!rtCur) rtShow(rtSnap());
        const rk = routeDeclKey(routeSrc(r));
        if (rk !== rtKey) { rtKey = rk; rtShow(rtSnap()); dirty = true; }
        // K1649 s1: the clocks alone no longer set dirty: a frame drawn only for them redraws the pulses' region
        pulsing = r.paintState.paintPulses.length > 0;
        const atU = dynTeleAtU();
        if (atU !== teleAtU) { teleAtU = atU; dirty = true; }
        const rmk = rimKey(rimSrc(r));
        if (rmk !== rimKeyV) { rimKeyV = rmk; dirty = true; }
        const gap = lookGap(r);
        const fade = lookFade(r);
        // K1458: the gap window's bake reads margin and fade (its windows and clearance scales),
        // so a slider move re-bakes it at once; a sleeping knot installs no build to do it
        if (gap !== lkGap || fade !== lkFadeV) { lkGap = gap; lkFadeV = fade; gwShow(gwSnap()); mkU = mkSnap(); dirty = true; }
        // K1688: the gap look (gapLook param)
        const gs = r.gapLook ? GAP_SHADOW : 0;
        if (pass.gapShadow !== gs) { pass.gapShadow = gs; dirty = true; }
        // K1395 (24D): the look draws over the reveal form while the reveal runs, shaded by the
        // FX baked above (fxShow per revealing frame); gfLookDraws holds it off only for an A/B's
        // look: false. (K1404 held the look off here: its border interior was clear, so the ribbons
        // vanished at fabric scales; the FX interior fills it now, LOOK_COMP_FS's uRvFx.)
        if (!gfLookDraws(o.look, rvDrawn)) {
          if (pass.looking) { pass.setLook(null); dirty = true; }
        } else {
          const up = pass.lkPMs;
          // K1713: today's junction cuts take the border look's pulse highlight at rest as well (gf_look.ts
          // lkPulseHi). Outside the reveal nothing else reads the cut margins, so they re-bake only while a pulse
          // is lit and the look layout moved since their bake. A bake rebuilds the hidden fans (jnEntries, ~7 ms
          // a desktop build), so while the layout keeps moving it takes at most FX_JC_DUTY of the wall clock;
          // once the layout holds still for FX_JC_STILL_MS it re-bakes at once.
          if (lkPVer !== lkSeen) { lkSeen = lkPVer; lkMovedAt = performance.now(); }
          const jk = (r as unknown as { threadLook: number }).threadLook === 1 && pulsing ? lkPVer : -1;
          if (rvDrawn) { fxShow(fxSnap()); fxJcKey = -2; }
          else if (jk >= 0 && jk !== fxJcKey) {
            const now = performance.now();
            if (now - lkMovedAt >= FX_JC_STILL_MS || now - fxJcAt >= fxJcMs / FX_JC_DUTY) {
              fxShow(fxSnap());
              fxJcAt = performance.now();
              fxJcMs = fxJcAt - now;
              fxJcKey = jk;
              dirty = true;
            }
          }
          pass.setLook(lkTab, gap, lkP, lkPVer, ptP, ptVer, fade, dynP, dynVer, teleAtU, fxP, fxVer, rvDrawn, rimUniforms(rimSrc(r)), gwP, gwVer, rtCur, rtVer, mkU);
          if (pass.lkPMs !== up) stats.lkUpMs.push(pass.lkPMs);
        }
      } else if (lkGap >= 0) {
        pass.setLook(null);
        lkGap = -1;
        lkFadeV = -1;
        ptKey = -1;
        dynKeyV = -1;
        rtKey = -1;
        rimKeyV = -1;
        dirty = true;
      }
      if (compilePoll()) return;
      // K1456 S22: the frame a full set can replace the quick tier draws, at rest too (`qhold`, read each frame,
      // keeps the quick tier: a probe shoots it, then clears it and shoots the full look of the same state)
      if (pass.quick) pass.quickHold = !!opts().qhold;
      if (pass.swapDue) dirty = true;
      if (!switched) {
        // K1472 s3: never in the middle of a reveal. A warm visit's programs are ready about 1.7 s
        // into the reveal (its ink already on screen), a cold one's long after it; a takeover there
        // jumped 38-49k px, against 2.9k (the rest look) at the reveal's end. So today's renderer
        // draws the whole first reveal on every visit and gf takes over once it ends, FX tail included
        // (r.fxLive: today's burn pieces linger FX_TAIL past the reveal clock's end, which gf does not
        // draw; a switch at the clock's end dropped them at once).
        noteWait();
        // K1732 s1: unless the page held the maze back for gf (gf_status.ts THE HOLD): today's renderer then
        // drew nothing, and gf takes the reveal from its start.
        if ((rvDrawn || r.fxLive) && !opts().midReveal && !gfTakesReveal()) { requestFrame(); return; }
        if (!canDraw()) return; // today's renderer is still on screen
        attach();
        switched = true;
        stats.switchedMs = performance.now();
        setGfStatus({ phase: "on" });
        dirty = true;
      }
      const key = `${cam.a},${cam.d},${cam.e},${cam.f},${cam.w},${cam.h}`;
      if (key !== drawnKey) dirty = true;
      if (flowSet(r)) dirty = true;
      pass.poll();
      if (!dirty && !pulsing) return;
      target.resize(cam.w, cam.h);
      // world x = (fragX - e) / a; world y = (H - fragY - f) / d
      map = [1 / cam.a, -cam.e / cam.a, -1 / cam.d, (cam.h - cam.f) / cam.d];
      rect = pass.gridRect(map, cam.w, cam.h, pass.flow[0]);
      // K1649 s1: a frame drawn only for the pulses' clocks redraws their region over the kept target, while
      // the installed tables hold today's samples (no build in flight, none skipped); else the whole rect
      const clip = !dirty && flights.size === 0 && !o.freeze && (chanOn || builtCount === count) ? pulseRegion() : null;
      const t0 = performance.now();
      if (!pass.draw(target, map, rect, true, clip)) { dirty = true; requestFrame(); return; }
      stats.cpuPassMs.push(performance.now() - t0);
      if (rvDrawn) { stats.rvPasses++; stats.rvLast = performance.now(); }
      const drew = pass.region && clip ? clip : rect;
      if (clip) { if (pass.region) stats.regionPasses++; else stats.regionMisses++; }
      stats.px.push(Math.max(0, drew[2] - drew[0]) * Math.max(0, drew[3] - drew[1]));
      stats.passes++;
      drawnKey = key;
      dirty = false;
    } catch (e) {
      ctx.app.renderer.resetState();
      fallback(`failed (${e instanceof Error ? e.message : String(e)})`, true);
      return;
    } finally {
      // K1472 s2: every exit, the early returns included. The frame's table uploads (setLook, setReveal,
      // install) bind gf's textures on Pixi's units behind its back; before the switch the early return
      // above ("today's renderer is still on screen") skipped this reset, so today's paint shader sampled
      // gf's tables on the units Pixi believed it had bound (no reveal ink, a grey start marker).
      ctx.app.renderer.resetState();
    }
  };

  const after = (): void => {
    // K1456: composites have presented since the switch.
    if (hidePending && stats.composites > compositesAtSwitch + 1) {
      hidePending = false;
      presentedAt = performance.now();
      markGfPresented(); // K1732 s1: the hold's loader may go now
      // K1805 s8: WebGPU's first picture (a slow one is remembered); a loss episode ends with gf drawing again
      if (wg) {
        wgDrew = true;
        gfWgPictured(presentedAt - wg.stats.startAt); // K1805 s11c: WebGPU's own time, not the navigation's
      }
      if (wgLossOpen) {
        wgLossOpen = false;
        ctx.app.canvas.dispatchEvent(new Event(GPU_RESTORED_EVENT));
      }
    }
  };

  // K1369 s2: true when this frame's gf work can neither install a build nor
  // start one (worker builds at depth, none waiting): the ribbon's CPU update
  // would feed nothing gf draws, so frame_loop.ts skips it (main's frame then
  // leaves the big core to the physics worker). Asked once per awake frame.
  const busy = (): boolean => {
    // K1456: before the switch today's renderer is what draws, so its update always runs.
    if (!switched) return false;
    // K1369 s4: with the channel open the gf worker samples; main never
    // runs the ribbon update (a pick or pluck still refreshes it).
    if (chanOn && !off) {
      stats.gated++;
      return true;
    }
    if (off || !worker || !ready || !T || pending || force || opts().gate === false) return false;
    if (flights.size < depth()) return false;
    stats.gated++;
    return true;
  };

  // Probe: the candidates per pixel at the current frame (the probe variant
  // over the same rect, read back): segments and corners, mean and p95 over
  // the pixels the grid covers, and those with any segment.
  const counts = (): Record<string, number> | null => {
    const g = gl();
    if (!g || !T || !target) return null;
    const pp = new GfPass(g, true, undefined, undefined, false, { home: pass?.home, kRetry: pass?.kRetry });
    pp.homeFade = pass?.homeFade ?? 0;
    const tg = new GfTarget(g, 3, true);
    try {
      pp.upload(T, TK ?? undefined);
      tg.resize(target.w, target.h);
      pp.draw(tg, map, rect, false);
      const w = tg.w; const h = tg.h;
      const a1 = new Float32Array(w * h * 4); const a2 = new Float32Array(w * h * 4);
      tg.read(1, a1); tg.read(2, a2);
      const segs: number[] = []; const ks: number[] = [];
      for (let y = rect[1]; y < rect[3]; y++)
        for (let x = rect[0]; x < rect[2]; x++) {
          const i = 4 * (y * w + x);
          segs.push(a1[i + 3]); ks.push(a2[i]);
        }
      const st = (v: number[]): [number, number] => {
        if (!v.length) return [0, 0];
        const m = v.reduce((s, x) => s + x, 0) / v.length;
        const srt = Float64Array.from(v).sort();
        return [m, srt[Math.min(srt.length - 1, Math.floor(0.95 * srt.length))]];
      };
      const [sm, s95] = st(segs); const [km, k95] = st(ks);
      // Over the pixels with any candidate segment (stage 1's floor counted pixels within reach).
      const live = segs.filter((x) => x > 0);
      const [lm, l95] = st(live);
      return { px: segs.length, segMean: sm, segP95: s95, kMean: km, kP95: k95, livePx: live.length, liveMean: lm, liveP95: l95 };
    } finally {
      pp.dispose();
      tg.dispose();
      ctx.app.renderer.resetState();
    }
  };

  // K1649 s1 probe: the kept target against today's state drawn whole into a spare target by the same pass (same
  // tables, uniforms and clocks): the pixels that differ, all and inside rect, and whether the last frame's draw
  // was a region one. The spare draw resets the pass's signature, so the next frame draws whole.
  const regionCheck = (): { diff: number; diffRect: number; px: number; region: boolean; regionPasses: number; regionMisses: number } | null => {
    const g = gl();
    if (!g || !pass || !T || !target || !target.uint) return null;
    const region = pass.region;
    const tg = new GfTarget(g, 1, false, true);
    try {
      tg.resize(target.w, target.h);
      if (!pass.draw(tg, map, rect, false)) return null;
      const w = target.w; const h = target.h;
      const read = (t: GfTarget): Uint32Array => {
        const out = new Uint32Array(w * h * 4);
        g.bindFramebuffer(g.READ_FRAMEBUFFER, t.fbo);
        g.readBuffer(g.COLOR_ATTACHMENT0);
        g.readPixels(0, 0, w, h, g.RGBA_INTEGER, g.UNSIGNED_INT, out);
        return out;
      };
      const a = read(target); const b = read(tg);
      let diff = 0; let diffRect = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = 4 * (y * w + x);
          if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue;
          diff++;
          if (x >= rect[0] && x < rect[2] && y >= rect[1] && y < rect[3]) diffRect++;
        }
      return { diff, diffRect, px: w * h, region, regionPasses: stats.regionPasses, regionMisses: stats.regionMisses };
    } finally {
      tg.dispose();
      ctx.app.renderer.resetState();
    }
  };

  const dispose = (): void => {
    setGfGpuBusy(null);
    release();
    applyCap(0);
    off = true;
    if (worker) dropWorker("disposed");
    lossCanvas.removeEventListener("webglcontextlost", onGlLost);
    const G = globalThis as unknown as Record<string, unknown>;
    if (G.__knotGf === api) delete G.__knotGf;
  };

  const api = {
    stats,
    get gpuMs() { return pass?.gpuMs ?? []; },
    get emptyMs() { return pass?.emptyMs ?? []; },
    get timed() { return !!pass?.timed; },
    get disjoint() { return pass?.disjoint ?? 0; },
    get rect() { return rect; },
    /** K1456 S18: the route the programs read Ch, KC and K by, the block's length and its use (vec4s). */
    get ubo() { return pass?.uboRoute ?? null; },
    /** K1439: whether the pass draws home membership (`gfh=1`) and the fade it last fed uHomeZ. */
    get home() { return { on: !!pass?.home, fade: pass?.homeFade ?? null }; },
    /** K1369 s4: the tables the pass holds (a probe compares them). */
    get tables() { return T; },
    /** K1643 s6: the gap windows the pass holds (V's first 4 * texels floats are the table; a probe compares them). */
    get gw() { return gwP ? { V: gwP, gi: gwInh[0], texels: gwInh[1], nPos: gwTab?.nPos ?? 0 } : null; },
    counts,
    regionCheck,
    /** K1649 s1: the pulses' region clip a pulse-only frame would draw now (null = whole), and the shown dyn box. */
    get pulseClip() { return { clip: pulseRegion(), box: dynBox, reach: reachV }; },
    /** K1764: each program the pass issued and each composite, with when it finished and how long main held (probes). */
    get compileLog() { return { pass: pass?.compileLog ?? [], comp: comp?.compileLog ?? [], ...(pass?.programCount ?? { total: 0, ready: 0 }), pending: pass?.pendingCompile() ?? false, noKhr: pass?.noKhr ?? null, presentedAt, rv: rvDrawn,
      quick: { ...(pass?.quickAt ?? { ready: -1, shown: -1, full: -1 }), on: !!pass?.quick, linkMs: stats.quickLinkMs, warm: stats.quickWarm } }; },
    redraw() { dirty = true; requestFrame(); },
    /** c1: when true (or `__knotGfOpts.verify`), every build is also made
     * the old way and compared. */
    verify: false,
    /** c1: build again from the current state (in the worker when ready). */
    rebuild() { force = true; requestFrame(); },
  };
  (globalThis as unknown as Record<string, unknown>).__knotGf = api;

  // K1738: the compile worker's first links start with the app, made at page load under the loader, not with the
  // first frame that has samples: that frame waits for the load to end (today's renderer's warm-up wave 1 and the
  // hidden settle, 9-10 s on a cold profile, every second of it on the cold first picture's path). The route that
  // frame takes is known now, from the options and the appear sequence (lifecycle.ts startAppearance: a reveal
  // unless "instant"), so the worker's first order is too; the frames post the app's own order from then on, as
  // before (postCompileOrder). With the loss guard off the pass waits for the first frame, which falls back.
  // K1803: gfPrestart's pass and worker are adopted here when they are the ones this would make; else dropped.
  const startEarly = (): void => {
    const instant = ctx.params.appearSequence === "instant";
    if (off || pass || opts().early === false) { takePre(null, instant); return; }
    const g = gl();
    if (!g || gfLossGuard().off) { takePre(null, instant); return; }
    const early = takePre(g, instant);
    let p: GfPass;
    try {
      p = makePass(g, instant, early?.pass);
    } catch {
      dropPass(); // the first frame makes it again and meets the same error there (its catch falls back)
      return;
    }
    const look = opts().look !== false && p.lookable;
    const reveal = p.revealable && opts().reveal !== false && !instant;
    startCompileWorker([look, reveal], early);
  };
  startEarly();
  return { frame, after, dispose, busy };
}

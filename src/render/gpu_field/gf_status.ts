// K1725 s1: what the page says about gf, readable and screenshottable without DevTools (a phone's in-app
// browser has none). One short line in the panel under the build line and in the bottom-left stamp:
// "New renderer: compiling, 42 s (3/5 programs)" while the hold's loader is up, "New renderer off: <why> ·
// <GL renderer>" once gf gave up (K1745: the failure card shows then), "New renderer: on" once it draws.
// The line exists from gfStatusStart, which frame_loop calls at boot on every page since the K1745 flip.
//
// Writers: app/frame_loop.ts (start, the module's load, a failed load or try) and gf_app.ts (each frame
// before the switch, the switch). Readers: app/stamp.ts (gfStatusLine) and the panel note (frame_loop
// subscribes; a 1 s tick while gf is not drawing keeps the seconds moving). K1805 s8: with a `gfb` key the line
// ends in the backend and, on WebGL, why (gf_backend.ts: "· WebGPU", "· WebGL (WebGPU fell back: ...)").
//
// `gfx=<fault>` (a debug flag, no param; read once at load by frame_loop) forces a path so each outcome
// can be checked: compile, compile1, nogl2, lost, worker, load, load1, hang (see gfFault).

export type GfPhase = "loading" | "compiling" | "waiting" | "on" | "off";

export interface GfStatus {
  phase: GfPhase;
  // performance.now() when the current not-drawing stretch began (the start, or the last leave of "on")
  since: number;
  // "off": the fallback(why) text
  why: string;
  // "off": the WebGL renderer string, "" when none could be read
  gpu: string;
  // "compiling": gf's programs ready / issued (gf_pass compileInfo)
  ready: number;
  issued: number;
}

export interface GfStatusUpdate {
  phase: GfPhase;
  why?: string;
  gpu?: string;
  ready?: number;
  issued?: number;
}

/** The faults `gfx=` can force (K1725 s1 step 2). K1745: `compile1` and `load1` fail the first try only, so
 * the retry that follows can be seen to land. */
export type GfFault = "compile" | "compile1" | "nogl2" | "lost" | "worker" | "load" | "load1" | "hang" | "nokhr";
// K1764: `nokhr` runs the compile queue as on a context without KHR_parallel_shader_compile (gf_app.ts makePass)
const FAULTS: readonly GfFault[] = ["compile", "compile1", "nogl2", "lost", "worker", "load", "load1", "hang", "nokhr"];
const faultsUsed = new Set<string>();

/** True when this try of `what` fails by `gfx=`: always under `gfx=<what>`, the first time under `gfx=<what>1`. */
export function gfFaultHits(what: "compile" | "load"): boolean {
  const f = gfFault();
  if (f === what) return true;
  if (f !== `${what}1` || faultsUsed.has(what)) return false;
  faultsUsed.add(what);
  return true;
}

/** The `gfx` value of a query string, when it names a fault (K1456 S22: the first fault of a comma list). */
export function parseGfFault(search: string): GfFault | null {
  const v = (new URLSearchParams(search).get("gfx") ?? "").split(",").find((x) => (FAULTS as readonly string[]).includes(x));
  return (v as GfFault | undefined) ?? null;
}

/** The render flags gf's pass reads, from the page's query (frame_loop.ts at boot; K1803: main.ts before
 *  gfPrestart, from the same query, ahead of the link rewrite). */
export function gfBootGlobals(search: string): void {
  const q = new URLSearchParams(search);
  // K1439: home membership (K1438; gf_glsl.ts homeForm), its fade following the fadeLength slider live. The
  // `gfh=1` link flag's look, the only one since the K1745 flip (Levi 2026-12-09, on its borders: "Fine"); the
  // pre-K1438 off path in gf_glsl/gf_look is left for its own deletion.
  (globalThis as { __knotGfHome?: boolean }).__knotGfHome = true;
  // K1482 s23: the gated second corner try (tables.ts GF_KRETRY, gf_glsl.ts retryForm) rounds the corners
  // the first try leaves sharp. On by default (K1524, Levi 2026-11-19: "take the rounding"); `gfk=0` turns it off.
  if (q.get("gfk") !== "0") (globalThis as { __knotGfKRetry?: boolean }).__knotGfKRetry = true;
  // K1725 s1: the panel (under the build line) and the stamp say whether gf draws and, when not, why
  // (gf_status.ts); `gfx=<fault>` forces a path for checking it.
  (globalThis as { __knotGfFault?: GfFault | null }).__knotGfFault = parseGfFault(search);
  // K1805 s8: the backend (`gfb=`) is no longer set here: this runs twice (main.ts, then frame_loop after the link
  // rewrite dropped the key), and the choice is made once, at boot (gf_backend.ts gfStartBackend, from main.ts).
}

/** K1805: gf's backend, as gf_backend.ts decided it ("gl" until it did, and after a fallback). */
export function gfBackend(): "gl" | "wgpu" {
  return (globalThis as { __knotGfBackend?: string }).__knotGfBackend === "wgpu" ? "wgpu" : "gl";
}

/** The fault the page was loaded with (frame_loop sets it at boot), or null. */
export function gfFault(): GfFault | null {
  return (globalThis as { __knotGfFault?: GfFault | null }).__knotGfFault ?? null;
}

/** K1456 S22: `gfx=quick`, alone or beside a fault (`gfx=quick,nokhr`): the quick first tier (gf_quick.ts). */
export function parseGfQuick(search: string): boolean {
  return (new URLSearchParams(search).get("gfx") ?? "").split(",").includes("quick");
}

// K1456 S22: the query as the page loaded it: main.ts's link rewrite drops `gfx` from a daily's link (`?daily=1`)
// before gf's pass is made, and this module loads before main.ts runs
const BOOT_SEARCH = typeof location !== "undefined" ? location.search : "";

/** K1456 S22: the page's `gfx=quick`, from the query it loaded with. */
export function gfQuick(): boolean {
  return parseGfQuick(BOOT_SEARCH);
}

// The reason's display cap: a shader info log can run to pages.
export const GF_WHY_MAX = 220;

/** The line for a status at `now` (performance.now()); "" when gf was not asked for. */
export function formatGfStatus(s: GfStatus | null, now: number): string {
  if (!s) return "";
  const sec = `${Math.max(0, Math.floor((now - s.since) / 1000))} s`;
  switch (s.phase) {
    case "loading":
      return `New renderer: loading, ${sec}`;
    case "compiling":
      return `New renderer: compiling, ${sec}` + (s.issued > 0 ? ` (${s.ready}/${s.issued} programs)` : "");
    case "waiting":
      return `New renderer: ready, waiting for the reveal to end, ${sec}`;
    case "on":
      return "New renderer: on";
    case "off": {
      let why = s.why.replace(/\s+/g, " ").trim() || "unknown";
      if (why.length > GF_WHY_MAX) why = `${why.slice(0, GF_WHY_MAX - 1)}…`;
      return `New renderer off: ${why}` + (s.gpu ? ` · ${s.gpu}` : "");
    }
  }
}

/** The next status after `u` at `now`: the stretch's start is kept until gf draws or gives up, and restarts after. */
export function nextGfStatus(prev: GfStatus | null, u: GfStatusUpdate, now: number): GfStatus {
  const since = !prev || prev.phase === "on" || prev.phase === "off" ? now : prev.since;
  return {
    phase: u.phase,
    since,
    why: u.why ?? "",
    gpu: u.gpu ?? "",
    ready: u.ready ?? 0,
    issued: u.issued ?? 0,
  };
}

// The page's one status (null: rp=gf was not asked for), its listeners and its tick.
let cur: GfStatus | null = null;
let lastLine = "";
const listeners: ((line: string) => void)[] = [];
let tick: ReturnType<typeof setInterval> | null = null;
const nowMs = (): number => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** K1805 s8: the backend's note (gf_backend.ts: "WebGPU", "WebGL (<why>)"; "" without a `gfb` key, so the line
 *  is today's), after the line. */
export function withBackendNote(line: string, note: string): string {
  return line && note ? `${line} · ${note}` : line;
}
const backendNote = (): string => (globalThis as { __knotGfBackendNote?: string }).__knotGfBackendNote ?? "";

const notify = (force: boolean): void => {
  const line = withBackendNote(formatGfStatus(cur, nowMs()), backendNote());
  if (!force && line === lastLine) return;
  lastLine = line;
  for (const f of listeners) f(line);
};

const syncTick = (): void => {
  const counting = !!cur && cur.phase !== "on" && cur.phase !== "off";
  if (counting && tick === null) tick = setInterval(() => notify(false), 1000);
  else if (!counting && tick !== null) {
    clearInterval(tick);
    tick = null;
  }
};

// K1732 s1: THE HOLD. The page shows no maze until gf can draw (Levi, 2026-12-08, on today's renderer drawing
// the maze while gf compiled: "It should not do that!"). The lifecycle keeps the loader up and the scene
// hidden, steps nothing and leaves the reveal's clock at 0 (app/lifecycle.ts showOrHold) while gfHolding();
// gf then takes the screen over at the reveal's start (gf_app.ts reads gfTakesReveal), and the loader stays
// over it until gf's first composites have presented (gfAwaitsPresent; gf_app's after() calls
// markGfPresented). K1745 (the flip, 2026-12-09): gf is the only renderer, so there is no way out of the hold
// to today's renderer ("Delete now--the old is worse than [showing] nothing at all"): gf giving up ("off",
// after its one retry: app/frame_loop.ts) keeps the loader up with the failure card (ui/gf_hold_note.ts),
// and an "off" after the maze has shown brings the loader and the card back.
let presented = false;

/** True while the page holds the maze back for gf: gf loading, compiling, or given up (the card). */
export function gfHolding(): boolean {
  if (!cur) return false;
  return cur.phase === "loading" || cur.phase === "compiling" || cur.phase === "off";
}

/** True once gf gave up for good: the failure card shows. */
export function gfFailed(): boolean {
  return cur?.phase === "off";
}

/** True while gf can draw (or draws) but its first composites have not presented: the loader stays up. */
export function gfAwaitsPresent(): boolean {
  if (!cur || presented) return false;
  return cur.phase === "waiting" || cur.phase === "on";
}

/** gf_app: the switch's first composites presented. */
export function markGfPresented(): void {
  presented = true;
}

// K1777 s1: without KHR_parallel_shader_compile a GPU may compile a program at its first draw (the Pixel: K1764), on
// the GPU process's main thread, and the page's next status read (Pixi's first link of a program, a readback) waits
// for it. gf_app.ts registers gf's fence on the frame a program first drew (GfPass.gpuBusy, a read that never waits);
// while it is pending frame_loop.ts draws nothing and runs no compile, so the page keeps its frames (and the loader
// its spin) until the GPU is free. Null (never busy) with the extension, before gf starts and after it ends.
let gpuBusyProbe: (() => boolean) | null = null;
/** gf_app: the probe that says a first draw's compile is still running on the GPU (null: none). */
export function setGfGpuBusy(f: (() => boolean) | null): void {
  gpuBusyProbe = f;
}
/** True while a program gf drew for the first time may still be compiling (no-KHR contexts only). */
export function gfGpuBusy(): boolean {
  return gpuBusyProbe !== null && gpuBusyProbe();
}

/** True when gf takes the screen over at the reveal's start (the hold kept the reveal's clock at 0). */
export function gfTakesReveal(): boolean {
  return cur !== null;
}

/** True once gf's first composites have presented (markGfPresented). */
export function gfPresented(): boolean {
  return presented;
}

// K1456 S12 held today's ribbon-only programs back on Direct3D until gf presented. K1745: today's ribbons never
// draw, so main.ts leaves them out of the warm-up altogether (shader_warmup.ts `skip`), on every GPU: the base
// fills' section shader and the fans' junction field, with their explore and root variants (root children 0
// and 1, hidden from construction: app/scene.ts), and the arm strips only the fans read (K1745 b). Should
// anything still draw one, Pixi links it on first use (the dev build's link check names it).
/** The programs only today's ribbon layers draw, by registry name. */
export function gfRibbonOnlyProgram(name: string): boolean {
  return /^(section-rgb|junction-field|arm-strip)(-|$)/.test(name);
}

// K1725 s1: the GPU's name for the status line: the unmasked renderer where the browser gives it (Chrome's RENDERER
// reads "WebKit WebGL" everywhere), "WebGL1: ..." on a WebGL1 context, "" with none or a lost one.
export function gfGpuName(g: unknown): string {
  try {
    if (typeof WebGLRenderingContext === "undefined") return "";
    const gl1 = g instanceof WebGLRenderingContext;
    const gl2 = typeof WebGL2RenderingContext !== "undefined" && g instanceof WebGL2RenderingContext;
    if (!gl1 && !gl2) return "";
    const c = g as WebGLRenderingContext;
    const ext = c.getExtension("WEBGL_debug_renderer_info");
    const name = (ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) as unknown;
    if (typeof name !== "string" || !name) return "";
    return gl2 ? name : `WebGL1: ${name}`;
  } catch {
    return "";
  }
}

/** frame_loop at boot (every page since K1745): the line exists from here ("loading"). `listen` hears every
 * change of the line. */
export function gfStatusStart(listen?: (line: string) => void): void {
  if (listen) listeners.push(listen);
  if (!cur) cur = nextGfStatus(null, { phase: "loading" }, nowMs());
  syncTick();
  notify(true);
}

/** A writer's update; ignored until gfStatusStart. */
export function setGfStatus(u: GfStatusUpdate): void {
  if (!cur) return;
  if (u.phase === cur.phase && u.phase !== "compiling") return;
  if (u.phase === "compiling" && cur.phase === "compiling" && u.ready === cur.ready && u.issued === cur.issued) return;
  cur = nextGfStatus(cur, u, nowMs());
  syncTick();
  notify(false);
}

/** The current status (probes, tests). */
export function gfStatus(): GfStatus | null {
  return cur;
}

/** The current line, "" before gfStatusStart. */
export function gfStatusLine(): string {
  return withBackendNote(formatGfStatus(cur, nowMs()), backendNote());
}

/** Tests: back to no line, no listeners, no tick. */
export function resetGfStatus(): void {
  cur = null;
  lastLine = "";
  presented = false;
  faultsUsed.clear();
  listeners.length = 0;
  if (tick !== null) clearInterval(tick);
  tick = null;
}

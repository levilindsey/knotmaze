// K1725 s1: what the page says about `rp=gf`, readable and screenshottable without DevTools (a phone's
// in-app browser has none). One short line in the panel under the build line and in the bottom-left
// stamp: "New renderer: compiling, 42 s (3/5 programs)" while today's renderer still draws,
// "New renderer off: <fallback(why)> · <GL renderer>" once gf gave up, "New renderer: on" once it draws.
// Nothing at all when the link did not ask for gf: the line exists only after gfStatusStart.
//
// Writers: app/frame_loop.ts (start, the module's load and a failed load) and gf_app.ts (each frame
// before the switch, the switch, fallback). Readers: app/stamp.ts (gfStatusLine) and the panel note
// (frame_loop subscribes; a 1 s tick while gf is not drawing keeps the seconds moving).
//
// `gfx=<fault>` (a debug flag, no param; read once at load by frame_loop) forces a path so each line
// can be checked: compile, nogl2, lost, worker, load, hang (see gfFault).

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

/** The faults `gfx=` can force (K1725 s1 step 2). */
export type GfFault = "compile" | "nogl2" | "lost" | "worker" | "load" | "hang";
const FAULTS: readonly GfFault[] = ["compile", "nogl2", "lost", "worker", "load", "hang"];

/** The `gfx` value of a query string, when it names a fault. */
export function parseGfFault(search: string): GfFault | null {
  const v = new URLSearchParams(search).get("gfx");
  return (FAULTS as readonly string[]).includes(v ?? "") ? (v as GfFault) : null;
}

/** The fault the page was loaded with (frame_loop sets it under rp=gf), or null. */
export function gfFault(): GfFault | null {
  return (globalThis as { __knotGfFault?: GfFault | null }).__knotGfFault ?? null;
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

const notify = (force: boolean): void => {
  const line = formatGfStatus(cur, nowMs());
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

// K1732 s1: THE HOLD. Under rp=gf the page shows no maze until gf can draw (Levi, 2026-12-08, on today's
// renderer drawing the maze while gf compiled: "It should not do that!"). The lifecycle keeps the loader up
// and the scene hidden, steps nothing and leaves the reveal's clock at 0 (app/lifecycle.ts holdForGf) while
// gfHolding(); gf then takes the screen over at the reveal's start (gf_app.ts reads gfTakesReveal), and the
// loader stays over it until gf's first composites have presented and today's ribbons are hidden
// (gfAwaitsPresent; gf_app's after() calls markGfPresented). The viewer can drop the hold for the page load
// (the loader's "Show it with the old renderer", ui/gf_hold_note.ts), and gf giving up ("off") drops it by
// itself. Without rp=gf (no gfStatusStart) nothing holds.
let holdDropped = false;
let presented = false;

/** True while the page holds the maze back for gf: rp=gf, not dropped, gf still loading or compiling. */
export function gfHolding(): boolean {
  if (holdDropped || !cur) return false;
  return cur.phase === "loading" || cur.phase === "compiling";
}

/** True while gf can draw (or draws) but its first composites have not presented: the loader stays up. */
export function gfAwaitsPresent(): boolean {
  if (holdDropped || !cur || presented) return false;
  return cur.phase === "waiting" || cur.phase === "on";
}

/** gf_app: the switch's first composites presented and today's ribbons are hidden. */
export function markGfPresented(): void {
  presented = true;
}

/** True when gf takes the screen over at the reveal's start (the hold kept today's renderer off it). */
export function gfTakesReveal(): boolean {
  return !holdDropped && cur !== null;
}

/** The viewer's "Show it with the old renderer": today's renderer draws until gf is ready (as before K1732). */
export function dropGfHold(): void {
  if (holdDropped) return;
  holdDropped = true;
  notify(true);
}

/** True once the hold was dropped for this page load. */
export function gfHoldDropped(): boolean {
  return holdDropped;
}

/** True once gf's first composites have presented (markGfPresented). */
export function gfPresented(): boolean {
  return presented;
}

// K1456 S12: TODAY'S RIBBON PROGRAMS WAIT FOR GF. Under the hold on Direct3D, the warm-up's wave 1 leaves out
// the programs only today's ribbon layers draw (the base fills' section shader and the fans' junction field,
// with their explore and root variants; root children 0 and 1, which gf hides), so their FXC compiles stop
// competing with gf's first programs for the GPU process. The arm strips stay in wave 1: ArmStripSystem
// renders them into a texture outside those layers. The group links once gfReleasesRibbons(); after a dropped
// hold or a fallback the lifecycle's show waits for it (warmup.deferDone), so today's renderer never draws
// them cold. Off Direct3D, or without rp=gf, wave 1 is as before. `__knotGfOpts.rdefer` forces it either way.
let ribbonsDeferred = false;

/** The programs the deferral holds back, by registry name. */
export function gfRibbonOnlyProgram(name: string): boolean {
  return /^(section-rgb|junction-field)(-|$)/.test(name);
}

/** main.ts: whether this rp=gf page defers today's ribbon programs (Direct3D, or `__knotGfOpts.rdefer`). */
export function gfDefersRibbons(gl: unknown): boolean {
  const o = (globalThis as { __knotGfOpts?: { rdefer?: boolean } }).__knotGfOpts;
  ribbonsDeferred = o?.rdefer ?? /Direct3D/.test(gfGpuName(gl));
  return ribbonsDeferred;
}

/** True when the warm-up holds today's ribbon programs back (gf_app keeps them hidden at a held switch). */
export function gfRibbonsDeferred(): boolean {
  return ribbonsDeferred;
}

/** The held ribbon programs may link: gf presented, the hold dropped, or gf gave up (or never started). */
export function gfReleasesRibbons(): boolean {
  return presented || holdDropped || cur === null || cur.phase === "off";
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

/** rp=gf was asked for: the line exists from here ("loading"). `listen` hears every change of the line. */
export function gfStatusStart(listen?: (line: string) => void): void {
  if (listen) listeners.push(listen);
  if (!cur) cur = nextGfStatus(null, { phase: "loading" }, nowMs());
  syncTick();
  notify(true);
}

/** A writer's update; ignored until gfStatusStart (no line without rp=gf). */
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

/** The current line, "" without rp=gf. */
export function gfStatusLine(): string {
  return formatGfStatus(cur, nowMs());
}

/** Tests: back to no line, no listeners, no tick. */
export function resetGfStatus(): void {
  cur = null;
  lastLine = "";
  holdDropped = false;
  presented = false;
  ribbonsDeferred = false;
  listeners.length = 0;
  if (tick !== null) clearInterval(tick);
  tick = null;
}

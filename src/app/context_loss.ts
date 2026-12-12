// K456: surviving a lost WebGL context (docs/design/K456.md, "Design").
//
// Pixi restores its own resources and every custom data texture after a
// `webglcontextrestored`; what it cannot do is draw while the context is
// gone, refill the background's RenderTexture, or wake the on-demand loop.
// This file holds the parts that are not the frame loop's:
// - ContextLossModel: the pure state (lost, how long it has been lost
//   while visible, when the message is due);
// - installContextLoss: the canvas listeners, wired by main.ts to save the
//   attempt, hide the game clock, suspend the loop and refuse input;
// - createLossCover: the full-screen cover in the page's ink (so the white
//   canvas never shows and no tap reaches the blind game), with a message
//   and a Reload button once the loss has lasted MESSAGE_DELAY_MS.
// With no loss nothing here runs and no element exists, so every pixel
// stays as it is. No automatic reload for a settled page's loss: a GPU
// that keeps failing must not loop the page (K1550's one load-time
// reload below is the single exception, budgeted per tab session).

// Visible lost time before the cover says what happened.
export const MESSAGE_DELAY_MS = 3000;
// K1550: Pixi revives every object that was bound before an early loss,
// but an object whose first compile or upload races the loss stays dead
// for the page's life (27G: the whole fabric overlay, 3 of 41 early
// loads). Only a loss that began while the page was still loading or
// settling can race a first bind, so only that loss is treated as
// load-time (lossDuringLoadOf, the pure part of main.ts's call); a loss
// on a settled page bound everything long ago and Pixi's own restore
// revives it, with no reload and no rebuild.
export function lossDuringLoadOf(elapsedMs: number): boolean {
  return elapsedMs < GF_EARLY_MS;
}

// The reload budget's session key (a tab-session count, like gf's guard:
// the cover's manual Reload must not reset it either).
export const EARLY_RESTORE_RELOAD_KEY = "knotmaze.earlyRestoreReloads";

// K1550's cure, decided in main.ts: after a load-time loss the page
// reloads once, because the poisoned Pixi pipeline cannot be revived in
// place (27K's diags: programs, VAOs, buffers, textures and GL state all
// healthy after the restore, the scene rebuilt twice over, and Pixi
// still draws nothing). The attempt was saved at the loss, so a daily
// resumes where it left off. One reload per tab session: a GPU that
// keeps failing must not loop the page (the cover's Reload stays as the
// manual way out), and a settled page never reloads at all.
export function shouldReloadAfterRestore(
  lossDuringLoad: boolean,
  priorReloads: number
): boolean {
  return lossDuringLoad && priorReloads < 1;
}
// How often a lost page checks whether the message is due.
export const LOSS_POLL_MS = 250;

export class ContextLossModel {
  lost = false;
  losses = 0;
  restores = 0;
  // Lost time while the page was visible, since the current loss began.
  visibleMs = 0;
  showMessage = false;
  private last = 0;
  private hidden = false;

  // A loss began at `now`. False when one is already in progress.
  lose(now: number, hidden: boolean): boolean {
    if (this.lost) return false;
    this.lost = true;
    this.losses++;
    this.visibleMs = 0;
    this.showMessage = false;
    this.last = now;
    this.hidden = hidden;
    return true;
  }

  // Counts the time since the last call (visible time only: a hidden
  // page's loss is nobody's frozen screen). True once, when the message
  // becomes due.
  tick(now: number, hidden: boolean): boolean {
    if (!this.lost) return false;
    if (!this.hidden) this.visibleMs += Math.max(0, now - this.last);
    this.last = now;
    this.hidden = hidden;
    if (!this.showMessage && this.visibleMs >= MESSAGE_DELAY_MS) {
      this.showMessage = true;
      return true;
    }
    return false;
  }

  // The context came back. False when none was lost.
  restore(): boolean {
    if (!this.lost) return false;
    this.lost = false;
    this.restores++;
    this.showMessage = false;
    this.visibleMs = 0;
    return true;
  }
}

// K1468: rp=gf's guard against a context-loss loop. A GPU process killed
// while gf compiles (or just after: a draw-time shader compile) comes back,
// gf compiles again, and the kill repeats. A loss while gf has programs
// compiling, or before or within GF_EARLY_MS of its first composite, counts;
// at GF_LOSS_LIMIT gf stays off for the tab's session (sessionStorage, so the
// cover's Reload does not start the loop over) and, since K1745 a, the page
// shows the failure card (its Reload clears the count).
export const GF_EARLY_MS = 10000;
export const GF_LOSS_LIMIT = 2;
export const GF_LOSS_KEY = "knotmaze.gfLosses";

export interface GfLossStore {
  read(): string | null;
  write(v: string): void;
}

export class GfLossGuard {
  losses = 0;
  private readonly store: GfLossStore | null;
  constructor(store: GfLossStore | null = null) {
    this.store = store;
    let v = 0;
    try {
      v = Number(store?.read() ?? 0);
    } catch {
      v = 0;
    }
    this.losses = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }

  get off(): boolean {
    return this.losses >= GF_LOSS_LIMIT;
  }

  // A context loss while gf was on. `compiling`: programs still compiling;
  // `drawingMs`: time since gf's first composite, null before it. True when
  // this loss turns gf off.
  lost(compiling: boolean, drawingMs: number | null): boolean {
    if (this.off) return false;
    if (!compiling && drawingMs !== null && drawingMs >= GF_EARLY_MS) return false;
    this.losses++;
    try {
      this.store?.write(String(this.losses));
    } catch {
      // no storage: the count lives as long as the page
    }
    return this.off;
  }
}

// The tab's sessionStorage under `key`, or null where storage is refused.
export function sessionLossStore(key = GF_LOSS_KEY): GfLossStore | null {
  try {
    const s = globalThis.sessionStorage;
    if (!s) return null;
    return { read: () => s.getItem(key), write: (v) => s.setItem(key, v) };
  } catch {
    return null;
  }
}

export interface LossCover {
  show(): void;
  message(): void;
  hide(): void;
}

export interface ContextLossDeps {
  canvas: EventTarget;
  // Runs after the cover is up: save, hide the clock, suspend, drop keys.
  onLost(): void;
  // Runs after Pixi's own restore (its listener was added first).
  onRestored(): void;
  cover: LossCover;
  isHidden(): boolean;
  now(): number;
  setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (id: unknown) => void;
  // K1805 s8: gf's WebGPU device was lost after its first picture (GPU_LOST_EVENT): save, hide the clock, drop
  // keys; no suspend (WebGL is whole and gf recovers on its own) and no reload.
  onGpuLost?(): void;
  // GPU_RESTORED_EVENT: gf drew again, on a new device or on WebGL.
  onGpuRestored?(): void;
}

// K1805 s8: gf_app.ts dispatches these on Pixi's canvas when gf's WebGPU device is lost after its first picture
// (device.lost, an uncaptured error) and when gf has drawn again (on a new device, or on WebGL after a second loss).
// The same cover as a WebGL loss covers the screen meanwhile; it goes when neither is lost.
export const GPU_LOST_EVENT = "knotgpulost";
export const GPU_RESTORED_EVENT = "knotgpurestored";

export interface ContextLossReport {
  lost: boolean;
  losses: number;
  restores: number;
  message: boolean;
  visibleMs: number;
  // K1805 s8: gf's WebGPU device
  gpu: { lost: boolean; losses: number; restores: number };
}

export interface ContextLossHandle {
  readonly lost: boolean;
  report(): ContextLossReport;
  dispose(): void;
}

export function installContextLoss(deps: ContextLossDeps): ContextLossHandle {
  const model = new ContextLossModel();
  const gpu = new ContextLossModel(); // K1805 s8
  const every =
    deps.setInterval ??
    ((fn: () => void, ms: number): unknown => globalThis.setInterval(fn, ms));
  const stop =
    deps.clearInterval ??
    ((id: unknown): void =>
      globalThis.clearInterval(id as ReturnType<typeof setInterval>));
  let timer: unknown = null;
  const clearTimer = (): void => {
    if (timer !== null) {
      stop(timer);
      timer = null;
    }
  };
  // One poll for both models: the message is due when either loss has lasted MESSAGE_DELAY_MS.
  const poll = (): void => {
    clearTimer();
    timer = every(() => {
      const gl = model.tick(deps.now(), deps.isHidden());
      const wg = gpu.tick(deps.now(), deps.isHidden());
      if (gl || wg) deps.cover.message();
    }, LOSS_POLL_MS);
  };
  // The cover goes when neither is lost.
  const ended = (): void => {
    if (model.lost || gpu.lost) return;
    clearTimer();
    deps.cover.hide();
  };
  const onLost = (e: Event): void => {
    // Pixi's listener already does this; a restore needs it.
    e.preventDefault();
    if (!model.lose(deps.now(), deps.isHidden())) return;
    deps.cover.show();
    try {
      deps.onLost();
    } catch (err) {
      console.warn("K456: handling the lost WebGL context failed", err);
    }
    poll();
  };
  const onRestored = (): void => {
    if (!model.restore()) return;
    ended();
    try {
      deps.onRestored();
    } catch (err) {
      console.warn("K456: resuming after the WebGL restore failed", err);
    }
  };
  const onGpuLost = (): void => {
    if (!gpu.lose(deps.now(), deps.isHidden())) return;
    deps.cover.show();
    try {
      deps.onGpuLost?.();
    } catch (err) {
      console.warn("K1805: handling the lost WebGPU device failed", err);
    }
    if (timer === null) poll();
  };
  const onGpuRestored = (): void => {
    if (!gpu.restore()) return;
    ended();
    try {
      deps.onGpuRestored?.();
    } catch (err) {
      console.warn("K1805: resuming after the WebGPU device failed", err);
    }
  };
  deps.canvas.addEventListener("webglcontextlost", onLost);
  deps.canvas.addEventListener("webglcontextrestored", onRestored);
  deps.canvas.addEventListener(GPU_LOST_EVENT, onGpuLost);
  deps.canvas.addEventListener(GPU_RESTORED_EVENT, onGpuRestored);
  return {
    get lost() {
      return model.lost;
    },
    report: () => ({
      lost: model.lost,
      losses: model.losses,
      restores: model.restores,
      message: model.showMessage || gpu.showMessage,
      visibleMs: model.visibleMs,
      gpu: { lost: gpu.lost, losses: gpu.losses, restores: gpu.restores },
    }),
    dispose: () => {
      deps.canvas.removeEventListener("webglcontextlost", onLost);
      deps.canvas.removeEventListener("webglcontextrestored", onRestored);
      deps.canvas.removeEventListener(GPU_LOST_EVENT, onGpuLost);
      deps.canvas.removeEventListener(GPU_RESTORED_EVENT, onGpuRestored);
      clearTimer();
    },
  };
}

export const LOSS_COVER_ID = "km-gl-lost";
const SANS = "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";

// The cover: created at the first loss, removed at the restore. Above all
// the chrome (the toast is z-index 60), and it takes every pointer, so the
// blind game gets no taps and the move pad (under it) no fingers. `note`
// is read when the message shows: what a reload keeps ("" for nothing to
// say), since only a daily's attempt in progress is saved (K47).
export function createLossCover(
  doc: Document,
  ink: () => string,
  reload: () => void,
  note: () => string = () => ""
): LossCover {
  let el: HTMLDivElement | null = null;
  let box: HTMLDivElement | null = null;
  return {
    show() {
      if (el) return;
      el = doc.createElement("div");
      el.id = LOSS_COVER_ID;
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.style.cssText =
        "position:fixed;inset:0;z-index:100;display:flex;" +
        "align-items:center;justify-content:center;pointer-events:auto;" +
        "touch-action:none;user-select:none;";
      el.style.background = ink() || "#151b28";
      doc.body.appendChild(el);
    },
    message() {
      if (!el || box) return;
      box = doc.createElement("div");
      box.style.cssText =
        "max-width:320px;margin:0 16px;padding:20px;border-radius:10px;" +
        `background:#1b2233;color:#c8d3e8;font:14px/1.4 ${SANS};` +
        "text-align:center;";
      const head = doc.createElement("div");
      head.textContent = "Graphics paused";
      head.style.cssText = "font-weight:600;font-size:16px;color:#e4ecf8;";
      const text = doc.createElement("div");
      const extra = note();
      text.textContent =
        "The browser lost the graphics context." + (extra ? ` ${extra}` : "");
      text.style.cssText = "margin-top:6px;color:#8ea0c0;";
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = "Reload";
      const coarse =
        typeof matchMedia === "function" &&
        matchMedia("(pointer: coarse)").matches;
      button.style.cssText =
        "margin-top:14px;background:#e7c56f;color:#1b2233;border:0;" +
        `border-radius:7px;min-height:${coarse ? 40 : 32}px;` +
        `padding:0 14px;font:600 13px/1 ${SANS};cursor:pointer;`;
      button.addEventListener("click", () => reload());
      box.append(head, text, button);
      el.appendChild(box);
    },
    hide() {
      el?.remove();
      el = null;
      box = null;
    },
  };
}

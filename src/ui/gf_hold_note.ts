// K1732 s1: the words under the loader while the page holds the maze back for gf (gf_status.ts THE HOLD): how
// long the renderer has been preparing and what to expect. A warm visit (gf ready in about two seconds) shows
// only the trefoil: the note waits GF_NOTE_AFTER_MS. K1745 (the flip, 2026-12-09): gf is the only renderer, so
// the old way out ("Show it with the old renderer") is gone; when gf gives up for good the note becomes the
// failure card: what went wrong, in a line, and a Reload button.

/** The note waits this long into the hold (counted from gf's status start), so a warm visit shows none. */
export const GF_NOTE_AFTER_MS = 3000;

/** The counting line at `sec` whole seconds. */
export function gfHoldText(sec: number): string {
  return `Preparing the renderer, ${Math.max(0, Math.floor(sec))} s. The first visit takes a few minutes; later visits about two seconds.`;
}

/** The failure card's first line. */
export const GF_CARD_TITLE = "This device can't draw the maze.";

/** The failure card's button. */
export const GF_CARD_BUTTON = "Reload";

/** The failure card's second line, from gf's give-up reason (gf_app.ts fallback, frame_loop.ts gfGiveUp). */
export function gfCardWhy(why: string | null | undefined): string {
  const w = why ?? "";
  if (/WebGL ?2|webgl2|no WebGL/i.test(w)) return "Its graphics (WebGL 2) are off or missing.";
  if (/lost|context/i.test(w)) return "The graphics driver stopped responding.";
  if (/compil|link|shader/i.test(w)) return "Its graphics driver could not build the shaders.";
  if (/loading its code/i.test(w)) return "Part of the page failed to load.";
  return "Something went wrong in its graphics.";
}

/** True when the note shows: the page holds, and the hold has lasted GF_NOTE_AFTER_MS. */
export function gfNoteShows(holding: boolean, heldMs: number): boolean {
  return holding && heldMs >= GF_NOTE_AFTER_MS;
}

/** The note's colors over a loader background (a CSS `rgb(...)` / `rgba(...)`): a plate of that color, so the
 * words read where the trefoil swings under them, and light words on a dark loader, dark on a light one. */
export function gfNoteColors(bgCss: string): { plate: string; text: string; accent: string } {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/.exec(bgCss);
  // No color, or a see-through loader (the fallback trefoil has none): the default loader's.
  const [r, g, b] = m && (m[4] === undefined || +m[4] >= 0.5) ? [+m[1], +m[2], +m[3]] : [21, 27, 40];
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140;
  return {
    plate: `rgba(${r},${g},${b},.9)`,
    text: light ? "#2a3040" : "#c9cfdc",
    accent: light ? "#7a5a12" : "#e7c56f",
  };
}

/** The session key of gf's context-loss guard (render/context_loss.ts GfLossGuard); Reload clears it so the
 * reloaded page tries gf again. */
const GF_LOSSES_KEY = "knotmaze.gfLosses";

export interface GfHoldNote {
  /** Each held frame: show (with the seconds) or hide; with `failWhy` set, the failure card. Writes the DOM only
   * on a change. */
  update(show: boolean, heldMs: number, failWhy?: string | null): void;
}

/** The note's element (made at the first show), above the loader. It sits at the bottom of the screen: the
 * boot loader's trefoil keeps its moving head at the center and reaches about half the short side from it
 * (its widest span is 5.47 of the 11 units to the short side), so on a phone held upright the bottom is the
 * free band under it; in a wide window the trefoil can pass under the note, and the plate keeps it readable. */
export function createGfHoldNote(): GfHoldNote {
  let el: HTMLDivElement | null = null;
  let text: HTMLDivElement | null = null;
  let btn: HTMLButtonElement | null = null;
  let shown = false;
  let lastText = "";
  const make = (): void => {
    const ld = document.getElementById("knot-loading");
    const c = gfNoteColors(ld ? getComputedStyle(ld).backgroundColor : "");
    el = document.createElement("div");
    el.id = "gf-hold-note";
    el.setAttribute("role", "status");
    el.style.cssText =
      "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom, 0px));" +
      "width:max-content;max-width:min(372px, calc(100% - 32px));box-sizing:border-box;z-index:16;display:none;" +
      `flex-direction:column;align-items:center;gap:12px;padding:12px 16px;border-radius:12px;background:${c.plate};` +
      "pointer-events:none;font:14px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
      `color:${c.text};text-align:center;white-space:pre-line`;
    text = document.createElement("div");
    btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = GF_CARD_BUTTON;
    btn.style.cssText =
      `pointer-events:auto;cursor:pointer;font:inherit;font-size:13px;color:${c.accent};background:transparent;` +
      `border:1px solid ${c.accent};border-radius:6px;padding:6px 12px;display:none`;
    btn.addEventListener("click", () => {
      try {
        sessionStorage.removeItem(GF_LOSSES_KEY);
      } catch {
        // No storage: the reload still tries gf (the guard counts nothing then).
      }
      location.reload();
    });
    el.append(text, btn);
    document.body.appendChild(el);
  };
  return {
    update(show: boolean, heldMs: number, failWhy?: string | null): void {
      if (!show) {
        if (shown && el) el.style.display = "none";
        shown = false;
        return;
      }
      if (!el) make();
      const failed = failWhy !== null && failWhy !== undefined;
      const line = failed ? `${GF_CARD_TITLE}\n${gfCardWhy(failWhy)}` : gfHoldText(heldMs / 1000);
      if (line !== lastText && text) {
        text.textContent = line;
        lastText = line;
        if (btn) btn.style.display = failed ? "" : "none";
      }
      if (!shown && el) el.style.display = "flex";
      shown = true;
    },
  };
}

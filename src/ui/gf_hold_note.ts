// K1732 s1: the words under the loader while the page holds the maze back for rp=gf (gf_status.ts THE
// HOLD): how long the new renderer has been preparing, what to expect, and a way out for this page load.
// A warm visit (gf ready in about two seconds) shows only the trefoil: the note waits GF_NOTE_AFTER_MS.

/** The note waits this long into the hold (counted from gf's status start), so a warm visit shows none. */
export const GF_NOTE_AFTER_MS = 3000;

/** The counting line at `sec` whole seconds. */
export function gfHoldText(sec: number): string {
  return `Preparing the new renderer, ${Math.max(0, Math.floor(sec))} s. The first visit takes a few minutes; later visits about two seconds.`;
}

/** The button that drops the hold for this page load. */
export const GF_HOLD_BUTTON = "Show it with the old renderer";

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

export interface GfHoldNote {
  /** Each held frame: show (with the seconds) or hide. Writes the DOM only on a change. */
  update(show: boolean, heldMs: number): void;
}

/** The note's element (made at the first show), above the loader. It sits at the bottom of the screen: the
 * boot loader's trefoil keeps its moving head at the center and reaches about half the short side from it
 * (its widest span is 5.47 of the 11 units to the short side), so on a phone held upright the bottom is the
 * free band under it; in a wide window the trefoil can pass under the note, and the plate keeps it readable. */
export function createGfHoldNote(drop: () => void): GfHoldNote {
  let el: HTMLDivElement | null = null;
  let text: HTMLDivElement | null = null;
  let shown = false;
  let lastSec = -1;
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
      `color:${c.text};text-align:center`;
    text = document.createElement("div");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = GF_HOLD_BUTTON;
    btn.style.cssText =
      `pointer-events:auto;cursor:pointer;font:inherit;font-size:13px;color:${c.accent};background:transparent;` +
      `border:1px solid ${c.accent};border-radius:6px;padding:6px 12px`;
    btn.addEventListener("click", () => {
      if (el) el.style.display = "none";
      shown = false;
      drop();
    });
    el.append(text, btn);
    document.body.appendChild(el);
  };
  return {
    update(show: boolean, heldMs: number): void {
      if (!show) {
        if (shown && el) el.style.display = "none";
        shown = false;
        return;
      }
      if (!el) make();
      const sec = Math.floor(heldMs / 1000);
      if (sec !== lastSec && text) {
        text.textContent = gfHoldText(sec);
        lastSec = sec;
      }
      if (!shown && el) el.style.display = "flex";
      shown = true;
    },
  };
}

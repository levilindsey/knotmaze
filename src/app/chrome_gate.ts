// K834 + K1749 stage 3: THE CHROME GATE. index.html's html.km-intro hides the
// panel and the other chrome; main.ts adds the class once, at startup (never
// with the keep-animation switch on), and nothing adds it again, so a rebuild
// from the panel never hides the panel. Levi (2026-12-09): "panel hidden
// until the maze picture".
//
// The lifecycle REQUESTS the lift with the maze's first picture's show (never
// with a hide: a settle's start hides a loader that is not up yet, and a lift
// there showed the panel ~0.6 s into a cold load), and the frame loop calls
// afterRender right after each app.render(). A lift at the show itself put
// the panel on screen over a still-opaque trefoil: the show also hides the
// loader, whose opacity fades for LOADER_FADE_MS (loader.ts), and the maze
// came through only as it faded (stage 3's a1 frames, 0.1-0.3 s later). So:
// - the loader was not up: lift right after the first render of the visible
//   scene, in the same task, so the panel and the maze commit together;
// - the loader was fading out: lift LOADER_FADE_MS after that render (the
//   fade starts when the hide's frame commits, at or before it), at the
//   first render past then or by a timer, whichever comes first.
// FALLBACK_MS lifts a request no visible render met (a stopped ticker, a
// hidden tab, a halted load): the panel must never stay hidden.

export const CHROME_GATE_CLASS = "km-intro";
export const CHROME_GATE_FALLBACK_MS = 1000;
/** loader.ts's opacity transition (".25s"). */
export const LOADER_FADE_MS = 250;

export interface ChromeGate {
  /** The maze's first picture is shown; loaderFading: its show hid a loader that was up. */
  request(loaderFading: boolean): void;
  /** The frame loop, right after each app.render(). */
  afterRender(sceneVisible: boolean): void;
  /** Lift now (the keep-animation switch: the panel must be available at once). */
  lift(): void;
  /** A lift is requested and not yet done. */
  readonly due: boolean;
}

export function createChromeGate(
  classList: Pick<DOMTokenList, "contains" | "remove">,
  now: () => number = () => performance.now(),
  schedule: (fn: () => void, ms: number) => unknown = (fn, ms) => setTimeout(fn, ms),
): ChromeGate {
  let due = false;
  let fading = false;
  let drawn = false;
  let until = 0;
  const lift = (): void => {
    due = false;
    classList.remove(CHROME_GATE_CLASS);
  };
  return {
    request(loaderFading: boolean): void {
      if (due || !classList.contains(CHROME_GATE_CLASS)) return;
      due = true;
      fading = loaderFading;
      drawn = false;
      schedule(() => {
        if (due && !drawn) lift();
      }, CHROME_GATE_FALLBACK_MS);
    },
    afterRender(sceneVisible: boolean): void {
      if (!due || !sceneVisible) return;
      if (!fading) {
        lift();
        return;
      }
      if (!drawn) {
        drawn = true;
        until = now() + LOADER_FADE_MS;
        schedule(() => {
          if (due) lift();
        }, LOADER_FADE_MS);
        return;
      }
      if (now() >= until) lift();
    },
    lift,
    get due(): boolean {
      return due;
    },
  };
}

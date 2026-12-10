import { afterEach, describe, expect, it } from "vitest";
import {
  gfAwaitsPresent,
  gfFailed,
  gfFaultHits,
  gfHolding,
  gfStatusStart,
  gfTakesReveal,
  markGfPresented,
  resetGfStatus,
  setGfStatus,
} from "../../src/render/gpu_field/gf_status";
import {
  GF_CARD_BUTTON,
  GF_CARD_TITLE,
  GF_NOTE_AFTER_MS,
  gfCardWhy,
  gfHoldText,
  gfNoteColors,
  gfNoteShows,
} from "../../src/ui/gf_hold_note";

// K1732 s1: the page holds the maze back until gf draws (gf_status.ts THE HOLD). These pin when it holds,
// when the loader may go, the failure card (K1745: gf is the only renderer, so there is no way out to the
// old one), and the words under the trefoil.

afterEach(() => {
  resetGfStatus();
  delete (globalThis as { __knotGfFault?: unknown }).__knotGfFault;
});

describe("the hold", () => {
  it("holds nothing before gfStatusStart", () => {
    expect(gfHolding()).toBe(false);
    expect(gfAwaitsPresent()).toBe(false);
    expect(gfTakesReveal()).toBe(false);
    expect(gfFailed()).toBe(false);
  });

  it("holds while gf loads or compiles", () => {
    gfStatusStart();
    expect(gfHolding()).toBe(true);
    setGfStatus({ phase: "compiling", ready: 1, issued: 5 });
    expect(gfHolding()).toBe(true);
    expect(gfAwaitsPresent()).toBe(false);
    expect(gfTakesReveal()).toBe(true);
  });

  it("keeps the loader up once gf can draw until its first composites present", () => {
    gfStatusStart();
    setGfStatus({ phase: "waiting" });
    expect(gfHolding()).toBe(false);
    expect(gfAwaitsPresent()).toBe(true);
    setGfStatus({ phase: "on" });
    expect(gfAwaitsPresent()).toBe(true);
    markGfPresented();
    expect(gfAwaitsPresent()).toBe(false);
    expect(gfTakesReveal()).toBe(true);
  });

  it("keeps holding when gf gives up: the failure card, never the old renderer", () => {
    gfStatusStart();
    setGfStatus({ phase: "off", why: "failed (shader compile: x)" });
    expect(gfHolding()).toBe(true);
    expect(gfFailed()).toBe(true);
    expect(gfAwaitsPresent()).toBe(false);
    expect(gfTakesReveal()).toBe(true);
  });

  it("resets with the status", () => {
    gfStatusStart();
    markGfPresented();
    resetGfStatus();
    gfStatusStart();
    setGfStatus({ phase: "on" });
    expect(gfAwaitsPresent()).toBe(true);
  });
});

describe("the forced faults", () => {
  const force = (f: string | null): void => {
    (globalThis as { __knotGfFault?: unknown }).__knotGfFault = f;
  };

  it("gfx=compile and gfx=load fail every try", () => {
    force("compile");
    expect([gfFaultHits("compile"), gfFaultHits("compile"), gfFaultHits("load")]).toEqual([true, true, false]);
    force("load");
    expect([gfFaultHits("load"), gfFaultHits("load"), gfFaultHits("compile")]).toEqual([true, true, false]);
  });

  it("gfx=compile1 and gfx=load1 fail the first try only, so the retry lands", () => {
    force("compile1");
    expect([gfFaultHits("compile"), gfFaultHits("compile"), gfFaultHits("load")]).toEqual([true, false, false]);
    resetGfStatus();
    force("load1");
    expect([gfFaultHits("load"), gfFaultHits("load"), gfFaultHits("compile")]).toEqual([true, false, false]);
  });

  it("no fault hits nothing", () => {
    force(null);
    expect([gfFaultHits("compile"), gfFaultHits("load")]).toEqual([false, false]);
  });
});

describe("the note under the trefoil", () => {
  it("counts whole seconds", () => {
    expect(gfHoldText(42.9)).toBe(
      "Preparing the renderer, 42 s. The first visit takes a few minutes; later visits about two seconds.",
    );
    expect(gfHoldText(-1)).toContain("renderer, 0 s.");
  });

  it("shows only while held, after the first 3 s (a warm visit sees the trefoil alone)", () => {
    expect(GF_NOTE_AFTER_MS).toBe(3000);
    expect(gfNoteShows(true, 2999)).toBe(false);
    expect(gfNoteShows(true, 3000)).toBe(true);
    expect(gfNoteShows(false, 60000)).toBe(false);
  });

  it("becomes the failure card: what went wrong in a line, and Reload", () => {
    expect(GF_CARD_TITLE).toBe("This device can't draw the maze.");
    expect(GF_CARD_BUTTON).toBe("Reload");
    expect(gfCardWhy("no WebGL2 context")).toContain("WebGL 2");
    expect(gfCardWhy("the WebGL context was lost twice while gf compiled or first drew (K1468)")).toContain(
      "stopped responding",
    );
    expect(gfCardWhy("failed (shader compile: forced by gfx=compile)")).toContain("shaders");
    expect(gfCardWhy("failed (loading its code: forced by gfx=load)")).toContain("failed to load");
    expect(gfCardWhy("failed (x is undefined)")).toContain("Something went wrong");
    expect(gfCardWhy(null)).toContain("Something went wrong");
  });

  it("sits on a plate of the loader's color, light words on the default dark loader, dark on a light one", () => {
    expect(gfNoteColors("rgb(21, 27, 40)")).toEqual({ plate: "rgba(21,27,40,.9)", text: "#c9cfdc", accent: "#e7c56f" });
    expect(gfNoteColors("rgb(240, 236, 226)").text).toBe("#2a3040");
    expect(gfNoteColors("").plate).toBe("rgba(21,27,40,.9)");
    expect(gfNoteColors("rgba(0, 0, 0, 0)").plate).toBe("rgba(21,27,40,.9)");
    expect(gfNoteColors("rgba(240, 236, 226, 1)").plate).toBe("rgba(240,236,226,.9)");
  });
});

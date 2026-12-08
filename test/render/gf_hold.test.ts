import { afterEach, describe, expect, it } from "vitest";
import {
  dropGfHold,
  gfAwaitsPresent,
  gfHoldDropped,
  gfHolding,
  gfStatusStart,
  gfTakesReveal,
  markGfPresented,
  resetGfStatus,
  setGfStatus,
} from "../../src/render/gpu_field/gf_status";
import { GF_HOLD_BUTTON, GF_NOTE_AFTER_MS, gfHoldText, gfNoteColors, gfNoteShows } from "../../src/ui/gf_hold_note";

// K1732 s1: under rp=gf the page holds the maze back until gf draws (gf_status.ts THE HOLD). These pin
// when it holds, when the loader may go, the drop, and the words under the trefoil.

afterEach(() => resetGfStatus());

describe("the hold", () => {
  it("holds nothing without rp=gf (no gfStatusStart)", () => {
    expect(gfHolding()).toBe(false);
    expect(gfAwaitsPresent()).toBe(false);
    expect(gfTakesReveal()).toBe(false);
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

  it("drops by itself when gf gives up", () => {
    gfStatusStart();
    setGfStatus({ phase: "off", why: "fallback(compile)" });
    expect(gfHolding()).toBe(false);
    expect(gfAwaitsPresent()).toBe(false);
  });

  it("drops for the page load on the viewer's button, and gf then waits for the reveal's end", () => {
    gfStatusStart();
    dropGfHold();
    expect(gfHoldDropped()).toBe(true);
    expect(gfHolding()).toBe(false);
    setGfStatus({ phase: "on" });
    expect(gfAwaitsPresent()).toBe(false);
    expect(gfTakesReveal()).toBe(false);
  });

  it("resets with the status", () => {
    gfStatusStart();
    dropGfHold();
    markGfPresented();
    resetGfStatus();
    gfStatusStart();
    setGfStatus({ phase: "on" });
    expect(gfHoldDropped()).toBe(false);
    expect(gfAwaitsPresent()).toBe(true);
  });
});

describe("the note under the trefoil", () => {
  it("says the brief's words with whole seconds", () => {
    expect(gfHoldText(42.9)).toBe(
      "Preparing the new renderer, 42 s. The first visit takes a few minutes; later visits about two seconds.",
    );
    expect(gfHoldText(-1)).toContain("renderer, 0 s.");
    expect(GF_HOLD_BUTTON).toBe("Show it with the old renderer");
  });

  it("shows only while held, after the first 3 s (a warm visit sees the trefoil alone)", () => {
    expect(GF_NOTE_AFTER_MS).toBe(3000);
    expect(gfNoteShows(true, 2999)).toBe(false);
    expect(gfNoteShows(true, 3000)).toBe(true);
    expect(gfNoteShows(false, 60000)).toBe(false);
  });

  it("sits on a plate of the loader's color, light words on the default dark loader, dark on a light one", () => {
    expect(gfNoteColors("rgb(21, 27, 40)")).toEqual({ plate: "rgba(21,27,40,.9)", text: "#c9cfdc", accent: "#e7c56f" });
    expect(gfNoteColors("rgb(240, 236, 226)").text).toBe("#2a3040");
    expect(gfNoteColors("").plate).toBe("rgba(21,27,40,.9)");
    expect(gfNoteColors("rgba(0, 0, 0, 0)").plate).toBe("rgba(21,27,40,.9)");
    expect(gfNoteColors("rgba(240, 236, 226, 1)").plate).toBe("rgba(240,236,226,.9)");
  });
});

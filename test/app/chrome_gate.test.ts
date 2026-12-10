import { describe, expect, it } from "vitest";
import {
  CHROME_GATE_CLASS,
  CHROME_GATE_FALLBACK_MS,
  LOADER_FADE_MS,
  createChromeGate,
  liftOnFailure,
} from "../../src/app/chrome_gate";
import { LOADER_FADE_MS as LOADER_FADE_MS_UI } from "../../src/ui/loader";

// K1749 stage 3 (Levi, 2026-12-09: "panel hidden until the maze picture"): the gate lifts with the frame
// loop's first render of the visible scene, in the same task, or, when the show hid a loader that was up,
// once that loader's fade is over; a timer lifts a request no render met, so the panel never stays hidden.
function rig(gated = true) {
  const classes = new Set<string>(gated ? [CHROME_GATE_CLASS] : []);
  const classList = {
    contains: (c: string) => classes.has(c),
    remove: (c: string) => void classes.delete(c),
  };
  const clock = { t: 1000 };
  const timers: { fn: () => void; at: number }[] = [];
  const gate = createChromeGate(
    classList,
    () => clock.t,
    (fn, ms) => timers.push({ fn, at: clock.t + ms }),
  );
  const hidden = () => classes.has(CHROME_GATE_CLASS);
  // Runs every timer due by now (a timer never runs inside a render's task).
  const runTimers = () => {
    for (const tm of timers.splice(0)) {
      if (tm.at <= clock.t) tm.fn();
      else timers.push(tm);
    }
  };
  return { gate, clock, timers, hidden, runTimers };
}

describe("the chrome gate (K1749 stage 3)", () => {
  it("lifts with the first render of the visible scene when no loader was up", () => {
    const { gate, hidden } = rig();
    gate.request(false);
    expect(hidden()).toBe(true); // A request alone shows nothing.
    gate.afterRender(false); // A render before the scene is visible.
    expect(hidden()).toBe(true);
    gate.afterRender(true);
    expect(hidden()).toBe(false);
    expect(gate.due).toBe(false);
  });

  it("waits out a loader's fade after the first visible render", () => {
    const { gate, clock, hidden } = rig();
    gate.request(true);
    gate.afterRender(true); // The maze is drawn, under a still-opaque trefoil.
    expect(hidden()).toBe(true);
    clock.t += LOADER_FADE_MS - 20;
    gate.afterRender(true);
    expect(hidden()).toBe(true);
    clock.t += 20;
    gate.afterRender(true); // The first render past the fade's end.
    expect(hidden()).toBe(false);
  });

  it("a timer ends the fade's wait when no render comes after it", () => {
    const { gate, clock, hidden, runTimers } = rig();
    gate.request(true);
    clock.t += 300; // The first visible render can come late (a cold first picture).
    gate.afterRender(true);
    clock.t += LOADER_FADE_MS - 1;
    runTimers();
    expect(hidden()).toBe(true);
    clock.t += 1;
    runTimers();
    expect(hidden()).toBe(false);
  });

  it("the fallback never cuts a drawn picture's fade short", () => {
    const { gate, clock, hidden, runTimers } = rig();
    gate.request(true);
    clock.t += CHROME_GATE_FALLBACK_MS - 10;
    gate.afterRender(true); // Drawn 10 ms before the fallback is due.
    clock.t += 10;
    runTimers();
    expect(hidden()).toBe(true);
    clock.t += LOADER_FADE_MS;
    runTimers();
    expect(hidden()).toBe(false);
  });

  it("lifts by the fallback when no visible render comes", () => {
    for (const fading of [false, true]) {
      const { gate, clock, hidden, runTimers } = rig();
      gate.request(fading);
      clock.t += CHROME_GATE_FALLBACK_MS - 1;
      runTimers();
      expect(hidden()).toBe(true);
      clock.t += 1;
      runTimers();
      expect(hidden()).toBe(false);
    }
  });

  it("does nothing without the gate (the keep-animation switch) or after the lift (a rebuild)", () => {
    const off = rig(false);
    off.gate.request(false);
    expect(off.gate.due).toBe(false);
    expect(off.timers.length).toBe(0);
    const on = rig();
    on.gate.request(false);
    on.gate.afterRender(true);
    const n = on.timers.length;
    on.gate.request(true); // A rebuild's first picture: the panel is already up.
    expect(on.gate.due).toBe(false);
    expect(on.timers.length).toBe(n);
    expect(on.hidden()).toBe(false);
  });

  it("lift() lifts at once", () => {
    const { gate, hidden } = rig();
    gate.request(true);
    gate.lift();
    expect(hidden()).toBe(false);
    expect(gate.due).toBe(false);
  });
});

// K1752: a load that throws before its first picture never requests the lift; the first uncaught error
// or unhandled rejection lifts it instead, so a broken page keeps its panel.
describe("liftOnFailure (K1752)", () => {
  function target() {
    const ls = new Map<string, Set<(e: Event) => void>>();
    return {
      addEventListener: (t: string, f: (e: Event) => void) => void (ls.get(t) ?? ls.set(t, new Set()).get(t)!).add(f),
      removeEventListener: (t: string, f: (e: Event) => void) => void ls.get(t)?.delete(f),
      fire: (t: string, e: object = {}) => [...(ls.get(t) ?? [])].forEach((f) => f(e as Event)),
      count: () => [...ls.values()].reduce((n, s) => n + s.size, 0),
    };
  }
  const classListOf = (hidden: () => boolean) => ({ contains: (c: string) => c === CHROME_GATE_CLASS && hidden() });

  it("lifts on the page's own uncaught error, then lets go", () => {
    const { gate, hidden } = rig();
    const tg = target();
    liftOnFailure(gate, classListOf(hidden), tg);
    expect(tg.count()).toBe(2);
    tg.fire("error", { error: new Error("generation threw") });
    expect(hidden()).toBe(false);
    expect(tg.count()).toBe(0);
  });

  it("lifts on an unhandled rejection (an async load step)", () => {
    const { gate, hidden } = rig();
    const tg = target();
    liftOnFailure(gate, classListOf(hidden), tg);
    tg.fire("unhandledrejection", { reason: new Error("x") });
    expect(hidden()).toBe(false);
  });

  it("ignores an error event with no error object (a worker's, a cross-origin script's)", () => {
    const { gate, hidden } = rig();
    const tg = target();
    liftOnFailure(gate, classListOf(hidden), tg);
    tg.fire("error", { error: null, message: "Script error." });
    expect(hidden()).toBe(true);
    expect(tg.count()).toBe(2);
  });

  it("does nothing to a gate already lifted by the first picture, and lets go", () => {
    const { gate, hidden } = rig();
    const tg = target();
    let lifts = 0;
    liftOnFailure({ lift: () => (lifts++, gate.lift()) }, classListOf(hidden), tg);
    gate.request(false);
    gate.afterRender(true);
    expect(hidden()).toBe(false);
    tg.fire("unhandledrejection");
    expect(lifts).toBe(0);
    expect(tg.count()).toBe(0);
  });

  it("the gate's fade wait is the loader's own fade constant", () => {
    expect(LOADER_FADE_MS).toBe(LOADER_FADE_MS_UI);
  });
});

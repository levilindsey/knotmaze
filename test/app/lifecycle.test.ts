import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { createLifecycle } from "../../src/app/lifecycle";
import type { LifecycleDeps } from "../../src/app/lifecycle";
import type { SceneRef } from "../../src/app/scene_ref";
import type { UrlParams } from "../../src/ui/url_state";

// K436/K454/K469: a regenerate clears the frame loop's halted flag, so a
// halted page recovers without a reload (the frame loop's own comment
// always said "Cleared on regenerate"; only the worker core did it).
// The lifecycle's begin* entry points are where every regenerate lands.
function fakes() {
  const loop = { halted: true };
  const released = { n: 0 };
  // K1749: the loader's calls, and since when it is up (-1: down); lift: the chrome gate's lifts.
  const ld = { show: 0, hide: 0, since: -1, lift: 0 };
  const renderer = { beginReveal: () => {}, update: () => {} };
  const scene = {
    ps: {},
    renderer,
    fabric: null,
    fabricController: null,
    walkGraph: null,
  } as unknown as SceneRef;
  const host = {
    disarm: () => {},
    beginPresettle: () => {},
    beginLoad: () => {},
    loadFrame: () => "halted" as "halted" | "done",
    armBudget: () => {},
    wake: () => {},
    sleep: () => {},
    endLoad: () => {},
    finishPresettle: () => {},
    goLive: () => {},
    presettleFrame: () => ({ halted: false, end: "", simDone: 0, workMs: 0, elapsed: 0 }),
  };
  const deps = {
    params: {
      appearSequence: "instant",
      appearSpeed: 1,
      loadSettle: 0,
      settleBudget: 12,
      physics: true,
      seed: 7,
    } as unknown as UrlParams,
    host: host as unknown as LifecycleDeps["host"],
    root: { visible: true } as LifecycleDeps["root"],
    warmup: { wave1Done: true, deferDone: true, releaseBlocking: () => released.n++ } as unknown as LifecycleDeps["warmup"],
    loader: { show: () => ld.show++, hide: () => ld.hide++, upSince: () => ld.since, liftChromeGate: () => ld.lift++ },
    physicsTuning: () => ({
      slack: 0, drag: 0, repulsion: 1, bend: 1, smooth: 0,
      stiffness: 1, gridAlign: 0, threadWidth: 0.5, temperature: 0,
    }) as unknown as ReturnType<LifecycleDeps["physicsTuning"]>,
    handRendererLook: () => {},
    fitToScreen: () => {},
    wake: () => {},
    indicators: { hideAll: () => {} } as unknown as LifecycleDeps["indicators"],
    loop,
    perfLine: "",
    reveal: null,
  } as unknown as LifecycleDeps;
  return { deps, loop, scene, released, ld, host };
}

describe("lifecycle regenerate (K436)", () => {
  it("clears halted when a settle begins", () => {
    const { deps, loop, scene } = fakes();
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    expect(loop.halted).toBe(false);
  });

  it("clears halted when a physics-off load begins", () => {
    const { deps, loop, scene } = fakes();
    const life = createLifecycle(deps, scene);
    life.beginLoading();
    expect(loop.halted).toBe(false);
  });

  it("a halted physics-off load leaves loading and keeps its HALTED line (K165)", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { deps, loop, scene, ld } = fakes();
      const life = createLifecycle(deps, scene);
      life.beginLoading();
      expect(life.state).toBe("loading");
      life.loadingTick();
      expect(life.state).toBe("live");
      expect(loop.halted).toBe(true);
      expect(deps.perfLine).toContain("HALTED");
      expect(ld.lift).toBe(1); // K1749 stage 3: a halt never leaves the panel hidden.
      life.beginLoading(); // A regenerate still clears the halt (K436).
      expect(loop.halted).toBe(false);
    } finally {
      err.mockRestore();
    }
  });

  it("releases the warm-up's blocking hold with the trefoil (K307 stage 3)", () => {
    const { deps, scene, released } = fakes();
    const life = createLifecycle(deps, scene);
    life.beginLoading(); // It shows the loader at once.
    expect(released.n).toBe(1);
  });
});

// K1749: a settle's start used to hide the loader and show it again 300 ms later, a visible blink (and a
// restarted trefoil) when the boot loader was already up on a cold load. A loader that is up now stays up
// and counts as shown since it went up; one that is not up goes, and the delay rule decides as before.
describe("the loader across a settle's start (K1749)", () => {
  const settleFirst = (deps: LifecycleDeps): void => {
    Object.assign(deps.params, { appearSequence: "trace", loadSettle: 0.45 });
  };

  it("keeps a loader that is up through the pre-settle's start", () => {
    const { deps, scene, released, ld } = fakes();
    settleFirst(deps);
    ld.since = 123;
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    expect(life.state).toBe("loading");
    expect(ld.hide).toBe(0);
    expect(life.loaderShownAt).toBe(123);
    expect(released.n).toBe(1); // The trefoil is up: the warm-up's blocking reads may run.
  });

  it("hides a loader that is not up, as before", () => {
    const { deps, scene, released, ld } = fakes();
    settleFirst(deps);
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    expect(ld.hide).toBe(1);
    expect(ld.show).toBe(0);
    expect(life.loaderShownAt).toBe(-1);
    expect(released.n).toBe(0);
  });

  it("keeps a loader that is up through an instant link's warm-up hold", () => {
    const { deps, scene, ld } = fakes();
    (deps.warmup as { wave1Done: boolean }).wave1Done = false;
    ld.since = 50;
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    expect(life.warmHoldFrom).toBeGreaterThanOrEqual(0);
    expect(ld.hide).toBe(0);
    expect(life.loaderShownAt).toBe(50);
  });
});

// K1749 stage 3 (Levi, 2026-12-09: "panel hidden until the maze picture"): the chrome gate (K834's
// km-intro class) lifts with the maze's first picture, never with a hide, whether or not the loader was up
// when the settle began. A settle's start hid a loader that was not up yet and lifted the gate with it:
// the panel showed ~0.6 s into a cold load whenever the boot loader's 300 ms timer had not fired.
describe("the chrome gate lifts at the first picture only (K1749 stage 3)", () => {
  const settleFirst = (deps: LifecycleDeps): void => {
    Object.assign(deps.params, { appearSequence: "trace", loadSettle: 0.45 });
  };
  const wave1 = (deps: LifecycleDeps, done: boolean): void => {
    (deps.warmup as { wave1Done: boolean }).wave1Done = done;
  };

  it("stays through a settle's start, the loader up or not", () => {
    for (const since of [-1, 123]) {
      const { deps, scene, ld } = fakes();
      settleFirst(deps);
      ld.since = since;
      createLifecycle(deps, scene).beginSettle();
      expect(ld.lift).toBe(0);
    }
  });

  it("lifts with the pre-settle's first picture", () => {
    const { deps, scene, ld, host } = fakes();
    settleFirst(deps);
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    expect(ld.hide).toBe(1); // The loader was not up: hidden, the gate kept.
    deps.params.appearSequence = "instant"; // The fake scene has no graph for a reveal animator.
    host.presettleFrame = () => ({ halted: false, end: "sleep", simDone: 1.2, workMs: 100, elapsed: 200 });
    life.presettleTick();
    expect(life.state).toBe("live");
    expect(ld.lift).toBe(1);
  });

  // main.ts's lift reads whether the show's hide took down a loader that was up (the gate then waits out
  // its fade), so every show hides the loader before it asks for the lift.
  it("hides the loader before it asks for the lift", () => {
    const { deps, scene, host } = fakes();
    const order: string[] = [];
    Object.assign(deps.loader, { hide: () => order.push("hide"), liftChromeGate: () => order.push("lift") });
    settleFirst(deps);
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    order.length = 0;
    deps.params.appearSequence = "instant";
    host.presettleFrame = () => ({ halted: false, end: "sleep", simDone: 1.2, workMs: 100, elapsed: 200 });
    life.presettleTick();
    expect(order).toEqual(["hide", "lift"]);
  });

  it("lifts with an instant link's first picture, after its warm-up hold", () => {
    const { deps, scene, ld } = fakes();
    wave1(deps, false);
    const life = createLifecycle(deps, scene);
    life.beginSettle();
    expect(ld.lift).toBe(0); // Hidden behind the hold.
    wave1(deps, true);
    life.warmHoldTick();
    expect(life.state).toBe("live");
    expect(ld.lift).toBe(1);
  });

  it("lifts with a physics-off load's first picture", () => {
    const { deps, scene, ld, host } = fakes();
    const life = createLifecycle(deps, scene);
    life.beginLoading();
    expect(ld.lift).toBe(0);
    host.loadFrame = () => "done";
    life.loadingTick();
    expect(ld.lift).toBe(1);
  });

  // A rebuild from the panel (a seed change) must never hide the panel: the lifecycle can only lift the
  // gate, and main.ts adds the class once, at startup.
  it("is added once in src/, at main.ts's startup", () => {
    const src = fileURLToPath(new URL("../../src/", import.meta.url));
    const adds: string[] = [];
    for (const f of readdirSync(src, { recursive: true }) as string[]) {
      if (!f.endsWith(".ts")) continue;
      const n = readFileSync(join(src, f), "utf8").split('classList.add("km-intro")').length - 1;
      for (let i = 0; i < n; i++) adds.push(f.replace(/\\/g, "/"));
    }
    expect(adds).toEqual(["main.ts"]);
  });
});

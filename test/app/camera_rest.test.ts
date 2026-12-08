// K1718: the fit camera rests exactly on its target, whatever its ease
// history. K1715 found a cold load's camera stopped 2e-4 CSS px from a
// warm load's: updateCamera's K6-2 snap tests the every-third-frame
// target, converged() a fresh one, and the frame loop stops calling
// updateCamera once converged() passes, so the camera could stop partway
// through its ease and stay there while the target crept by less than
// CONVERGED_PX. These drive createCamera the way the frame loop does
// (updateCamera only while the end-of-frame poll says not converged) on a
// fake scene, in Node.
import { describe, expect, it } from "vitest";
import type { Application, Container } from "pixi.js";
import { createCamera } from "../../src/app/camera";
import { LoopFlags } from "../../src/app/loop_flags";
import type { SceneRef } from "../../src/app/scene_ref";
import type { MotionSetting } from "../../src/ui/motion";
import { PARAM_DEFAULTS, type UrlParams } from "../../src/ui/url_state";

interface Rig {
  camera: ReturnType<typeof createCamera>;
  root: { x: number; y: number; s: number; sets: number };
}

function rig(positions: Float64Array): Rig {
  const root = { x: 0, y: 0, s: 1, sets: 0 };
  const fakeRoot = {
    scale: { set: (v: number) => { root.s = v; } },
    position: {
      get x() { return root.x; },
      get y() { return root.y; },
      set: (x: number, y: number) => { root.x = x; root.y = y; root.sets++; },
    },
  } as unknown as Container;
  const app = { screen: { width: 1600, height: 900 } } as unknown as Application;
  const params = {
    ...PARAM_DEFAULTS,
    seed: 1,
    cameraMode: "fit",
    mazeFabric: false,
    text: "",
  } as unknown as UrlParams;
  const ps = { particleCount: positions.length / 2, positions };
  const scene = { ps, fabric: null, reveal: null } as unknown as SceneRef;
  const camera = createCamera(
    {
      app,
      root: fakeRoot,
      params,
      motion: { reduced: false } as unknown as MotionSetting,
      flags: new LoopFlags(),
    },
    scene
  );
  return { camera, root };
}

// A ring of particles; `t` shifts and grows it a little, as a settling
// knot does.
function place(pos: Float64Array, t: number): void {
  const n = pos.length / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pos[i * 2] = 3 + t * 0.7 + Math.cos(a) * (10 + t);
    pos[i * 2 + 1] = -2 + t * 0.4 + Math.sin(a) * (7 + 0.5 * t);
  }
}

// One frame as frame_loop.ts runs it: the camera step only while CAMERA
// was carried (the last end-of-frame poll said not converged), then the
// poll.
function frame(c: Rig["camera"], need: boolean): boolean {
  if (need) c.updateCamera(1 / 60);
  return !c.converged();
}

describe("K1718: the fit camera rests on its target", () => {
  it("lands exactly where a fresh fit puts it, after a drifting settle", () => {
    const pos = new Float64Array(2 * 64);
    place(pos, 1);
    const a = rig(pos);
    // Settle: the knot drifts toward t = 0 while the camera eases; the
    // loop stops the camera as soon as the poll passes.
    let need = true;
    let t = 1;
    for (let f = 0; f < 600; f++) {
      t *= 0.97;
      place(pos, t);
      need = frame(a.camera, need);
    }
    // The tail of the settle: drift far under CONVERGED_PX, polls only.
    for (let f = 0; f < 200; f++) {
      t *= 0.97;
      place(pos, t);
      need = frame(a.camera, need);
    }
    expect(need).toBe(false);
    // A fresh camera on the final state (fitToScreen: fitCur = target).
    const b = rig(pos);
    b.camera.fitToScreen();
    expect(a.camera.fitCur.x).toBe(b.camera.fitCur.x);
    expect(a.camera.fitCur.y).toBe(b.camera.fitCur.y);
    expect(a.camera.fitCur.scale).toBe(b.camera.fitCur.scale);
    expect(a.root.x).toBe(b.root.x);
    expect(a.root.y).toBe(b.root.y);
    expect(a.root.s).toBe(b.root.s);
    expect(a.camera.fitRight).toBe(b.camera.fitRight);
  });

  it("a sub-threshold move of a resting knot moves the camera onto it", () => {
    const pos = new Float64Array(2 * 64);
    place(pos, 0);
    const a = rig(pos);
    a.camera.fitToScreen();
    expect(frame(a.camera, false)).toBe(false);
    // Shift the knot by about 2e-4 px on screen: converged() still
    // passes (no frame), and the camera follows exactly.
    const dx = 2e-4 / a.camera.fitCur.scale;
    for (let i = 0; i < pos.length; i += 2) pos[i] += dx;
    expect(frame(a.camera, false)).toBe(false);
    const b = rig(pos);
    b.camera.fitToScreen();
    expect(a.camera.fitCur.x).toBe(b.camera.fitCur.x);
    expect(a.root.x).toBe(b.root.x);
  });

  it("costs nothing at rest: the poll leaves the root alone", () => {
    const pos = new Float64Array(2 * 64);
    place(pos, 0);
    const a = rig(pos);
    a.camera.fitToScreen();
    frame(a.camera, false);
    const sets = a.root.sets;
    const x = a.root.x;
    for (let f = 0; f < 50; f++) expect(frame(a.camera, false)).toBe(false);
    expect(a.root.sets).toBe(sets);
    expect(a.root.x).toBe(x);
  });
});

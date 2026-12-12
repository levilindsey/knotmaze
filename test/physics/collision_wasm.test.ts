import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { BINARY, buildCollision } from "../../wasm/build.mjs";
import { ParticleSystem, SUBSTEP } from "../../src/physics/particle_system";
import type { PhysicsTuning } from "../../src/physics/particle_system";
import {
  collisionImpl,
  collisionInfo,
  initCollisionWasm,
  setCollisionWasm,
  setWasmFunction,
} from "../../src/physics/collision_wasm";
import { dumpOf } from "../../src/physics/probe_dump";
import { fabricGraph, fabricScene } from "./fabric_scene";

// K1773: the WASM collision (wasm/collision.ts, shipped as src/physics/collision.wasm) is a second implementation
// of forces.ts's applySegmentCollision, and the app runs whichever is ready. These tests hold the two to the same
// bytes: the committed binary is the one its source builds, and real scenes stepped on each (settle, a drag, the
// release) agree bit for bit at every checkpoint, also when the WASM takes over mid-run as it does in the app.
// K1816: applyRepulsion is ported too; each port is also checked alone (the other function on its JS).

const SCENES: Record<string, string> = {
  A_4: "?4.FGH1HtvQeDjm6e4BII",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
};
// About 3 s a run on A_4 here (CI's runners are 2-3x slower), so each test makes at most two.
const SETTLE = 90; // substeps before the grab
const DRAG = 150; // substeps dragged
const AFTER = 30; // substeps after the release
const EVERY = 15; // a checkpoint every EVERY substeps

// The state a checkpoint keeps: positions, prev, zPos, the pass ctrls and displayFs, the emergent rows.
function state(ps: ParticleSystem): Uint8Array[] {
  const d = dumpOf(ps, 0);
  const emergent = new Float32Array(ps.emergentCrossings.length * 5);
  ps.writeEmergentRows(emergent, 0);
  return [d.positions, d.prev, d.zPos, d.passes, emergent].map((a) => new Uint8Array(a.buffer.slice(0)));
}

// Kinks per scene (K1816: the repulsion's kinkOf path runs only where there are some).
const kinkCount = new Map<string, number>();

// Steps one scene; `wasmFrom` is the substep the WASM takes over (Infinity: the JS throughout).
function run(query: string, wasmFrom: number): Uint8Array[][] {
  setCollisionWasm(wasmFrom <= 0);
  const { params, tuning } = fabricScene(query);
  const ps = new ParticleSystem(fabricGraph(params));
  kinkCount.set(query, (ps as unknown as { kinks: unknown[] }).kinks.length);
  const t: PhysicsTuning = tuning;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ps.particleCount; i++) {
    cx += ps.positions[i * 2];
    cy += ps.positions[i * 2 + 1];
  }
  cx /= ps.particleCount;
  cy /= ps.particleCount;
  const out: Uint8Array[][] = [];
  for (let s = 0; s < SETTLE + DRAG + AFTER; s++) {
    if (s === wasmFrom) setCollisionWasm(true);
    if (s === SETTLE) {
      let best = -1;
      let bestD = Infinity;
      for (let i = 0; i < ps.particleCount; i++) {
        const dx = ps.positions[i * 2] - cx;
        const dy = ps.positions[i * 2 + 1] - cy;
        if (dx * dx + dy * dy < bestD) {
          bestD = dx * dx + dy * dy;
          best = i;
        }
      }
      ps.grabAt(best, ps.positions[best * 2], ps.positions[best * 2 + 1]);
    }
    if (s >= SETTLE && s < SETTLE + DRAG) {
      const k = s - SETTLE;
      ps.dragTo(cx + 3 * (k / DRAG) - 1.5, cy + 2 * Math.abs(k / DRAG - 0.5) - 1);
    }
    if (s === SETTLE + DRAG) ps.release();
    const n = ps.beginFrame(SUBSTEP);
    for (let q = 0; q < n; q++) ps.runSubstep(t);
    if ((s + 1) % EVERY === 0) out.push(state(ps));
  }
  return out;
}

// The first byte that differs between two runs, or "" when none does.
function firstDiff(a: Uint8Array[][], b: Uint8Array[][]): string {
  const names = ["positions", "prev", "zPos", "passes", "emergent"];
  for (let c = 0; c < a.length; c++) {
    for (let f = 0; f < a[c].length; f++) {
      const x = a[c][f];
      const y = b[c][f];
      if (x.length !== y.length) return `checkpoint ${c} ${names[f]}: ${x.length} vs ${y.length} bytes`;
      for (let i = 0; i < x.length; i++) {
        if (x[i] !== y[i]) return `checkpoint ${c} (substep ${(c + 1) * EVERY}) ${names[f]} byte ${i}`;
      }
    }
  }
  return "";
}

describe("the WASM collision (K1773)", () => {
  afterEach(() => setCollisionWasm(process.env.KNOT_COLLISION !== "js"));

  it("the committed collision.wasm is the one wasm/collision.ts builds (run `npm run build:wasm`)", async () => {
    const { binary } = await buildCollision();
    expect(Buffer.from(binary).equals(readFileSync(BINARY))).toBe(true);
  });

  it("is loaded for these tests", () => {
    expect(initCollisionWasm(readFileSync(BINARY))).toBe(true);
    setCollisionWasm(true);
    expect(collisionImpl()).toBe("wasm");
  });

  const reference = new Map<string, Uint8Array[][]>();
  const jsRun = (query: string): Uint8Array[][] => {
    if (!reference.has(query)) reference.set(query, run(query, Infinity));
    return reference.get(query)!;
  };
  for (const [name, query] of Object.entries(SCENES)) {
    it(`${name}: settle, drag and release agree with the JS byte for byte`, () => {
      expect(initCollisionWasm(readFileSync(BINARY))).toBe(true);
      const js = jsRun(query);
      expect(js.length).toBe(Math.floor((SETTLE + DRAG + AFTER) / EVERY));
      expect(firstDiff(js, run(query, 0))).toBe("");
      // Still the WASM at the end: no call trapped back to the JS.
      expect(collisionImpl()).toBe("wasm");
      expect(collisionInfo().error).toBe("");
    });
    // The app switches when the module is ready: mid-settle, or mid-drag.
    for (const from of [37, SETTLE + 61]) {
      it(`${name}: the WASM taking over at substep ${from} changes nothing`, () => {
        expect(initCollisionWasm(readFileSync(BINARY))).toBe(true);
        expect(firstDiff(jsRun(query), run(query, from))).toBe("");
      });
    }
    // K1816: each port alone, the other function on its JS.
    for (const only of ["collide", "repulse"] as const) {
      it(`${name}: the WASM ${only} alone agrees with the JS byte for byte`, () => {
        expect(initCollisionWasm(readFileSync(BINARY))).toBe(true);
        const other = only === "collide" ? "repulse" : "collide";
        setWasmFunction(other, false);
        try {
          expect(firstDiff(jsRun(query), run(query, 0))).toBe("");
        } finally {
          setWasmFunction(other, true);
        }
        expect(collisionInfo().error).toBe("");
      });
    }
  }

  it("a scene with kinks is among them (the repulsion's kinkOf path)", () => {
    for (const query of Object.values(SCENES)) jsRun(query);
    expect(Math.max(...kinkCount.values())).toBeGreaterThan(0);
  });
});

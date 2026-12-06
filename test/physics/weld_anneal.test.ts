// K1698 REGRESSION GUARD: the weld anneal (diag 1206 sleepers, stage 1).
//
// On master the graduated-friction weld reads the contact speed the
// limit cycle itself makes (0.03-0.07 at the awake sites, weld 0-0.09),
// so the coupling-vs-collision standoff pumps forever and some knots
// never sleep: 9 of 81 grid gestures and ?2gozcj from load. The anneal
// puts a floor under weldFactor rising 0 -> 1 over 2-6 sim-s after a
// release (15-19 sim-s after a build), cleared by a grab, which closes
// the dissipation channel once the knot has had kinetic time to relax
// (weld 1 from release was measured worse: contacts freeze before the
// knot relaxes). Grid set 1: 9 -> 3 awake, torn pairs 22 -> 13.
//
// The gesture below is grid_var.ts's recipe for ?31&gs=6 R3 F50, which
// never sleeps on master (awake past the 400-frame watch) and sleeps
// 6.48 s after release with the anneal, its 3 torn pairs closed.
import { describe, it, expect } from "vitest";
import { InThreadHost } from "../../src/physics/physics_host";
import { ParticleSystem } from "../../src/physics/particle_system";
import { generateLatticeKnotwork } from "../../src/core/lattice_grower";
import { fabricScene, fabricGraph } from "./fabric_scene";

// weldFactor, time, contactSpeedEma and grabGate are private; the ramp
// contract is checked through this view of the same fields (the tug
// tests read privates the same way).
const internals = (
  ps: ParticleSystem
): {
  time: number;
  contactSpeedEma: Float32Array;
  grabGate: Float32Array;
  weldFactor: (ci: number, temperature: number) => number;
} => ps as unknown as {
  time: number;
  contactSpeedEma: Float32Array;
  grabGate: Float32Array;
  weldFactor: (ci: number, temperature: number) => number;
};

describe("weld anneal ramp (K1698)", () => {
  it("floors the weld 15-19 s after a build, 2-6 s after a release; a grab clears it", () => {
    const graph = generateLatticeKnotwork({
      gridSize: 6,
      weaveDensity: 0.3,
      turnBias: 0.6,
      randSeed: 7,
    });
    const ps = new ParticleSystem(graph);
    const v = internals(ps);
    // Raw weld 0 everywhere (contact speed far above the weld band), so
    // weldFactor reads the anneal floor alone.
    v.contactSpeedEma.fill(1);
    v.grabGate.fill(1);
    const weld = (): number => v.weldFactor(0, 0);

    // Build ramp: nothing before 15 s, full weld from 19 s.
    v.time = 10;
    expect(weld()).toBe(0);
    v.time = 17;
    expect(weld()).toBeCloseTo(0.5, 9);
    v.time = 20;
    expect(weld()).toBe(1);

    // A grab clears the ramp (the held knot stays kinetic) and the
    // release restarts it: nothing for 2 s, full weld 4 s later.
    const p = 0;
    ps.grabAt(p, ps.positions[p * 2], ps.positions[p * 2 + 1]);
    expect(weld()).toBe(0);
    v.time = 22;
    ps.release();
    v.time = 23.5;
    expect(weld()).toBe(0);
    v.time = 25;
    expect(weld()).toBeCloseTo(0.25, 9);
    v.time = 29;
    expect(weld()).toBe(1);

    // Temperature agitation always wins: no weld, no anneal.
    expect(v.weldFactor(0, 1)).toBe(0);

    // K1698 decision (both restart the ramp, checked on the grids and
    // the load census): a K279 tug's end, and a host wake's
    // restartAnneal, each start a fresh release ramp.
    let chain = 0;
    ps.chains.forEach((c, i) => {
      if (c.length > ps.chains[chain].length) chain = i;
    });
    v.time = 40;
    expect(ps.tug(chain, 2.5, 8.5, 5.5, 1, 0.15)).toBeGreaterThan(0);
    v.time = 41;
    expect(weld()).toBe(0);
    v.time = 45;
    expect(weld()).toBeCloseTo(0.75, 9);
    v.time = 50;
    ps.restartAnneal();
    v.time = 51;
    expect(weld()).toBe(0);
    v.time = 55;
    expect(weld()).toBeCloseTo(0.75, 9);
  });
});

describe("weld anneal grid sleeper (K1698)", () => {
  it("?31&gs=6 R3 F50 sleeps after its drag, untorn", { timeout: 120000 }, () => {
    const { params, tuning } = fabricScene("?31&gs=6");
    const host = new InThreadHost();
    host.build(fabricGraph(params), params);
    const dt = 0.04;
    const frame = (): void => {
      if (!host.asleep) {
        host.frame(dt, tuning, performance.now(), true, 0);
        host.gateFrame(false);
      }
    };
    for (let f = 0; f < 10; f++) frame();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ps = host.view as any;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < ps.particleCount; i++) {
      cx += ps.positions[i * 2];
      cy += ps.positions[i * 2 + 1];
    }
    cx /= ps.particleCount;
    cy /= ps.particleCount;
    const p = ps.nearest(cx, cy, 5);
    const gx = ps.positions[p * 2];
    const gy = ps.positions[p * 2 + 1];
    host.grab(p, gx, gy);
    frame();
    const R = 3;
    const F = 50;
    for (let f = 0; f < F; f++) {
      const a = (f / F) * Math.PI * 4;
      const r = R * Math.min(1, f / (F / 4));
      host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a));
      frame();
    }
    host.release();
    const t0 = ps.simTime as number;
    let sleptAfter: number | null = null;
    for (let f = 0; f < 400; f++) {
      frame();
      if (host.asleep) {
        sleptAfter = +(ps.simTime - t0).toFixed(2);
        break;
      }
    }
    // Master: still awake after all 400 frames. Anneal: ~6.5 s.
    expect(sleptAfter).not.toBeNull();
    expect(sleptAfter!).toBeLessThan(10);

    // Bound-pair census at rest (grid_var.ts): no torn crossing.
    const chains = ps.chains as number[][];
    const pos = ps.positions as Float32Array;
    type Pass = { chain: number; ctrl: number };
    const bp = (P: Pass): [number, number] => {
      const ch = chains[P.chain];
      const m = ch.length;
      const i0 = Math.floor(P.ctrl);
      const t = P.ctrl - i0;
      const a = ch[((i0 % m) + m) % m];
      const b = ch[(((i0 + 1) % m) + m) % m];
      return [
        pos[a * 2] * (1 - t) + pos[b * 2] * t,
        pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t,
      ];
    };
    let torn = 0;
    for (const X of ps.crossings as Array<{ over: Pass; under: Pass }>) {
      const a = bp(X.over);
      const b = bp(X.under);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3) torn++;
    }
    expect(torn).toBe(0);
  });
});

// K1643 s11: test/quiescence.regression.test.ts's two scenes, run longer, per probe scheme, to tell a late transient
// from the loud attractor when the test's window (120-130 s post-wound, worst maxMove < 7e-2) fails.
//   node scripts/run_node.mjs .claude/probes/K1643s11/wound.ts <root> <postSec=240> <scheme>...   ("none" = master)
// Prints, per scheme: the realistic drag's re-sleep frame (the test's rule), then the pathological wound's worst
// maxMove per 10 s window after the wound.
import { resolve } from "node:path";

const [, , root, postArg, ...schemes] = process.argv;
const POST = +(postArg ?? 240);
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { generateLatticeKnotwork } = await import(/* @vite-ignore */ fsUrl("src/core/lattice_grower.ts"));
const { ParticleSystem, DEFAULT_TUNING } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const tuning = { ...DEFAULT_TUNING, slack: 0, drag: 0.5, smooth: 0.25 };
function makeSettled() {
  const graph = generateLatticeKnotwork({ gridSize: 12, weaveDensity: 0.35, turnBias: 0.7, randSeed: 2773729296 });
  const ps = new ParticleSystem(graph);
  for (let i = 0; i < 1200; i++) ps.step(1 / 32, tuning);
  return ps;
}
function dragSession(ps: InstanceType<typeof ParticleSystem>, radius: number): void {
  for (const p of [40, 400, 800]) {
    const px = ps.positions[p * 2];
    const py = ps.positions[p * 2 + 1];
    if (ps.grab(px, py, 1.5) < 0) continue;
    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 4;
      ps.dragTo(px + Math.cos(ang) * radius, py + Math.sin(ang) * radius * 0.8);
      ps.step(1 / 32, tuning);
    }
    ps.release();
    for (let i = 0; i < 16; i++) ps.step(1 / 32, tuning);
  }
}
// The chaos control: "<scheme>~<eps>~<salt>" nudges every coordinate of the settled knot by a fixed pseudo-random
// +-eps/2 (salted) before each drag session, as settle.ts's jit does at load.
function nudge(ps: InstanceType<typeof ParticleSystem>, eps: number, salt: number): void {
  if (!eps) return;
  const P = ps.positions;
  for (let i = 0; i < P.length; i++) P[i] += eps * (((Math.imul(i + salt, 2654435761) >>> 0) % 1000) / 1000 - 0.5);
}
for (const s of schemes) {
  const [sch, epsS, saltS] = s.split("~");
  const eps = +(epsS ?? 0), salt = +(saltS ?? 1);
  (globalThis as unknown as { __k1643s11?: string }).__k1643s11 = sch;
  const t0 = performance.now();
  const a = makeSettled();
  nudge(a, eps, salt);
  dragSession(a, 1.2);
  let quiet = 0, slept = -1;
  for (let f = 0; f < 1920; f++) {
    a.step(1 / 32, tuning);
    if (a.maxMove < 1.5e-2) quiet++; else quiet = 0;
    if (quiet > 45) { slept = f; break; }
  }
  const b = makeSettled();
  nudge(b, eps, salt);
  dragSession(b, 2.5);
  const win: string[] = [];
  let worst = 0, testWorst = 0;
  for (let f = 0; f < POST * 32; f++) {
    b.step(1 / 32, tuning);
    if (b.maxMove > worst) worst = b.maxMove;
    if (f >= 3840 && f < 4160 && b.maxMove > testWorst) testWorst = b.maxMove;
    if ((f + 1) % 320 === 0) { win.push(worst.toFixed(3)); worst = 0; }
  }
  console.log(`${s}: drag re-sleep frame ${slept} | wound test window worst ${testWorst.toFixed(3)} ${testWorst < 7e-2 ? "pass" : "FAIL"} | per 10 s: ${win.join(" ")} | ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}

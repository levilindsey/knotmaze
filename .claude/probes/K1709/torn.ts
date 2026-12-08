// K1709 stage 3: weld_anneal's ?31 R3 F50 case - which crossing rests torn, and the emergent rows near it.
//   node scripts/run_node.mjs .claude/probes/K1709/torn.ts <query> <R>:<F> [OWN0]
// The gesture is weld_anneal.test.ts's (10 frames, grab nearest the centroid, two circles, release,
// up to 400 frames). OWN0 needs the throwaway `__s3own` line in forces.ts ownsIntersection.
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const [, , query, gest, own0] = process.argv;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).__s3own = own0 ? false : undefined;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).__s3hold = process.env.HOLD0 ? 0 : undefined;
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
const frame = (): void => { if (!host.asleep) { host.frame(0.04, tuning, performance.now(), true, 0); host.gateFrame(false); } };
const [R, F] = gest.split(":").map(Number);
for (let f = 0; f < 10; f++) frame();
let cx = 0, cy = 0;
for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
cx /= ps.particleCount; cy /= ps.particleCount;
const gp = ps.nearest(cx, cy, 5);
const gx = ps.positions[gp * 2], gy = ps.positions[gp * 2 + 1];
host.grab(gp, gx, gy);
frame();
for (let f = 0; f < F; f++) {
  const a = (f / F) * Math.PI * 4; const r = R * Math.min(1, f / (F / 4));
  host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
}
host.release();
const t0 = ps.simTime;
let slept: number | null = null;
for (let f = 0; f < 400; f++) { frame(); if (host.asleep) { slept = +(ps.simTime - t0).toFixed(2); break; } }
const chains = ps.chains as number[][];
const pos = ps.positions as Float32Array;
type Pass = { chain: number; ctrl: number };
const bp = (P: Pass): [number, number] => {
  const ch = chains[P.chain]; const m = ch.length; const i0 = Math.floor(P.ctrl); const t = P.ctrl - i0;
  const a = ch[((i0 % m) + m) % m]; const b = ch[(((i0 + 1) % m) + m) % m];
  return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
};
const out: string[] = [];
(ps.crossings as Array<{ over: Pass; under: Pass }>).forEach((X, c) => {
  const a = bp(X.over), b = bp(X.under); const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (d > 0.3) {
    out.push(`X${c} over c${X.over.chain}:${X.over.ctrl.toFixed(2)} under c${X.under.chain}:${X.under.ctrl.toFixed(2)} d ${d.toFixed(2)} at ${((a[0] + b[0]) / 2).toFixed(2)},${((a[1] + b[1]) / 2).toFixed(2)}`);
    for (const e of ps.emergentCrossings as Array<{ over: Pass; under: Pass }>) {
      const ea = bp(e.over); const de = Math.hypot(ea[0] - (a[0] + b[0]) / 2, ea[1] - (a[1] + b[1]) / 2);
      if (de < 3) out.push(`  E over c${e.over.chain}:${e.over.ctrl.toFixed(2)} under c${e.under.chain}:${e.under.ctrl.toFixed(2)} at ${ea[0].toFixed(2)},${ea[1].toFixed(2)} (${de.toFixed(2)} away)`);
    }
  }
});
console.log(JSON.stringify({ query, gest, own0: !!own0, slept, emergent: (ps.emergentCrossings as unknown[]).length, torn: out.filter((l) => l.startsWith("X")).length }));
for (const l of out.slice(0, 30)) console.log(l);

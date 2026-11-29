// K1626 s7: the joint eyes of joint_crossing.test.ts (same recipe), with
// where each sits, so an eye can be re-picked on a moved maze by place.
//   node scripts/run_node.mjs .claude/probes/K1626/s7_eyes.ts <root> <query> [x y]
// Prints minW, slept, eye count, the smallest eye, and every eye sorted by
// distance from (x, y) (world units) when given, else by opening.
import { resolve } from "node:path";

const [, , rootArg, query, xs, ys] = process.argv;
const root = resolve(rootArg);
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl("src/physics/particle_system.ts"));
const { SleepGate, physicsQuiet } = await import(/* @vite-ignore */ fsUrl("src/physics/sleep_gate.ts"));
const { fabricScene, fabricGraph } = await import(/* @vite-ignore */ fsUrl("test/physics/fabric_scene.ts"));

const { params, tuning } = fabricScene(query);
const ps = new ParticleSystem(fabricGraph(params));
const gate = new SleepGate();
let slept = Infinity;
while (ps.simTime < 40) {
  const s0 = ps.simTime;
  ps.step(0.1, tuning);
  if (gate.frame(physicsQuiet(ps), ps.simTime - s0)) { slept = ps.simTime; break; }
}
const pos: Float32Array = ps.positions;
const chains: number[][] = ps.chains;
type Pass = { chain: number; ctrl: number };
const crossings = ps.crossings as Array<{ over: Pass; under: Pass }>;
const at = (c: number, f: number): [number, number] => {
  const ch = chains[c]; const n = ch.length; const i0 = Math.floor(f); const t = f - i0;
  const a = ch[((i0 % n) + n) % n]; const b = ch[(((i0 + 1) % n) + n) % n];
  return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
};
const chainOf = new Map<number, number>();
chains.forEach((ch, c) => ch.forEach((p) => chainOf.set(p, c)));
const slotOf = new Map<number, number>();
chains.forEach((ch) => ch.forEach((p, s) => slotOf.set(p, s)));
const groups = ps.fusedJunctions as number[][];
const jpos = groups.map((g) => {
  let x = 0, y = 0; for (const m of g) { x += pos[m * 2] / g.length; y += pos[m * 2 + 1] / g.length; }
  return [x, y] as [number, number];
});
let minW = Infinity;
groups.forEach((g, j) => {
  const jc = new Set(g.map((m) => chainOf.get(m)));
  for (const X of crossings) {
    if (!jc.has(X.over.chain) && !jc.has(X.under.chain)) continue;
    const a = at(X.over.chain, X.over.ctrl); const b = at(X.under.chain, X.under.ctrl);
    minW = Math.min(minW, Math.hypot((a[0] + b[0]) / 2 - jpos[j][0], (a[1] + b[1]) / 2 - jpos[j][1]) / tuning.threadWidth);
  }
});
const passesOn = (c: number): number[] => {
  const out: number[] = [];
  for (const X of crossings) { if (X.over.chain === c) out.push(X.over.ctrl); if (X.under.chain === c) out.push(X.under.ctrl); }
  return out;
};
const clear = (c: number, s: number, f: number): boolean =>
  !passesOn(c).some((v) => Math.abs(v - f) > 1e-9 && (v - s) * (f - v) > 0);
const line = (c: number, s: number, f: number): Array<[number, number]> =>
  Array.from({ length: 25 }, (_, k) => at(c, s + ((f - s) * k) / 24));
const toLine = (p: [number, number], Q: Array<[number, number]>): number => {
  let m = Infinity;
  for (let i = 0; i + 1 < Q.length; i++) {
    const [ux, uy] = Q[i]; const dx = Q[i + 1][0] - ux; const dy = Q[i + 1][1] - uy; const L = dx * dx + dy * dy;
    const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - ux) * dx + (p[1] - uy) * dy) / L));
    m = Math.min(m, Math.hypot(p[0] - ux - t * dx, p[1] - uy - t * dy));
  }
  return m;
};
const eyes: Array<Record<string, unknown>> = [];
groups.forEach((group, j) => {
  crossings.forEach((X, x) => {
    const [sa, sb] = [X.over, X.under].map((P) => {
      let best: number | null = null;
      for (const m of group) {
        if (chainOf.get(m) !== P.chain) continue;
        const s = slotOf.get(m) as number;
        if (Math.abs(P.ctrl - s) <= 8 && (best === null || Math.abs(P.ctrl - s) < Math.abs(P.ctrl - best))) best = s;
      }
      return best;
    });
    if (sa === null || sb === null || (X.over.chain === X.under.chain && sa === sb)) return;
    if (!clear(X.over.chain, sa, X.over.ctrl) || !clear(X.under.chain, sb, X.under.ctrl)) return;
    const A = line(X.over.chain, sa, X.over.ctrl); const B = line(X.under.chain, sb, X.under.ctrl);
    const open = Math.max(...A.map((p) => toLine(p, B)), ...B.map((p) => toLine(p, A)));
    const xa = at(X.over.chain, X.over.ctrl);
    eyes.push({
      id: `J${j}xX${x}`, open: +(open / tuning.threadWidth).toFixed(3), arms: group.length,
      jx: +jpos[j][0].toFixed(2), jy: +jpos[j][1].toFixed(2), xx: +xa[0].toFixed(2), xy: +xa[1].toFixed(2),
      armLen: [Math.abs(X.over.ctrl - (sa as number)).toFixed(1), Math.abs(X.under.ctrl - (sb as number)).toFixed(1)],
      self: X.over.chain === X.under.chain,
    });
  });
});
const px = xs === undefined ? NaN : +xs; const py = ys === undefined ? NaN : +ys;
if (!Number.isNaN(px)) eyes.sort((a, b) => Math.hypot(+a.jx! - px, +a.jy! - py) - Math.hypot(+b.jx! - px, +b.jy! - py));
else eyes.sort((a, b) => +a.open! - +b.open!);
const vals = eyes.map((e) => +e.open!);
console.log(JSON.stringify({ query, slept: +slept.toFixed(2), minW: +minW.toFixed(3), eyes: eyes.length, minEye: Math.min(...vals), tw: tuning.threadWidth }));
for (const e of eyes.slice(0, +(process.env.N ?? 12))) console.log(JSON.stringify(e));

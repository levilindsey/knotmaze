// diag1206 lane D: SAME-STATE switches on a never-sleeping gesture (K1638 s6_circle recipe).
// Rebuilds the gesture, settles SETTLE frames after release, then (if still awake) applies one
// variant and runs up to RUN frames, reporting when it sleeps and what the crossings look like.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/diag1206/sleepers/variant.ts <query> <R> <F> <variant> [SETTLE=1500] [RUN=750]
// Variants: control | weld1 (weldFactor = 1) | sticky (global static contacts, ignores the
// violation gate) | yieldAlways (coupling yields under clamp lag in fallback too) |
// tornCut=<T> (no coupling at a crossing whose clamp lag exceeds T) | skip=<n> (same-chain
// collision skip) | drag=<d> (tuning.drag). The src side reads globalThis.__diag (throwaway
// hooks in the diag worktree, never committed).
import { InThreadHost } from "../../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../../test/physics/fabric_scene";

const [, , query, r0, f0, variant, s0, n0] = process.argv;
const SETTLE = +(s0 ?? 1500), RUN = +(n0 ?? 750);
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const dt = 0.04;
const frame = (): void => { if (!host.asleep) { host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false); } };
for (let f = 0; f < 10; f++) frame();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
let cx = 0, cy = 0;
for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
cx /= ps.particleCount; cy /= ps.particleCount;
// R = "load": no gesture at all (a load settle that never sleeps, e.g. K372's ?2gozcj).
const LOAD = r0 === "load";
const GR = LOAD ? 0 : +(r0 ?? 3), GF = +(f0 ?? 40);
if (!LOAD) {
  const gp = ps.nearest(cx, cy, 5);
  const gx = ps.positions[gp * 2], gy = ps.positions[gp * 2 + 1];
  host.grab(gp, gx, gy);
  frame();
  for (let f = 0; f < GF; f++) {
    const a = (f / GF) * Math.PI * 4; const r = GR * Math.min(1, f / (GF / 4));
    host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
  }
  host.release();
}
const t0 = LOAD ? 0 : ps.simTime;
for (let f = 0; f < SETTLE && !host.asleep; f++) frame();
const out: Record<string, unknown> = { query, R: LOAD ? "load" : GR, F: GF, variant };
if (host.asleep) { out.sleptBeforeVariant = +(ps.simTime - t0).toFixed(2); console.log(JSON.stringify(out)); process.exit(0); }

const chains = ps.chains as number[][];
type Pass = { chain: number; ctrl: number; clampLag?: number; intersected?: boolean; jnPrevCtrl?: number; jnNextCtrl?: number };
const crossings = ps.crossings as Array<{ over: Pass; under: Pass }>;
const bp = (P: Pass): [number, number] => {
  const ch = chains[P.chain]; const m = ch.length; const i0 = Math.floor(P.ctrl); const t = P.ctrl - i0;
  const a = ch[((i0 % m) + m) % m], b = ch[(((i0 + 1) % m) + m) % m]; const pos = ps.positions as Float32Array;
  return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
};
const census = (): Record<string, unknown> => {
  let maxLag = 0, maxLagC = -1, maxSep = 0, maxSepC = -1, torn = 0, lagged = 0;
  crossings.forEach((X, c) => {
    const lag = Math.max(X.over.clampLag ?? 0, X.under.clampLag ?? 0);
    const a = bp(X.over), b = bp(X.under); const sep = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (lag > maxLag) { maxLag = lag; maxLagC = c; }
    if (sep > maxSep) { maxSep = sep; maxSepC = c; }
    if (sep > 0.3) torn++;
    if (lag > 0.5) lagged++;
  });
  const X = crossings[maxLagC];
  // What holds the lagged pass: its jn records and its nearest neighbour pass on the same chain.
  const why = (P: Pass): string => {
    const len = chains[P.chain].length; let nb = 1e9, nbX = -1;
    crossings.forEach((Y, c) => { for (const Q of [Y.over, Y.under]) { if (Q === P || Q.chain !== P.chain) continue;
      const d = Math.abs(Q.ctrl - P.ctrl) % len; const dd = Math.min(d, len - d); if (dd < nb) { nb = dd; nbX = c; } } });
    return `c${P.chain}@${P.ctrl.toFixed(2)} lag${(P.clampLag ?? 0).toFixed(2)} jn${P.jnPrevCtrl ?? ""}/${P.jnNextCtrl ?? ""} nb X${nbX}@${nb.toFixed(2)}`;
  };
  return {
    clamp: X ? `o ${why(X.over)} | u ${why(X.under)}` : "",
    maxLag: +maxLag.toFixed(3), maxLagX: maxLagC, int: X ? `${X.over.intersected ? 1 : 0}${X.under.intersected ? 1 : 0}` : "",
    maxSep: +maxSep.toFixed(3), maxSepX: maxSepC, torn, lagged, maxMove: +ps.maxMove.toFixed(4), viol: ps.violationList.n,
  };
};
out.before = census();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const g = globalThis as any;
g.__diag = {};
for (const part of variant.split("+")) {
  const [vn, vv] = part.split("=");
  if (vn === "weld1") ps.weldFactor = (): number => 1;
  else if (vn === "sticky") g.__diag.sticky = true;
  else if (vn === "yieldAlways") g.__diag.yieldAlways = true;
  else if (vn === "tornCut") g.__diag.tornCut = +vv;
  else if (vn === "skip") g.__diag.skip = +vv;
  else if (vn === "drag") tuning.drag = +vv;
}
const t1 = ps.simTime;
const trace: number[] = [];
let slept: number | null = null;
for (let f = 0; f < RUN; f++) {
  frame();
  if (f % 125 === 124) trace.push(+ps.maxMove.toExponential(1));
  if (host.asleep) { slept = +(ps.simTime - t1).toFixed(2); break; }
}
out.slept = slept;
out.after = census();
out.trace = trace;
console.log(JSON.stringify(out));

// diag1206 lane D: the K1638 81-gesture grid (grid.ts recipe) with a candidate repair switched on,
// plus a look census at the end (bound-pair separation of every crossing).
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/diag1206/sleepers/grid_var.ts <variant> [MAXF=400] [shard=0] [nShards=1] [set=1]
// Variants ('+'-joined): control | skip=<n> (same-chain collision skip, from build: the K595 proxy)
// | anneal=<t0>:<t1> (after release, a weld floor rising 0 -> 1 between t0 and t1 sim-s)
// | weld1 (weld 1 from release). set=2 is grid2.ts's second seed set.
import { InThreadHost } from "../../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../../test/physics/fabric_scene";

const variant = process.argv[2] ?? "control";
const MAXF = +(process.argv[3] ?? 400);
const SH = +(process.argv[4] ?? 0), NSH = +(process.argv[5] ?? 1), SET = +(process.argv[6] ?? 1);
const LINKS1 = SET === 1 ? ["?7&gs=6", "?11&gs=6", "?13&gs=6"] : [];
const LINKS2 = SET === 1 ? ["?17&gs=6", "?19&gs=6", "?23&gs=6", "?29&gs=6", "?31&gs=6", "?37&gs=6"] : ["?41&gs=6", "?43&gs=6", "?47&gs=6", "?53&gs=6"];
const jobs: Array<{ q: string; R: number; F: number }> = [];
for (const q of LINKS1) for (const R of [2, 3, 3.5]) for (const F of [30, 40, 50]) jobs.push({ q, R, F });
for (const q of LINKS2) for (const R of [2.5, 3, 3.5]) for (const F of [30, 40, 50]) jobs.push({ q, R, F });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const g = globalThis as any;
let anneal: [number, number] | null = null, weld1 = false;
g.__diag = {};
for (const part of variant.split("+")) {
  const [vn, vv] = part.split("=");
  if (vn === "skip") g.__diag.skip = +vv;
  else if (vn === "anneal") anneal = vv.split(":").map(Number) as [number, number];
  else if (vn === "weld1") weld1 = true;
}

jobs.forEach(({ q, R, F }, idx) => {
  if (idx % NSH !== SH) return;
  const { params, tuning } = fabricScene(q);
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
  const p = ps.nearest(cx, cy, 5);
  const gx = ps.positions[p * 2], gy = ps.positions[p * 2 + 1];
  host.grab(p, gx, gy);
  frame();
  for (let f = 0; f < F; f++) {
    const a = (f / F) * Math.PI * 4; const r = R * Math.min(1, f / (F / 4));
    host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
  }
  host.release();
  const t0 = ps.simTime;
  if (anneal || weld1) {
    const orig = Object.getPrototypeOf(ps).weldFactor as (ci: number, t: number) => number;
    ps.weldFactor = function (ci: number, t: number): number {
      const s = ps.simTime - t0;
      const floor = weld1 ? 1 : Math.max(0, Math.min(1, (s - anneal![0]) / (anneal![1] - anneal![0])));
      return Math.max(orig.call(this, ci, t), floor);
    };
  }
  let sleptAfter: number | null = null;
  for (let f = 0; f < MAXF; f++) {
    frame();
    if (host.asleep) { sleptAfter = +(ps.simTime - t0).toFixed(2); break; }
  }
  // look census: bound-pair separation (linear binding points) at the end state
  const chains = ps.chains as number[][];
  const pos = ps.positions as Float32Array;
  type Pass = { chain: number; ctrl: number; clampLag?: number };
  const bp = (P: Pass): [number, number] => {
    const ch = chains[P.chain]; const m = ch.length; const i0 = Math.floor(P.ctrl); const t = P.ctrl - i0;
    const a = ch[((i0 % m) + m) % m], b = ch[(((i0 + 1) % m) + m) % m];
    return [pos[a * 2] * (1 - t) + pos[b * 2] * t, pos[a * 2 + 1] * (1 - t) + pos[b * 2 + 1] * t];
  };
  let maxSep = 0, torn = 0, maxLag = 0;
  for (const X of ps.crossings as Array<{ over: Pass; under: Pass }>) {
    const a = bp(X.over), b = bp(X.under); const s = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (s > maxSep) maxSep = s; if (s > 0.3) torn++;
    maxLag = Math.max(maxLag, X.over.clampLag ?? 0, X.under.clampLag ?? 0);
  }
  console.log(JSON.stringify({
    variant, q, R, F, sleptAfter, maxMove: +ps.maxMove.toExponential(2), riders: ps.ridersPending,
    maxSep: +maxSep.toFixed(3), torn, maxLag: +maxLag.toFixed(2),
  }));
});

// K1626 s6: physics_host.test.ts's "25 fps, the remainder carried" case on the in-thread host alone
// (the worker is bit-identical to it): `?7&gs=6`, 10 frames of 0.04 s, a violent circle (grab at the
// centroid, radius ramping to 3 world, two turns over 40 frames), then frames until the gate sleeps.
// Prints, per second of sim after the release, the sleep gate's inputs: riders (violationList rows,
// each with its nearest fused joint and the arc gap), maxMove, contactsStatic.
//   node scripts/run_node.mjs .claude/probes/K1626/s6_circle.ts <root> [query] [frames=1200]
import { resolve } from "node:path";
const [, , rootArg, q0, f0] = process.argv;
const root = resolve(rootArg ?? ".");
const query = q0 ?? "?7&gs=6";
const MAXF = +(f0 ?? 1200);
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { InThreadHost } = await import(fsUrl("src/physics/physics_host.ts"));
const { fabricScene, fabricGraph } = await import(fsUrl("test/physics/fabric_scene.ts")); // K1626 s7: the root's (its own src/core)
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const dt = 0.04;
const frame = (): void => { if (!host.asleep) { host.frame(dt, tuning, performance.now(), true, 0); host.gateFrame(false); } };
for (let f = 0; f < 10; f++) frame();
const ps = host.view;
let cx = 0, cy = 0;
for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
cx /= ps.particleCount; cy /= ps.particleCount;
const p = ps.nearest(cx, cy, 5);
const gx = ps.positions[p * 2], gy = ps.positions[p * 2 + 1];
host.grab(p, gx, gy);
frame();
const GR = +(process.env.R ?? 3), GF = +(process.env.F ?? 40); // env R, F: the circle's radius and frames (the test: 3, 40)
for (let f = 0; f < GF; f++) {
  const a = (f / GF) * Math.PI * 4; const r = GR * Math.min(1, f / (GF / 4));
  host.dragTo(gx + r * Math.cos(a), gy + r * Math.sin(a)); frame();
}
host.release();
const t0 = ps.simTime;
const fused: number[][] = (ps.fusedJunctions ?? []).map((g: ArrayLike<number>) => Array.from(g));
const near = (x: number, y: number): string => {
  let best = 1e9, bj = -1;
  fused.forEach((g, j) => { for (const m of g) { const d = Math.hypot(ps.positions[m * 2] - x, ps.positions[m * 2 + 1] - y); if (d < best) { best = d; bj = j; } } });
  return `J${bj}@${(best / tuning.threadWidth).toFixed(2)}w`;
};
console.log(`${query} particles ${ps.particleCount} X ${ps.crossings.length} J ${fused.length} tw ${tuning.threadWidth} grab p${p}`);
let lastSec = -1;
for (let f = 0; f < MAXF; f++) {
  if (host.asleep) { console.log(`asleep at frame ${f} after release, sim ${(ps.simTime - t0).toFixed(2)} s after`); break; }
  const before = Float32Array.from(ps.positions);
  frame();
  let hot = -1, hm = 0; for (let i = 0; i < ps.particleCount; i++) { const d = Math.hypot(ps.positions[i * 2] - before[i * 2], ps.positions[i * 2 + 1] - before[i * 2 + 1]); if (d > hm) { hm = d; hot = i; } }
  const s = Math.floor(ps.simTime - t0);
  if (s !== lastSec && !process.env.QUIET) {
    lastSec = s;
    const vl = (ps as any).violationList; const v: ArrayLike<number> = vl.data.slice(0, vl.n * 3);
    const rows: string[] = [];
    for (let k = 0; k + 2 < v.length; k += 3) rows.push(`(${(+v[k]).toFixed(2)},${(+v[k + 1]).toFixed(2)}) dep ${(+v[k + 2]).toFixed(3)} ${near(+v[k], +v[k + 1])}`);
    console.log(`t+${s} riders ${v.length / 3} maxMove ${(ps.maxMove ?? NaN).toExponential(2)} static ${ps.contactsStatic} emergent ${ps.emergentCrossings?.length ?? 0} hot p${hot} c${ps.chainOf?.[hot]} k${ps.ctrlOf?.[hot]?.toFixed?.(1) ?? ""} moved ${hm.toExponential(2)} at (${ps.positions[hot * 2].toFixed(2)},${ps.positions[hot * 2 + 1].toFixed(2)}) ${near(ps.positions[hot * 2], ps.positions[hot * 2 + 1])} ${rows.join(" ; ")}`);
  }
}
if (!process.env.QUIET) {
  // The crossings near each fused joint: pass, ctrl, the jn records, arc to the joint (ctrl) and jnSep.
  const chains: number[][] = (ps as any).chains;
  const slot = new Map<number, [number, number]>(); chains.forEach((ch, c) => ch.forEach((q, k) => slot.set(q, [c, k])));
  const pt = (c: number, f: number): [number, number] => { const ch = chains[c]; const k = Math.floor(f) % ch.length; const a = ch[k], b = ch[(k + 1) % ch.length]; const u = f - Math.floor(f); return [ps.positions[a * 2] * (1 - u) + ps.positions[b * 2] * u, ps.positions[a * 2 + 1] * (1 - u) + ps.positions[b * 2 + 1] * u]; };
  console.log(`jnSep ${(ps as any).jnSep} hot-chain slots: p36 ${slot.get(36)} p37 ${slot.get(37)} p286 ${slot.get(286)} p284 ${slot.get(284)}`);
  fused.forEach((g, j) => console.log(`J${j} members ${g.map((m) => `${m}=${slot.get(m)}`).join(" ")}`));
  ps.crossings.forEach((x: any, i: number) => {
    for (const [nm, pp] of [["over", x.over], ["under", x.under]] as const) {
      const [px, py] = pt(pp.chain, pp.ctrl);
      const nj = near(px, py);
      if (+nj.split("@")[1].replace("w", "") < 3) console.log(`X${i} ${nm} c${pp.chain} ctrl ${pp.ctrl.toFixed(2)} prev ${pp.jnPrevCtrl?.toFixed?.(2)} next ${pp.jnNextCtrl?.toFixed?.(2)} lag ${pp.clampLag?.toFixed?.(3)} at (${px.toFixed(2)},${py.toFixed(2)}) ${nj}`);
    }
  });
}
if (!host.asleep) console.log(`NOT asleep after ${MAXF} frames (${(ps.simTime - t0).toFixed(1)} s)`);

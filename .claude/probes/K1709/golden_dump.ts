// K1709: a golden link's settled state, for the before | after table. Builds <query> (fabric,
// in-thread host), runs 0.04 s frames until the host sleeps (cap 60 sim-s), writes the positions
// (Float32, x y per particle) to <out.bin> and prints the sleep time. Run it in each checkout, then
//   node scripts/run_node.mjs .claude/probes/K1709/golden_dump.ts <query> <out.bin>
//   node scripts/run_node.mjs .claude/probes/K1709/golden_dump.ts --cmp <a.bin> <b.bin> <query>
// --cmp prints max and mean particle displacement (world and thread widths) and where the max sits.
import { readFileSync, writeFileSync } from "node:fs";
import { InThreadHost } from "../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";

const args = process.argv.slice(2);
const mean = (s: number, n: number): number => s / n;
const DT = +(process.env.DT ?? 0.04); // s2b: frame dt (the page's rAF is ~1/60)
const build = (query: string) => {
  const { params, tuning } = fabricScene(query);
  const host = new InThreadHost();
  host.build(fabricGraph(params), params);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { host, ps: host.view as any, tuning };
};
if (args[0] === "--cmp") {
  const [, a, b, query] = args;
  const A = new Float32Array(readFileSync(a).buffer.slice(0)), B = new Float32Array(readFileSync(b).buffer.slice(0));
  const { ps, tuning } = build(query);
  let max = 0, at = 0, sum = 0;
  const n = A.length / 2;
  for (let p = 0; p < n; p++) {
    const d = Math.hypot(A[p * 2] - B[p * 2], A[p * 2 + 1] - B[p * 2 + 1]);
    sum += d; if (d > max) { max = d; at = p; }
  }
  // The same with the centroid shift removed (the sim centers the knot gently, so a changed rest
  // shape can also translate the whole knot).
  let dx = 0, dy = 0;
  for (let p = 0; p < n; p++) { dx += B[p * 2] - A[p * 2]; dy += B[p * 2 + 1] - A[p * 2 + 1]; }
  dx /= n; dy /= n;
  let maxC = 0, atC = 0, sumC = 0, over = 0;
  const tw = tuning.threadWidth;
  for (let p = 0; p < n; p++) {
    const d = Math.hypot(A[p * 2] + dx - B[p * 2], A[p * 2 + 1] + dy - B[p * 2 + 1]);
    sumC += d; if (d > maxC) { maxC = d; atC = p; }
    if (d > 0.25 * tw) over++;
  }
  // And with the best rigid rotation about the centroids removed too (2D Kabsch).
  let ax0 = 0, ay0 = 0;
  for (let p = 0; p < n; p++) { ax0 += A[p * 2]; ay0 += A[p * 2 + 1]; }
  ax0 /= n; ay0 /= n;
  const bx0 = ax0 + dx, by0 = ay0 + dy;
  let sCross = 0, sDot = 0;
  for (let p = 0; p < n; p++) {
    const ax = A[p * 2] - ax0, ay = A[p * 2 + 1] - ay0, bx = B[p * 2] - bx0, by = B[p * 2 + 1] - by0;
    sCross += ax * by - ay * bx; sDot += ax * bx + ay * by;
  }
  const th = Math.atan2(sCross, sDot), cs = Math.cos(th), sn = Math.sin(th);
  let maxR = 0, sumR = 0, overR = 0;
  for (let p = 0; p < n; p++) {
    const ax = A[p * 2] - ax0, ay = A[p * 2 + 1] - ay0;
    const d = Math.hypot(bx0 + cs * ax - sn * ay - B[p * 2], by0 + sn * ax + cs * ay - B[p * 2 + 1]);
    sumR += d; if (d > maxR) maxR = d; if (d > 0.25 * tw) overR++;
  }
  const r = (v: number, k = 4): number => +v.toFixed(k);
  console.log(JSON.stringify({ rigid: { rotDeg: r((th * 180) / Math.PI, 3), maxR: r(maxR), maxRW: r(maxR / tw, 3), meanR: r(sumR / n), meanRW: r(sumR / n / tw), overQuarterW: overR } }));
  const top = ps.topology;
  console.log(JSON.stringify({ query, n, nB: B.length / 2, tw, max: r(max), maxW: r(max / tw, 3), mean: r(mean(sum, n)), meanW: r(sum / n / tw), at, atChain: top.chainOf[at], atSlot: top.ctrlOf[at], shift: [r(dx, 3), r(dy, 3)], maxC: r(maxC), maxCW: r(maxC / tw, 3), meanC: r(sumC / n), meanCW: r(sumC / n / tw), overQuarterW: over, atC, atCChain: top.chainOf[atC], atCSlot: top.ctrlOf[atC], xyA: [r(A[atC * 2], 2), r(A[atC * 2 + 1], 2)] }));
} else {
  const [query, out] = args;
  const { host, ps, tuning } = build(query);
  let slept: number | null = null;
  while (ps.simTime < 60) {
    host.frame(DT, tuning, performance.now(), true, 0); host.gateFrame(false);
    if (host.asleep) { slept = +ps.simTime.toFixed(2); break; }
  }
  writeFileSync(out, Buffer.from(Float32Array.from((ps.positions as Float32Array).subarray(0, ps.particleCount * 2)).buffer));
  console.log(JSON.stringify({ query, sleptAt: slept, n: ps.particleCount, maxMove: +ps.maxMove.toFixed(4) }));
}

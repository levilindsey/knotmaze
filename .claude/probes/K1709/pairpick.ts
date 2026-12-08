// K1709 s2b: where a golden's layout changed in SHAPE, not just place. Reads two settled states
// (golden_dump.ts bins: a = base, b = new), removes the best rigid motion (centroid shift + 2D Kabsch
// rotation), and prints the particles that moved most after it, at least <sep> world apart, each with
// its own position in BOTH states: a crop pair centred on those follows the same thread.
//   node scripts/run_node.mjs .claude/probes/K1709/pairpick.ts <a.bin> <b.bin> <query> [k=5] [sep=2]
import { readFileSync } from "node:fs";
import { fabricScene, fabricGraph } from "../../../test/physics/fabric_scene";
import { InThreadHost } from "../../../src/physics/physics_host";

const [a, b, query, kA, sepA] = process.argv.slice(2);
const K = +(kA ?? 5), SEP = +(sepA ?? 2);
const A = new Float32Array(readFileSync(a).buffer.slice(0)), B = new Float32Array(readFileSync(b).buffer.slice(0));
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const top = (host.view as any).topology;
const n = A.length / 2, tw = tuning.threadWidth;
let ax0 = 0, ay0 = 0, bx0 = 0, by0 = 0;
for (let p = 0; p < n; p++) { ax0 += A[p * 2]; ay0 += A[p * 2 + 1]; bx0 += B[p * 2]; by0 += B[p * 2 + 1]; }
ax0 /= n; ay0 /= n; bx0 /= n; by0 /= n;
let sC = 0, sD = 0;
for (let p = 0; p < n; p++) {
  const ax = A[p * 2] - ax0, ay = A[p * 2 + 1] - ay0, bx = B[p * 2] - bx0, by = B[p * 2 + 1] - by0;
  sC += ax * by - ay * bx; sD += ax * bx + ay * by;
}
const th = Math.atan2(sC, sD), cs = Math.cos(th), sn = Math.sin(th);
const res = new Float64Array(n);
for (let p = 0; p < n; p++) {
  const ax = A[p * 2] - ax0, ay = A[p * 2 + 1] - ay0;
  res[p] = Math.hypot(bx0 + cs * ax - sn * ay - B[p * 2], by0 + sn * ax + cs * ay - B[p * 2 + 1]);
}
const order = [...Array(n).keys()].sort((x, y) => res[y] - res[x]);
const picks: number[] = [];
for (const p of order) {
  if (picks.length >= K) break;
  if (picks.every((q) => Math.hypot(A[p * 2] - A[q * 2], A[p * 2 + 1] - A[q * 2 + 1]) >= SEP)) picks.push(p);
}
const f = (v: number): string => v.toFixed(2);
console.log(JSON.stringify({ rotDeg: +((th * 180) / Math.PI).toFixed(3), tw }));
for (const p of picks) {
  console.log(`c${top.chainOf[p]}:${top.ctrlOf[p]} residual ${res[p].toFixed(3)} (${(res[p] / tw).toFixed(2)} w) base ${f(A[p * 2])},${f(A[p * 2 + 1])} new ${f(B[p * 2])},${f(B[p * 2 + 1])}`);
}

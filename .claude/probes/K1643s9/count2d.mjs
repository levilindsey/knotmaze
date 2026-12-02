// K1643 s9: of the pairs that reach the 2D solve, how many end 2D-far (d2dPair >= minDist), and how many of
// those the along-axis slab bounds would catch before the solve: seg2's two ends both beyond seg1's projection
// on d1 by gapMax (or seg1's on d2). BAD = a flagged pair that ends near (must be 0). Splices counters into
// pmicro's compiled candidate.
//   node .claude/probes/K1643s9/count2d.mjs <outDir> [only=A,D,L] [compiled=forces_C.mjs]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deserialize } from "node:v8";

const [, , outDir, onlyArg, compArg] = process.argv;
const ONLY = (onlyArg ?? "A,D,L").split(",");
let src = readFileSync(join(outDir, compArg ?? "forces_C.mjs"), "utf8");
const splice = (find, repl, name) => {
  if (!src.includes(find)) throw new Error(`${name}: no match`);
  src = src.replace(find, repl);
};
splice(
  "const denom = a * e - b * b;",
  `{ const C = globalThis.__C; C.solve++;
     const g = minDist + 1e-6, g2 = g * g;
     const c0 = -c, c1 = b - c; // (p2 - p1) . d1, (p2 + d2 - p1) . d1
     const s1 = (c0 > a && c1 > a && (c0 - a) * (c0 - a) > g2 * a && (c1 - a) * (c1 - a) > g2 * a) ||
       (c0 < 0 && c1 < 0 && c0 * c0 > g2 * a && c1 * c1 > g2 * a);
     const f0 = f, f1 = f + b; // (p1 - p2) . d2, (p1 + d1 - p2) . d2
     const s2 = (f0 > e && f1 > e && (f0 - e) * (f0 - e) > g2 * e && (f1 - e) * (f1 - e) > g2 * e) ||
       (f0 < 0 && f1 < 0 && f0 * f0 > g2 * e && f1 * f1 > g2 * e);
     globalThis.__F = { s1, s2 };
   }
   const denom = a * e - b * b;`,
  "solve"
);
splice(
  "if (d2dPair >= minDist)",
  `{ const F = globalThis.__F, C = globalThis.__C; const any = F.s1 || F.s2;
     if (any && d2dPair < minDist) C.BAD++;
     if (d2dPair >= minDist) { C.far2d++; if (F.s1) C.s1++; if (F.s2) C.s2++; if (any) C.any++; } }
   if (d2dPair >= minDist)`,
  "far2d"
);
const file = join(outDir, "forces_cnt2d.mjs");
writeFileSync(file, src);
const fn = (await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`)).applySegmentCollision;
for (const name of ONLY) {
  const recs = deserialize(readFileSync(join(outDir, `cap_${name}.bin`)));
  const C = (globalThis.__C = { solve: 0, far2d: 0, s1: 0, s2: 0, any: 0, BAD: 0 });
  for (const r of recs) {
    fn(r.positions.slice(), r.zPos.slice(), r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness,
      r.contacts, r.passCover,
      r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
      r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined, r.jnCover, r.anchored);
  }
  const per = Object.entries(C).map(([k, v]) => `${k} ${Math.round(v / recs.length)}`).join(", ");
  console.log(`${name} per pass: ${per}`);
}

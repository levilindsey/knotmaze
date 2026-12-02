// K1643 s8: per-pass counts of the candidate walk's stages on the captured passes, from the compiled candidate
// K1643 s9 copy: optional 3rd arg names the compiled file (default forces_C.mjs); counts band rechecks too.
// (pmicro.mjs writes <outDir>/forces_C.mjs) with counters spliced in by text. Run pmicro first.
//   node .claude/probes/K1643s8/count.mjs <outDir> [only=A,D,L]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deserialize } from "node:v8";

const [, , outDir, onlyArg] = process.argv;
const ONLY = (onlyArg ?? "A,D,L").split(",");
let src = readFileSync(join(outDir, process.argv[4] ?? "forces_C.mjs"), "utf8");
const splice = (find, repl, name) => {
  const n = src.split(find).length - 1;
  // The first match: applySegmentCollision precedes applyRepulsion, which repeats some lines.
  if (n < 1) throw new Error(`${name}: no match for ${JSON.stringify(find)}`);
  src = src.replace(find, repl);
};
splice("const cb = cell * 4;", "__C.cell++; const cb = cell * 4;", "cell");
splice("const bk = k * 4;", "__C.k++; const bk = k * 4;", "k");
splice("const j = entries[k];", "__C.box++; const j = entries[k];", "box");
splice("const j2 = next[j];", "__C.solve++; const j2 = next[j];", "solve");
splice("if (par > 0 && d2d < minDist * par && d2d > 1e-9) {", "if (par > 0 && d2d < minDist * par && d2d > 1e-9) { __C.floor++;", "floor");
splice("if (d2dPair >= minDist)", "if (d2dPair >= minDist && ++__C.far2d)", "far2d");
splice("if (dist >= minDist)", "if (dist >= minDist && ++__C.far3d)", "far3d");
splice("const k = walk.kOf[s];", "__C.refresh++; const k = walk.kOf[s];", "refresh");
if (src.includes("const jn = next[j];")) splice("const jn = next[j];", "__C.band++; const jn = next[j];", "band");
splice("while (k0 < kEnd && entries[k0] <= i)", "while (k0 < kEnd && entries[k0] <= i && ++__C.adv)", "adv");
const file = join(outDir, "forces_cnt.mjs");
writeFileSync(file, src);
const fn = (await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`)).applySegmentCollision;
for (const name of ONLY) {
  const recs = deserialize(readFileSync(join(outDir, `cap_${name}.bin`)));
  const C = (globalThis.__C = { cell: 0, k: 0, box: 0, solve: 0, floor: 0, far2d: 0, far3d: 0, refresh: 0, adv: 0 });
  for (const r of recs) {
    fn(r.positions.slice(), r.zPos.slice(), r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness,
      r.contacts, r.passCover,
      r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
      r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined, r.jnCover, r.anchored);
  }
  const per = Object.entries(C).map(([k, v]) => `${k} ${Math.round(v / recs.length)}`).join(", ");
  console.log(`${name} per pass: ${per}`);
}

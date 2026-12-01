// K1643 s8: applySegmentCollision alone in plain Node (no Vite), on passes capture.ts recorded.
// Each root's src/physics/forces.ts is compiled with typescript.transpileModule to <outDir>/forces_<tag>.mjs (kept, so a CPU
// profile's line ticks map onto a file you can read). Exactness: positions, zPos, emergent rows and violation
// rows bit-identical after every pass, C against M. Timing: only the calls, rounds alternating M C / C M.
//   node .claude/probes/K1643s8/pmicro.mjs <outDir> <rootM> <rootC> [rounds=5] [only=A,D,L] [arms=MC]
// arms=M (or C) times one arm only (for --cpu-prof).
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deserialize } from "node:v8";
import { createRequire } from "node:module";

const [, , outDir, rootM, rootC, roundsArg, onlyArg, armsArg] = process.argv;
const ROUNDS = +(roundsArg ?? 5);
const ONLY = (onlyArg ?? "A,D,L").split(",");
const ARMS = (armsArg ?? "MC").split("");
const require = createRequire(resolve(rootC, "package.json"));
const ts = require(resolve(".", "node_modules", "typescript"));
async function compile(root, tag) {
  const src = readFileSync(resolve(root, "src/physics/forces.ts"), "utf8");
  const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const file = join(outDir, `forces_${tag}.mjs`);
  writeFileSync(file, out);
  return (await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`)).applySegmentCollision;
}
const fns = { M: await compile(rootM, "M"), C: await compile(rootC, "C") };

function clone(r) {
  return {
    positions: r.positions.slice(), zPos: r.zPos.slice(),
    collector: r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
    violations: r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined,
  };
}
function call(fn, r, w) {
  fn(w.positions, w.zPos, r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness, r.contacts,
    r.passCover, w.collector, w.violations, r.jnCover, r.anchored);
}
function eq(x, y) {
  const u = new Uint32Array(x.buffer, x.byteOffset, x.length), v = new Uint32Array(y.buffer, y.byteOffset, y.length);
  if (u.length !== v.length) return false;
  for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return false;
  return true;
}
function same(a, b) {
  if (!eq(a.positions, b.positions) || !eq(a.zPos, b.zPos)) return false;
  for (const k of ["collector", "violations"]) {
    if (!a[k] !== !b[k]) return false;
    if (a[k] && (a[k].n !== b[k].n || !eq(a[k].data, b[k].data))) return false;
  }
  return true;
}
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const name of ONLY) {
  const recs = deserialize(readFileSync(join(outDir, `cap_${name}.bin`)));
  let bad = 0, first = -1;
  if (ARMS.length === 2) {
    for (let i = 0; i < recs.length; i++) {
      const a = clone(recs[i]), b = clone(recs[i]);
      call(fns.M, recs[i], a); call(fns.C, recs[i], b);
      if (!same(a, b)) { bad++; if (first < 0) first = i; }
    }
  }
  const tot = { M: [], C: [] };
  for (let round = 0; round < ROUNDS; round++) {
    const order = round % 2 === 0 ? ARMS : [...ARMS].reverse();
    for (const k of order) {
      const ws = recs.map(clone);
      let t = 0;
      for (let i = 0; i < recs.length; i++) {
        const t0 = performance.now();
        call(fns[k], recs[i], ws[i]);
        t += performance.now() - t0;
      }
      tot[k].push(t / recs.length);
    }
  }
  const s = (k) => (tot[k].length ? med(tot[k]).toFixed(3) : "-");
  const ratio = tot.M.length && tot.C.length ? (med(tot.C) / med(tot.M)).toFixed(3) : "-";
  console.log(`${name}: ${recs.length} passes, ${ARMS.length < 2 ? "unchecked" : bad === 0 ? "all bit-identical" : `${bad} DIFFER (first pass ${first})`}; ms/pass M ${s("M")} C ${s("C")} C/M ${ratio} (M ${tot.M.map((x) => x.toFixed(2)).join(" ")} | C ${tot.C.map((x) => x.toFixed(2)).join(" ")})`);
}

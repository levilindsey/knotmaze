// K1643 s9: applyRepulsion alone in plain Node, on the calls rcap.ps1 recorded (out/rcap_<link>.bin). Like s8's
// pmicro.mjs: each root's forces.ts is transpiled to <outDir>/forces_r<tag>.mjs; exactness = positions and zPos
// bit-identical after every call, C against M; timing = only the calls, rounds alternating M C / C M.
//   node .claude/probes/K1643s9/rmicro.mjs <outDir> <rootM> <rootC> [rounds=5] [only=A,D,L] [arms=MC]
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
  const file = join(outDir, `forces_r${tag}.mjs`);
  writeFileSync(file, out);
  return (await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`)).applyRepulsion;
}
const fns = {};
for (const k of ARMS) fns[k] = await compile(k === "M" ? rootM : rootC, k);
const clone = (r) => ({ positions: r.positions.slice(), zPos: r.zPos.slice() });
const call = (fn, r, w) => fn(w.positions, w.zPos, r.particleCount, r.topology, r.minDist, r.stiffness);
function eq(x, y) {
  const u = new Uint32Array(x.buffer, x.byteOffset, x.length), v = new Uint32Array(y.buffer, y.byteOffset, y.length);
  if (u.length !== v.length) return false;
  for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return false;
  return true;
}
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const name of ONLY) {
  const recs = deserialize(readFileSync(join(outDir, `rcap_${name}.bin`)));
  let bad = 0, first = -1;
  if (ARMS.length === 2) {
    for (let i = 0; i < recs.length; i++) {
      const a = clone(recs[i]), b = clone(recs[i]);
      call(fns.M, recs[i], a); call(fns.C, recs[i], b);
      if (!eq(a.positions, b.positions) || !eq(a.zPos, b.zPos)) { bad++; if (first < 0) first = i; }
    }
  }
  const tot = { M: [], C: [] };
  for (let round = 0; round < ROUNDS; round++) {
    const order = round % 2 === 0 ? ARMS : [...ARMS].reverse();
    for (const k of order) {
      const ws = recs.map(clone);
      const t0 = performance.now();
      for (let i = 0; i < recs.length; i++) call(fns[k], recs[i], ws[i]);
      tot[k].push((performance.now() - t0) / recs.length);
    }
  }
  const s = (k) => (tot[k].length ? med(tot[k]).toFixed(3) : "-");
  const ratio = tot.M.length && tot.C.length ? (med(tot.C) / med(tot.M)).toFixed(3) : "-";
  const ex = ARMS.length === 2 ? (bad ? `${bad} calls DIFFER (first ${first})` : "all bit-identical") : "exactness not checked";
  console.log(`${name}: ${recs.length} calls, ${ex}; ms/call M ${s("M")} C ${s("C")} C/M ${ratio}`);
}

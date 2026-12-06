// K1704: replay captured applySegmentCollision/applyRepulsion calls against two forces.ts trees.
// Each root's forces.ts is transpiled to out/forces_<tag>.mjs (line ticks map onto it). Exactness:
// outputs bit-identical after every call. Timing: rounds alternating M C / C M, per function.
//   node .claude/probes/K1704/micro.mjs <rootM> <rootC> [rounds=5] [caps=cap_A_f39.bin,cap_A_f5.bin] [arms=MC]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deserialize } from "node:v8";
import { createRequire } from "node:module";

const [, , rootM, rootC, roundsArg, capsArg, armsArg] = process.argv;
const ROUNDS = +(roundsArg ?? 5);
const CAPS = (capsArg ?? "cap_A_f39.bin").split(",");
const ARMS = (armsArg ?? "MC").split("");
const outDir = resolve(".claude/probes/K1704/out");
const require = createRequire(resolve("package.json"));
const ts = require(resolve("node_modules", "typescript"));
async function compile(root, tag) {
  const src = readFileSync(resolve(root, "src/physics/forces.ts"), "utf8");
  const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const file = join(outDir, `forces_${tag}.mjs`);
  writeFileSync(file, out);
  return await import(pathToFileURL(file).href + `?t=${Date.now()}`);
}
const mods = {};
if (ARMS.includes("M")) mods.M = await compile(rootM, "M");
if (ARMS.includes("C")) mods.C = await compile(rootC, "C");

function clone(r) {
  return {
    positions: r.positions.slice(), zPos: r.zPos.slice(),
    collector: r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
    violations: r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined,
  };
}
function call(mod, r, w) {
  if (r.fn === "col") {
    mod.applySegmentCollision(w.positions, w.zPos, r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness, r.contacts, r.passCover, w.collector, w.violations, r.jnCover, r.anchored);
  } else {
    mod.applyRepulsion(w.positions, w.zPos, r.particleCount, r.topology, r.minDist, r.stiffness);
  }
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

for (const cap of CAPS) {
  const recs = deserialize(readFileSync(join(outDir, cap)));
  let bad = 0, first = -1;
  if (ARMS.length === 2) {
    for (let i = 0; i < recs.length; i++) {
      const a = clone(recs[i]), b = clone(recs[i]);
      call(mods.M, recs[i], a); call(mods.C, recs[i], b);
      if (!same(a, b)) { bad++; if (first < 0) first = i; }
    }
  }
  const tot = { M: { col: [], rep: [] }, C: { col: [], rep: [] } };
  for (let round = 0; round < ROUNDS; round++) {
    const order = round % 2 === 0 ? ARMS : [...ARMS].reverse();
    for (const k of order) {
      const ws = recs.map(clone);
      const t = { col: 0, rep: 0 };
      for (let i = 0; i < recs.length; i++) {
        const t0 = performance.now();
        call(mods[k], recs[i], ws[i]);
        t[recs[i].fn] += performance.now() - t0;
      }
      tot[k].col.push(t.col); tot[k].rep.push(t.rep);
    }
  }
  const nCol = recs.filter((r) => r.fn === "col").length, nRep = recs.length - nCol;
  const line = (fn, n) => ARMS.map((k) => `${k} ${(med(tot[k][fn]) / n).toFixed(3)}`).join(" ");
  const ratio = (fn, n) => (tot.M[fn].length && tot.C[fn].length ? (med(tot.C[fn]) / med(tot.M[fn])).toFixed(3) : "-");
  console.log(`${cap}: ${recs.length} calls (${nCol} col, ${nRep} rep), ${ARMS.length < 2 ? "unchecked" : bad === 0 ? "all bit-identical" : `${bad} DIFFER (first ${first})`}`);
  console.log(`  col ms/call: ${line("col", nCol)} C/M ${ratio("col", nCol)} | rep ms/call: ${line("rep", nRep)} C/M ${ratio("rep", nRep)}`);
}

// K1643 s10: K1643s8/pmicro.mjs with the wasm arms. applySegmentCollision alone in plain Node on the passes s9's
// capture recorded (cap_<link>.bin in <outDir>). Arms: M = rootM's JS pass; C = rootC's (the candidate: the wasm
// pass with its copies in and out, end to end); S = rootC's wasm pass alone (k10In and k10Out untimed: what a
// shared-memory build, whose arrays live in wasm memory, would pay); I/O = the copies alone (k10In + k10Out).
// Exactness: positions, zPos, emergent rows and violation rows bit-identical after every pass, C and S against M.
//   node .claude/probes/K1643s10/pmicro10.mjs <outDir> <rootM> <rootC> [rounds=5] [only=A,D,L] [arms=MCS]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deserialize } from "node:v8";
import { createRequire } from "node:module";

const [, , outDir, rootM, rootC, roundsArg, onlyArg, armsArg] = process.argv;
const ROUNDS = +(roundsArg ?? 5);
const ONLY = (onlyArg ?? "A,D,L").split(",");
const ARMS = (armsArg ?? "MCS").split("");
const require = createRequire(resolve(rootC, "package.json"));
const ts = require(resolve(".", "node_modules", "typescript"));
async function compile(root, tag) {
  const src = readFileSync(resolve(root, "src/physics/forces.ts"), "utf8");
  const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const file = join(outDir, `forces_${tag}.mjs`);
  writeFileSync(file, out);
  return await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`);
}
const modM = await compile(rootM, "M");
const modC = await compile(rootC, "C");
if (!modC.k10In) throw new Error("rootC's forces.ts has no k10In: not the candidate");

function clone(r) {
  return {
    positions: r.positions.slice(), zPos: r.zPos.slice(),
    collector: r.collector ? { data: r.collector.data.slice(), n: r.collector.n } : undefined,
    violations: r.violations ? { data: r.violations.data.slice(), n: r.violations.n } : undefined,
  };
}
const callFull = (fn) => (r, w) =>
  fn(w.positions, w.zPos, r.particleCount, r.topology, r.minDist, r.renderWidth, r.stiffness, r.contacts,
    r.passCover, w.collector, w.violations, r.jnCover, r.anchored);
const doIn = (r, w) => modC.k10In(w.positions, w.zPos, r.particleCount, r.topology, r.contacts, r.passCover, w.collector, w.violations, r.jnCover, r.anchored);
const doRun = (r, w) => modC.k10Run(r.particleCount, r.minDist, r.renderWidth, r.stiffness, r.contacts, r.passCover, w.collector, w.violations, r.jnCover, r.anchored);
const doOut = (r, w) => modC.k10Out(w.positions, w.zPos, r.particleCount, w.collector, w.violations);
const fM = callFull(modM.applySegmentCollision);
const fC = callFull(modC.applySegmentCollision);
function fS(r, w) {
  doIn(r, w);
  if (doRun(r, w)) doOut(r, w);
}
function eq(x, y) {
  const u = new Uint32Array(x.buffer, x.byteOffset, x.length), v = new Uint32Array(y.buffer, y.byteOffset, y.length);
  if (u.length !== v.length) return false;
  for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return false;
  return true;
}
function diff(a, b) {
  const why = [];
  for (const k of ["positions", "zPos"]) {
    const u = new Uint32Array(a[k].buffer), v = new Uint32Array(b[k].buffer);
    let c = 0, f = -1;
    for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) { c++; if (f < 0) f = i; }
    if (c) why.push(`${k}: ${c} differ, first [${f}] ${a[k][f]} vs ${b[k][f]}`);
  }
  for (const k of ["collector", "violations"]) {
    if (!a[k] !== !b[k]) { why.push(`${k}: presence`); continue; }
    if (a[k] && a[k].n !== b[k].n) why.push(`${k}: n ${a[k].n} vs ${b[k].n}`);
    else if (a[k] && !eq(a[k].data, b[k].data)) why.push(`${k}: data`);
  }
  return why.join("; ");
}
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const name of ONLY) {
  const recs = deserialize(readFileSync(join(outDir, `cap_${name}.bin`)));
  const n0 = recs[0].particleCount;
  // Exactness, every pass, C and S against M.
  const bad = { C: 0, S: 0 }, first = { C: "", S: "" };
  for (let i = 0; i < recs.length; i++) {
    const a = clone(recs[i]);
    fM(recs[i], a);
    for (const [k, f] of [["C", fC], ["S", fS]]) {
      const b = clone(recs[i]);
      f(recs[i], b);
      const d = diff(a, b);
      if (d) { bad[k]++; if (!first[k]) first[k] = `pass ${i}: ${d}`; }
    }
  }
  const tot = { M: [], C: [], S: [], IO: [] };
  for (let round = 0; round < ROUNDS; round++) {
    const order = round % 2 === 0 ? ARMS : [...ARMS].reverse();
    for (const k of order) {
      const ws = recs.map(clone);
      let t = 0, tio = 0;
      for (let i = 0; i < recs.length; i++) {
        const r = recs[i], w = ws[i];
        if (k === "S") {
          const t0 = performance.now();
          doIn(r, w);
          const t1 = performance.now();
          const ran = doRun(r, w);
          const t2 = performance.now();
          if (ran) doOut(r, w);
          const t3 = performance.now();
          t += t2 - t1;
          tio += t1 - t0 + (t3 - t2);
        } else {
          const t0 = performance.now();
          (k === "M" ? fM : fC)(r, w);
          t += performance.now() - t0;
        }
      }
      tot[k].push(t / recs.length);
      if (k === "S") tot.IO.push(tio / recs.length);
    }
  }
  const s = (k) => (tot[k].length ? med(tot[k]).toFixed(3) : "-");
  const r = (k) => (tot.M.length && tot[k].length ? (med(tot[k]) / med(tot.M)).toFixed(3) : "-");
  const ex = (k) => (bad[k] === 0 ? "all bit-identical" : `${bad[k]} DIFFER (${first[k]})`);
  console.log(`${name}: ${recs.length} passes, N ${n0}; C ${ex("C")}; S ${ex("S")}`);
  if (ROUNDS > 0) {
    console.log(`${name}: ms/pass M ${s("M")} C ${s("C")} S ${s("S")} IO ${s("IO")}; C/M ${r("C")} S/M ${r("S")} ` +
      `(M ${tot.M.map((x) => x.toFixed(2)).join(" ")} | C ${tot.C.map((x) => x.toFixed(2)).join(" ")} | S ${tot.S.map((x) => x.toFixed(2)).join(" ")})`);
  }
}

// K1774 s1: who calls gf_look.ts's CPU side (through the build's sourcemaps). prof71.mjs plus TOTAL (inclusive) time
// per src function and, for every sample with a gf_look.ts frame on its stack, the chain of src frames ABOVE the
// outermost gf_look frame (its callers, nearest first), aggregated by chain.
//   node prof74.mjs <buildDir> <a.cpuprofile> [match=gf_look.ts] [depth=6] [top=20]
import fs from "node:fs"; import path from "node:path";
import { SourceMapConsumer } from "source-map-js";
const [, , dir, file, match = "gf_look.ts", depthS = "6", topS = "20"] = process.argv; const DEPTH = +depthS, TOP = +topS;
const prof = JSON.parse(fs.readFileSync(file, "utf8"));
const maps = new Map();
const mapFor = (url) => {
  const b = path.basename((url || "").split("?")[0]); if (!b.endsWith(".js")) return null;
  if (!maps.has(b)) { const m = path.join(dir, "assets", b + ".map"); maps.set(b, fs.existsSync(m) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(m, "utf8"))) : null); }
  return maps.get(b);
};
const nodes = new Map(prof.nodes.map((n) => [n.id, n]));
const parent = new Map(); for (const n of prof.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const where = new Map();
const keyOf = (n) => {
  if (where.has(n.id)) return where.get(n.id);
  const f = n.callFrame; let k;
  if (["(idle)", "(program)", "(garbage collector)", "(root)"].includes(f.functionName)) k = { file: f.functionName, fn: "" };
  else {
    const m = mapFor(f.url);
    if (m) { const o = m.originalPositionFor({ line: f.lineNumber + 1, column: f.columnNumber });
      const src = (o.source || "?").replace(/^.*?(src\/|node_modules\/)/, "$1").replace(/^(node_modules\/(@[^/]+\/)?[^/]+).*/, "$1");
      k = { file: src, fn: `${o.name ?? f.functionName ?? "(anon)"}:${o.line}` };
    } else k = { file: path.basename((f.url || "native").split("?")[0]) || "native", fn: f.functionName || "(anon)" };
  }
  k.s = `${k.file.replace(/^src\/render\/gpu_field\//, "gf/").replace(/^src\//, "")} ${k.fn}`;
  where.set(n.id, k); return k;
};
const stackOf = (id) => { const s = []; for (let x = id; x !== undefined; x = parent.get(x)) s.push(keyOf(nodes.get(x))); return s; }; // leaf first
let total = 0, idle = 0, inMatch = 0;
const incl = new Map(), chains = new Map(), entry = new Map();
for (let i = 0; i < prof.samples.length; i++) {
  const dt = (prof.timeDeltas[i + 1] ?? 0) / 1000; total += dt;
  const st = stackOf(prof.samples[i]);
  if (st[0].file === "(idle)") { idle += dt; continue; }
  const seen = new Set(); for (const k of st) if (!seen.has(k.s)) { seen.add(k.s); incl.set(k.s, (incl.get(k.s) ?? 0) + dt); }
  let outer = -1; for (let j = 0; j < st.length; j++) if (st[j].s.includes(match)) outer = j; // file, or "file fn:line"
  if (outer < 0) continue;
  inMatch += dt;
  entry.set(st[outer].s, (entry.get(st[outer].s) ?? 0) + dt);
  const ch = st.slice(outer, outer + 1 + DEPTH).map((k) => k.s).join(" <- ");
  chains.set(ch, (chains.get(ch) ?? 0) + dt);
}
const busy = total - idle;
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(6)} ms ${(100 * v / busy).toFixed(1).padStart(5)}%  ${k}`);
console.log(`${path.basename(file)}: total ${total.toFixed(0)} ms, busy ${busy.toFixed(0)} ms (${(100 * busy / total).toFixed(1)}%), under ${match} ${inMatch.toFixed(0)} ms (${(100 * inMatch / busy).toFixed(1)}% of busy)`);
console.log("-- inclusive by src function"); for (const l of top(incl, TOP)) console.log(l);
console.log(`-- outermost ${match} frame (entry points)`); for (const l of top(entry, 8)) console.log(l);
console.log(`-- caller chains (outermost ${match} frame <- callers)`); for (const l of top(chains, 8)) console.log(l);

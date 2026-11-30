// K1637 s1: tabulate arms.mts output. node agg.mjs <tag> [mazes-regex] [--list]
//   per lattice distance (to 0.01): arms, settled under 1.0 w, under 1.5 w, min arcW; by arm kind; the under-1 w rows.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const tag = process.argv[2];
const re = new RegExp(process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : ".");
const LIST = process.argv.includes("--list");
const dir = join(HERE, "out", tag);
const files = readdirSync(dir).filter((f) => /^[ADL].*\.json$/.test(f) && re.test(f.replace(".json", "")));
const byD = new Map();
const byKind = new Map();
const perMaze = [];
const rows = [];
for (const f of files.sort()) {
  const J = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const arms = J.arms.filter((a) => a.arcW !== null);
  perMaze.push({ name: J.name, arms: arms.length, u1: arms.filter((a) => a.arcW < 1).length, min: Math.min(...arms.map((a) => a.arcW)) });
  for (const a of arms) {
    const d = a.latDist === null ? "none" : a.latDist.toFixed(2);
    if (!byD.has(d)) byD.set(d, { n: 0, u1: 0, u15: 0, min: Infinity });
    const r = byD.get(d); r.n++; if (a.arcW < 1) r.u1++; if (a.arcW < 1.5) r.u15++; r.min = Math.min(r.min, a.arcW);
    const k = `${a.kind}/${a.src}`;
    if (!byKind.has(k)) byKind.set(k, { n: 0, u1: 0 });
    const q = byKind.get(k); q.n++; if (a.arcW < 1) q.u1++;
    if (a.arcW < 1) rows.push({ maze: J.name, ...a });
  }
}
console.log("maze  arms  <1w  min");
for (const m of perMaze) console.log(`${m.name.padEnd(5)} ${String(m.arms).padStart(4)} ${String(m.u1).padStart(4)}  ${m.min.toFixed(3)}`);
console.log(`total ${perMaze.reduce((s, m) => s + m.arms, 0)} ${perMaze.reduce((s, m) => s + m.u1, 0)}`);
console.log("\nlatDist  arms  <1w  <1.5w  minW");
for (const [d, r] of [...byD].sort((p, q) => (p[0] === "none" ? 99 : +p[0]) - (q[0] === "none" ? 99 : +q[0]))) {
  if (r.n < 1) continue;
  console.log(`${d.padEnd(7)} ${String(r.n).padStart(5)} ${String(r.u1).padStart(4)} ${String(r.u15).padStart(5)}  ${r.min.toFixed(3)}`);
}
console.log("\nkind/src  arms  <1w");
for (const [k, r] of [...byKind].sort()) console.log(`${k.padEnd(14)} ${String(r.n).padStart(5)} ${String(r.u1).padStart(4)}`);
if (LIST) {
  console.log("\nunder 1 w:");
  for (const r of rows.sort((p, q) => p.arcW - q.arcW)) console.log(`${r.maze} J${r.j} ${r.node} at ${r.at} ${r.kind}/${r.src} c${r.chain}:${r.slot} d${r.dir} lat=${r.latDist} latX=${r.latX} other=c${r.latOther} -> X${r.x} arcW=${r.arcW} ctrl=${r.ctrlDist} same=${r.sameX}`);
}

// K1636 s1: which choice splices moved against master (master's from the census rows), and how far.
//   npx tsx subst.mts            prints per maze: removed (master only), added (now only), nearest distances
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build, MAZES } from "./common.mts";
const HERE = dirname(fileURLToPath(import.meta.url));
const master = new Map<string, Array<{ a: number[]; b: number[] }>>();
for (const d of readdirSync(join(HERE, "out"))) {
  if (!(d === "t0" || d.startsWith("base_"))) continue;
  const f = join(HERE, "out", d, "census.json");
  if (!existsSync(f)) continue;
  for (const r of JSON.parse(readFileSync(f, "utf8")).rows) {
    if (r.kind !== "choice" || !r.a) continue;
    if (!master.has(r.name)) master.set(r.name, []);
    const l = master.get(r.name)!;
    if (!l.some((x) => x.a + "" === r.a + "" && x.b + "" === r.b + "")) l.push({ a: r.a, b: r.b });
  }
}
const key = (s: { a: number[]; b: number[] }) => `${s.a}|${s.b}`;
const mid = (s: { a: number[]; b: number[] }) => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
for (const name of Object.keys(MAZES)) {
  const m = master.get(name);
  if (!m) { console.log(name, "no master rows"); continue; }
  const { plan } = build(MAZES[name]);
  const now = plan.choiceSplices;
  const mk = new Set(m.map(key)), nk = new Set(now.map(key));
  const removed = m.filter((s) => !nk.has(key(s))), added = now.filter((s) => !mk.has(key(s)));
  const dist = removed.map((r) => {
    const p = mid(r);
    let d = Infinity;
    for (const a of added) { const q = mid(a); d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); }
    return +d.toFixed(2);
  });
  console.log(`${name} master ${m.length} now ${now.length} removed ${removed.length} added ${added.length} nearest ${JSON.stringify(dist)}`);
  if (process.env.V === name) {
    for (const r of removed) console.log("  -", key(r), (r as any).edgeA ?? "");
    for (const a of added) console.log("  +", key(a), a.edgeA, a.edgeB, a.strandA === a.strandB ? "same" : "diff");
  }
}

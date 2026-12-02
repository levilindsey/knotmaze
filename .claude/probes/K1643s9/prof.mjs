// K1643 s9: a .cpuprofile's self and inclusive time by function (top N), for the step's split.
//   node .claude/probes/K1643s9/prof.mjs <profile.cpuprofile> [top=30] [root=step]
// Percentages are of the inclusive ticks of the first function named <root> (the physics step), so the
// split reads as "share of the step".
import { readFileSync } from "node:fs";
const [, , profPath, topArg, rootArg] = process.argv;
const TOP = +(topArg ?? 30);
const ROOT = rootArg ?? "step";
const prof = JSON.parse(readFileSync(profPath, "utf8"));
const byId = new Map(prof.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of prof.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const key = (n) => `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop().split("?")[0]}:${n.callFrame.lineNumber + 1}`;
const self = new Map();
const incl = new Map();
let rootTicks = 0;
for (const n of prof.nodes) {
  const h = n.hitCount ?? 0;
  if (!h) continue;
  const k = key(n);
  self.set(k, (self.get(k) ?? 0) + h);
  // inclusive: every distinct function on the stack gets h once
  const seen = new Set();
  let inRoot = false;
  for (let id = n.id; id !== undefined; id = parent.get(id)) {
    const m = byId.get(id);
    const mk = key(m);
    if (m.callFrame.functionName === ROOT) inRoot = true;
    if (seen.has(mk)) continue;
    seen.add(mk);
    incl.set(mk, (incl.get(mk) ?? 0) + h);
  }
  if (inRoot) rootTicks += h;
}
console.log(`root '${ROOT}' inclusive ticks ${rootTicks}`);
const pct = (v) => ((100 * v) / rootTicks).toFixed(1).padStart(5);
console.log("SELF:");
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`${pct(v)} % ${k}`);
console.log("INCLUSIVE:");
for (const [k, v] of [...incl].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`${pct(v)} % ${k}`);

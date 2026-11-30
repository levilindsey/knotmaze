// K1643 s1: self time by function inside one function's subtree of a .cpuprofile, and its direct children's
// inclusive time.  node subtree.cjs <file.cpuprofile> <rootFnName> [top=15]
const fs = require('fs');
const [f, root, topArg] = [process.argv[2], process.argv[3], process.argv[4]];
const TOP = +(topArg ?? 15);
const p = JSON.parse(fs.readFileSync(f, 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const self = new Map();
for (let i = 0; i < p.samples.length; i++) self.set(p.samples[i], (self.get(p.samples[i]) ?? 0) + (p.timeDeltas[i + 1] ?? 0) / 1000);
const total = [...self.values()].reduce((a, b) => a + b, 0);
const incl = new Map();
const inc = (id) => { if (incl.has(id)) return incl.get(id); const n = byId.get(id); let s = self.get(id) ?? 0; for (const c of n.children ?? []) s += inc(c); incl.set(id, s); return s; };
for (const n of p.nodes) inc(n.id);
const name = (n) => `${n.callFrame.functionName || '(anon)'} :${n.callFrame.lineNumber + 1}`;
// roots = topmost nodes named root (not nested in another root)
const selfBy = new Map(), childBy = new Map(); let rootMs = 0;
const walk = (id, inRoot) => {
  const n = byId.get(id);
  const isRoot = !inRoot && n.callFrame.functionName === root;
  if (isRoot) { rootMs += incl.get(id); for (const c of n.children ?? []) { const k = name(byId.get(c)); childBy.set(k, (childBy.get(k) ?? 0) + incl.get(c)); } }
  const now = inRoot || isRoot;
  if (now) { const k = name(n); selfBy.set(k, (selfBy.get(k) ?? 0) + (self.get(id) ?? 0)); }
  for (const c of n.children ?? []) walk(c, now);
};
walk(p.nodes[0].id, false);
const pct = (x) => (100 * x / total).toFixed(1) + '%';
console.log(`${f.split(/[\\/]/).pop()}: ${root} inclusive ${rootMs.toFixed(0)} ms = ${pct(rootMs)} of ${total.toFixed(0)} ms`);
console.log('  children (inclusive):', [...childBy].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
console.log('  self inside:', [...selfBy].sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([k, v]) => `${k} ${pct(v)}`).join(', '));

const fs = require('fs');
const [f, fn] = [process.argv[2], process.argv[3]]; const p = JSON.parse(fs.readFileSync(f, 'utf8'));
const byId = new Map(p.nodes.map(n => [n.id, n])); const parent = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const self = new Map(); const dts = p.timeDeltas;
for (let i = 0; i < p.samples.length; i++) self.set(p.samples[i], (self.get(p.samples[i]) ?? 0) + (dts[i + 1] ?? 0) / 1000);
// stacks for samples in fn: aggregate by the 4 frames above fn
const agg = new Map();
for (const [id, ms] of self) { let n = byId.get(id); let chain = []; let hit = false; let cur = id;
  while (cur != null) { const nn = byId.get(cur); const name = nn.callFrame.functionName || '(anon)'; if (hit) chain.push(name); if (!hit && name === fn) hit = true; cur = parent.get(cur); if (chain.length >= 5) break; }
  if (!hit) continue; const k = chain.join(' < '); agg.set(k, (agg.get(k) ?? 0) + ms); }
for (const [k, ms] of [...agg].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(ms.toFixed(0).padStart(6), fn, '<', k);

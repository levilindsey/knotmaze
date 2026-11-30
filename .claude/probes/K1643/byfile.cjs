const fs = require('fs');
const f = process.argv[2]; const p = JSON.parse(fs.readFileSync(f, 'utf8'));
const byId = new Map(p.nodes.map(n => [n.id, n]));
const self = new Map(); const dts = p.timeDeltas; let tot = 0;
for (let i = 0; i < p.samples.length; i++) { const dt = (dts[i + 1] ?? 0) / 1000; tot += dt; self.set(p.samples[i], (self.get(p.samples[i]) ?? 0) + dt); }
const byFile = new Map();
for (const [id, ms] of self) { const n = byId.get(id); const cf = n.callFrame; let k = cf.url ? cf.url.split('/').pop().replace(/-[\w-]{8}\.js$/, '') : cf.functionName || '(native)'; if (k === '(idle)') continue; byFile.set(k, (byFile.get(k) ?? 0) + ms); }
const busy = [...byFile.values()].reduce((a, b) => a + b, 0);
console.log(f.split(/[\\/]/).pop(), 'total', tot.toFixed(0), 'busy', busy.toFixed(0));
for (const [k, ms] of [...byFile].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log('  ', (100 * ms / busy).toFixed(1).padStart(5) + '%', ms.toFixed(0).padStart(6), k);

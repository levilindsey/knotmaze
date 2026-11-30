const fs = require('fs');
const [f, chunk, N] = [process.argv[2], process.argv[3], +(process.argv[4] ?? 12)]; const p = JSON.parse(fs.readFileSync(f, 'utf8'));
const byId = new Map(p.nodes.map(n => [n.id, n])); const self = new Map(); const dts = p.timeDeltas; let busy = 0;
for (let i = 0; i < p.samples.length; i++) { const n = byId.get(p.samples[i]); if (n.callFrame.functionName === '(idle)') continue; const dt = (dts[i + 1] ?? 0) / 1000; busy += dt; const cf = n.callFrame; if (!cf.url.includes(chunk)) continue; const k = `${cf.functionName || '(anon)'}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + dt); }
console.log(f.split(/[\\/]/).pop(), chunk, 'busy', busy.toFixed(0));
for (const [k, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, N)) console.log('  ', (100 * ms / busy).toFixed(1).padStart(5) + '%', ms.toFixed(0).padStart(6), k);

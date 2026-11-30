const [f, keys] = [process.argv[2], process.argv[3].split(',')];
const j = require(f); const P = j.profiles;
for (const k of keys) { const p = P[k]; if (!p) { console.log(k, 'none'); continue; }
  console.log(`== ${k} total ${p.totalMs} busy ${p.busyMs} idle% ${p.idlePct} gc ${p.gcMs}`);
  console.log(p.topSelf.slice(0, 15).map(([n, ms, pc]) => `  ${pc.toString().padStart(5)}% ${ms.toFixed(0).padStart(6)} ${n}`).join('\n')); }
// aggregate slice workers
for (const ph of ['rest','drag']) { let b=0,t=0,n=0; for (const k of Object.keys(P)) if (k.startsWith(ph+':gf_slice')) { b+=P[k].busyMs; t+=P[k].totalMs; n++; } console.log(`${ph} slice workers n=${n} busy ${b.toFixed(0)} of ${t.toFixed(0)}`); }


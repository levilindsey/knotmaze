// K1805 s11b (pipe11b.mjs): what a Dawn async pipeline creation spends its time on. For each
// CreatePipelineAsyncEvent::InitializeImpl span longer than MIN ms (default 50) in a trace (cold11b.mjs TRACE=), sums the
// events nested in it on the same thread by name (self-overlap merged) and lists the longest children.
//   node pipe11b.mjs <trace.json> <load.json>
import { readFileSync } from "node:fs";

const [, , trf, ldf] = process.argv;
const tr = JSON.parse(readFileSync(trf, "utf8"));
const ev = Array.isArray(tr) ? tr : tr.traceEvents;
const ld = JSON.parse(readFileSync(ldf, "utf8"));
const k0 = ev.find((e) => e.name === "TimeStamp" && e.args?.data?.message === "k11b-t0");
const ts0 = ld.k?.ts0 ?? 0;
const P = (ts) => (ts - k0.ts) / 1000 + ts0;
const MIN = +(process.env.MIN ?? 50);
const spans = [];
const open = new Map();
for (const e of ev) {
  if (e.ph === "X" && e.dur != null) spans.push({ pid: e.pid, tid: e.tid, name: e.name, cat: e.cat, s: P(e.ts), d: e.dur / 1000, args: e.args });
  else if (e.ph === "B") { const k = `${e.pid}:${e.tid}`; (open.get(k) ?? open.set(k, []).get(k)).push(e); }
  else if (e.ph === "E") { const k = `${e.pid}:${e.tid}`; const b = open.get(k)?.pop(); if (b) spans.push({ pid: e.pid, tid: e.tid, name: b.name, cat: b.cat, s: P(b.ts), d: (e.ts - b.ts) / 1000, args: b.args }); }
}
const f1 = (v) => v.toFixed(1);
const roots = spans.filter((x) => /InitializeImpl|CreateRenderPipeline|CreateComputePipeline/.test(x.name) && x.d >= MIN).sort((a, b) => a.s - b.s);
const seen = new Set();
for (const r of roots) {
  const key = `${r.pid}:${r.tid}:${r.s.toFixed(3)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const kids = spans.filter((x) => x.pid === r.pid && x.tid === r.tid && x !== r && x.s >= r.s - 1e-3 && x.s + x.d <= r.s + r.d + 1e-3 && !(x.name === r.name && Math.abs(x.s - r.s) < 1e-3));
  const by = new Map();
  for (const x of kids) (by.get(x.name) ?? by.set(x.name, []).get(x.name)).push(x);
  console.log(`\n== ${r.name} at ${f1(r.s)} +${f1(r.d)} ms (pid ${r.pid} tid ${r.tid}) ${JSON.stringify(r.args ?? {}).slice(0, 120)}`);
  const rows = [...by].map(([n, xs]) => {
    const iv = xs.map((x) => [x.s, x.s + x.d]).sort((a, b) => a[0] - b[0]);
    let t = 0, ce = -1e18;
    for (const [a, b] of iv) { if (b <= ce) continue; t += b - Math.max(a, ce); ce = b; }
    return { n, c: xs.length, t };
  }).sort((a, b) => b.t - a.t);
  for (const w of rows.slice(0, 18)) console.log(`   ${f1(w.t).padStart(8)} ms  x${String(w.c).padEnd(5)} ${w.n}`);
  const lg = kids.filter((x) => x.d >= 5).sort((a, b) => a.s - b.s).slice(0, 25);
  for (const x of lg) console.log(`     ${f1(x.s).padStart(8)} +${f1(x.d).padStart(7)}  ${x.name} ${JSON.stringify(x.args ?? {}).slice(0, 140)}`);
}

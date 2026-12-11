// K1456 S24: what each renderer / GPU-process thread did in a window of a cold24 load's trace: per thread (by name and
// tid), the wall time covered by its outermost slices, then its slice names by total duration (nested slices count
// inside their parents, so read the names as "time spent under").
//   node --max-old-space-size=8192 tr24.mjs <load.json> <load.trace.json> <fromS> <toS> [threads=8] [names=10]
import { readFileSync } from "node:fs";
const [, , outP, traceP, fromS, toS, nThr = "8", nNames = "10"] = process.argv;
const R = JSON.parse(readFileSync(outP, "utf8"));
const j = JSON.parse(readFileSync(traceP, "utf8"));
const evs = Array.isArray(j) ? j : j.traceEvents;
const pname = new Map(), tname = new Map();
for (const e of evs) {
  if (e.ph !== "M") continue;
  if (e.name === "process_name") pname.set(e.pid, e.args?.name);
  if (e.name === "thread_name") tname.set(`${e.pid}:${e.tid}`, e.args?.name);
}
const marks = evs.filter((e) => e.name === "s21-origin");
const mark = marks[marks.length - 1];
const secOf = (ts) => (R.k.origin + (ts - mark.ts) / 1000) / 1000;
const a = +fromS, b = +toS;
const byThr = new Map();
for (const e of evs) {
  if (e.ph !== "X" || !e.dur) continue;
  const s = secOf(e.ts), en = secOf(e.ts + e.dur);
  if (en <= a || s >= b) continue;
  const proc = pname.get(e.pid) ?? String(e.pid);
  if (!/Renderer|GPU/i.test(proc)) continue;
  const k = `${proc}|${tname.get(`${e.pid}:${e.tid}`) ?? "?"}|${e.tid}`;
  if (!byThr.has(k)) byThr.set(k, { names: new Map(), spans: [] });
  const T = byThr.get(k);
  const d = (Math.min(b, en) - Math.max(a, s)) * 1000;
  // a thread-pool task is named by where it was posted from
  const src = e.args?.src_file ? `${e.args.src_file.split("/").pop()}:${e.args.src_func}` : undefined;
  const nm = /RunTask/.test(e.name) && src ? `${e.name}<${src}>` : e.name;
  T.names.set(nm, (T.names.get(nm) ?? 0) + d);
  T.spans.push([Math.max(a, s), Math.min(b, en)]);
}
const covered = (sp) => { sp.sort((x, y) => x[0] - y[0]); let tot = 0, cs = -1, ce = -1;
  for (const [s, e] of sp) { if (s > ce) { if (ce > cs) tot += ce - cs; cs = s; ce = e; } else ce = Math.max(ce, e); } if (ce > cs) tot += ce - cs; return tot * 1000; };
const rows = [...byThr.entries()].map(([k, T]) => ({ k, cov: covered(T.spans), T })).sort((x, y) => y.cov - x.cov).slice(0, +nThr);
console.log(`window ${a}-${b} s (${((b - a) * 1000).toFixed(0)} ms)`);
for (const r of rows) {
  console.log(`${r.k}: covered ${r.cov.toFixed(0)} ms`);
  const top = [...r.T.names.entries()].sort((x, y) => y[1] - x[1]).slice(0, +nNames);
  console.log("   " + top.map(([n, d]) => `${n}:${d.toFixed(0)}`).join("  "));
}

// K1456 S28: the long top-level tasks outside the GPU process's compile threads in a cold27 TRACE (what ran beside
// the three FXC compiles). Per complete event with dur >= minMs: time from the trace's first event (s), dur ms,
// process name / thread name, the event name and its posted-from location (args.src_file / src_func).
//   node tr28.mjs <trace.json> [minMs=20]
import { readFileSync } from "node:fs";
const [, , f, minS] = process.argv;
const minMs = +(minS || 20);
const raw = JSON.parse(readFileSync(f, "utf8"));
const ev = Array.isArray(raw) ? raw : raw.traceEvents;
const pn = new Map(), tn = new Map();
for (const e of ev) {
  if (e.ph !== "M") continue;
  if (e.name === "process_name") pn.set(e.pid, e.args?.name);
  if (e.name === "thread_name") tn.set(`${e.pid}:${e.tid}`, e.args?.name);
}
let t0 = Infinity;
for (const e of ev) if (e.ts > 0 && e.ts < t0) t0 = e.ts;
// the compiles themselves, for reference: the long X events on the GPU process's ThreadPoolForegroundWorker threads
for (const e of ev) {
  if (e.ph !== "X" || !(e.dur >= 1e6)) continue;
  const p = String(pn.get(e.pid) || ""), th = String(tn.get(`${e.pid}:${e.tid}`) || "");
  if (/GPU/i.test(p) && /ThreadPoolForegroundWorker/.test(th)) console.log(`COMPILE ${((e.ts - t0) / 1e6).toFixed(2)}-${((e.ts + e.dur - t0) / 1e6).toFixed(2)} ${e.name} tid ${e.tid}`);
}
const rows = ev.filter((e) => e.ph === "X" && e.dur >= minMs * 1000)
  .map((e) => ({ t: (e.ts - t0) / 1e6, d: e.dur / 1000, p: pn.get(e.pid) || e.pid, th: tn.get(`${e.pid}:${e.tid}`) || e.tid, n: e.name,
    src: [e.args?.src_file, e.args?.src_func].filter(Boolean).join(" ") || (e.args?.task ? JSON.stringify(e.args.task).slice(0, 120) : "") }))
  .filter((r) => !/ThreadPoolForegroundWorker/.test(String(r.th)) || !/GPU/i.test(String(r.p)))
  .sort((a, b) => a.t - b.t);
for (const r of rows) console.log(`${r.t.toFixed(2)} ${r.d.toFixed(0)}ms ${r.p} / ${r.th} ${r.n} ${r.src}`);

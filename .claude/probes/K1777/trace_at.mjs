// K1777 s1: every slice on a thread (name match) that covers page-time <atMs>: the stack at that moment, outermost first,
// with args (JS frames: functionName/url/line). Page time as in trace_sum.mjs (navigationStart).
//   node trace_at.mjs <trace.json> <atMs> [threadRe=CrRendererMain]
import { readFileSync } from "node:fs";
const [, , file, atArg, thArg = "CrRendererMain"] = process.argv;
const j = JSON.parse(readFileSync(file, "utf8"));
const ev = j.traceEvents ?? j;
const th = new Map();
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") th.set(`${e.pid}:${e.tid}`, e.args.name);
let t0 = Infinity;
for (const e of ev) if (e.name === "navigationStart" && e.ts) t0 = Math.min(t0, e.ts);
if (!isFinite(t0)) for (const e of ev) if (e.ts) t0 = Math.min(t0, e.ts);
const at = t0 + +atArg * 1000; const re = new RegExp(thArg);
const open = new Map(); const out = [];
for (const e of ev) {
  if (!re.test(th.get(`${e.pid}:${e.tid}`) ?? "")) continue;
  const k = `${e.pid}:${e.tid}:${e.name}`;
  if (e.ph === "X" && e.ts <= at && e.ts + e.dur >= at) out.push([e.ts, e.dur, e]);
  else if (e.ph === "B") (open.get(k) ?? open.set(k, []).get(k)).push(e);
  else if (e.ph === "E") { const b = open.get(k)?.pop(); if (b && b.ts <= at && e.ts >= at) out.push([b.ts, e.ts - b.ts, b]); }
}
out.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
for (const [ts, dur, e] of out) {
  const a = e.args?.data ?? e.args ?? {};
  const x = a.functionName || a.url ? ` ${a.functionName ?? ""} ${(a.url ?? "").split("/").pop()}:${a.lineNumber ?? ""}` : "";
  console.log(`${((ts - t0) / 1000).toFixed(0).padStart(7)} ${(dur / 1000).toFixed(1).padStart(8)}ms ${th.get(`${e.pid}:${e.tid}`)} ${e.name}${x}`);
}

// K1777 s1: the long slices of a Chrome trace that bear on shader compiles: name, thread, start (ms, page clock
// when a navigationStart mark is found, else trace clock), duration. Lists slices over <minMs> whose name matches
// <re> (default compile/link/program/present/swap/wait), sorted by start.
//   node trace_sum.mjs <trace.json> [minMs=40] [re]
import { readFileSync } from "node:fs";
const [, , file, minArg = "40", reArg] = process.argv;
const re = new RegExp(reArg ?? "compile|link|program|present|swap|wait|flush|finish", "i");
const j = JSON.parse(readFileSync(file, "utf8"));
const ev = j.traceEvents ?? j;
const th = new Map(); const pn = new Map();
for (const e of ev) {
  if (e.ph === "M" && e.name === "thread_name") th.set(`${e.pid}:${e.tid}`, e.args.name);
  if (e.ph === "M" && e.name === "process_name") pn.set(e.pid, e.args.name);
}
// page clock: navigationStart (blink.user_timing) on the renderer main thread, else the first event
let t0 = Infinity;
for (const e of ev) if (e.name === "navigationStart" && e.ts) t0 = Math.min(t0, e.ts);
if (!isFinite(t0)) for (const e of ev) if (e.ts) t0 = Math.min(t0, e.ts);
const open = new Map(); const out = [];
for (const e of ev) {
  if (!re.test(e.name ?? "")) continue;
  const k = `${e.pid}:${e.tid}:${e.name}`;
  if (e.ph === "X" && e.dur / 1000 >= +minArg) out.push([e.ts, e.dur, e]);
  else if (e.ph === "B") (open.get(k) ?? open.set(k, []).get(k)).push(e);
  else if (e.ph === "E") { const b = open.get(k)?.pop(); if (b && (e.ts - b.ts) / 1000 >= +minArg) out.push([b.ts, e.ts - b.ts, b]); }
}
out.sort((a, b) => a[0] - b[0]);
for (const [ts, dur, e] of out.slice(0, 200)) {
  console.log(`${((ts - t0) / 1000).toFixed(0).padStart(7)} ${(dur / 1000).toFixed(0).padStart(7)}ms ${(pn.get(e.pid) ?? e.pid).toString().slice(0, 10).padEnd(10)} ${(th.get(`${e.pid}:${e.tid}`) ?? e.tid).toString().slice(0, 24).padEnd(24)} ${e.name}`);
}

// K1650 s2: what the renderer main thread did in a trace's longest tasks (style, layout, paint, GC, GPU waits).
//   node trace_long.mjs <x.trace.json> [tasks=3] [minMs=0.3]
import { readFileSync } from "node:fs";
const [, , file, nTasks = "3", minMs = "0.3"] = process.argv;
const raw = JSON.parse(readFileSync(file, "utf8"));
const ev = Array.isArray(raw) ? raw : raw.traceEvents;
const names = new Map(); // pid:tid -> thread name
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name);
const mains = new Set([...names].filter(([, n]) => n === "CrRendererMain").map(([k]) => k));
const tasks = ev.filter((e) => e.ph === "X" && e.name === "RunTask" && mains.has(`${e.pid}:${e.tid}`)).sort((a, b) => b.dur - a.dur).slice(0, +nTasks);
for (const t of tasks) {
  const key = `${t.pid}:${t.tid}`;
  console.log(`== task ${(t.dur / 1000).toFixed(1)} ms at ts ${(t.ts / 1000).toFixed(1)} (${names.get(key)})`);
  const kids = ev.filter((e) => e.ph === "X" && `${e.pid}:${e.tid}` === key && e.ts >= t.ts && e.ts + (e.dur ?? 0) <= t.ts + t.dur && e !== t && (e.dur ?? 0) / 1000 >= +minMs);
  kids.sort((a, b) => a.ts - b.ts);
  for (const e of kids) {
    if (/^(ProfileCall|V8\.|v8\.|RunMicrotasks|FunctionCall|TimerFire|FireAnimationFrame|ThreadControllerImpl::RunTask)/.test(e.name) && e.name !== "FunctionCall") continue;
    const a = e.args?.data ?? e.args?.beginData ?? {};
    const extra = ["elementCount", "dirtyObjects", "totalObjects", "partialLayout", "functionName", "url", "stackTrace"].filter((k) => a[k] != null).map((k) => k === "stackTrace" ? `stack=${a[k].slice(0, 3).map((s) => s.functionName + ":" + s.columnNumber).join("<")}` : `${k}=${typeof a[k] === "string" ? a[k].split("/").pop() : a[k]}`).join(" ");
    console.log(`  +${((e.ts - t.ts) / 1000).toFixed(1).padStart(6)}  ${((e.dur ?? 0) / 1000).toFixed(2).padStart(7)}  ${e.name} ${extra}`);
  }
}

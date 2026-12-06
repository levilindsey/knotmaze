// diag1206 coldload: the GPU process's shader work over time from a cold.mjs trace (TRACE=1).
//   node trc.mjs <name.trace.json> [bin=10]
// Prints each D3DCompile (start s from the first CrRendererMain event, dur s, thread), the open (unfinished)
// compiles at trace end, and the thread pool's busy compile threads per bin.
import { readFileSync } from "node:fs";
const [, , inp, binS = "10"] = process.argv;
const T = JSON.parse(readFileSync(inp, "utf8"));
const ev = Array.isArray(T) ? T : T.traceEvents;
const th = new Map(); for (const e of ev) if (e.ph === "M" && e.name === "thread_name") th.set(`${e.pid}:${e.tid}`, e.args.name);
let ts0 = Infinity, tEnd = 0; for (const e of ev) { if (!(e.ts > 0) || e.ph === "M") continue; if (e.ts < ts0) ts0 = e.ts; if (e.ts + (e.dur ?? 0) > tEnd) tEnd = e.ts + (e.dur ?? 0); }

const comp = ev.filter((e) => e.name === "D3DCompile" || e.name === "GetPixelExecutableTask::run" || e.name === "GetVertexExecutableTask::run" || e.name === "ShaderTranslateTaskD3D::run");
const names = [...new Set(comp.map((e) => `${e.name}/${e.ph}`))];
console.log(`trace span ${((tEnd - ts0) / 1e6).toFixed(1)} s; compile-ish phases ${names.join(" ")}`);
const d3d = comp.filter((e) => e.name === "D3DCompile" && e.ph === "X").sort((a, b) => a.ts - b.ts);
const big = d3d.filter((e) => e.dur > 1e6);
console.log(`D3DCompile X: ${d3d.length}, total ${(d3d.reduce((x, e) => x + e.dur, 0) / 1e6).toFixed(1)} s; over 1 s: ${big.length}`);
console.log("  " + big.map((e) => `${((e.ts - ts0) / 1e6).toFixed(1)}+${(e.dur / 1e6).toFixed(1)}`).join("  "));
const argsKeys = new Set(); for (const e of d3d.slice(0, 5)) for (const k of Object.keys(e.args ?? {})) argsKeys.add(k);
console.log(`args keys: ${[...argsKeys].join(",") || "-"}`);
// B/E pairs left open
const open = new Map();
for (const e of ev.filter((x) => x.ph === "B" || x.ph === "E").sort((a, b) => a.ts - b.ts)) {
  const k = `${e.pid}:${e.tid}`; const st = open.get(k) ?? []; if (e.ph === "B") st.push(e); else st.pop(); open.set(k, st);
}
for (const [k, st] of open) for (const e of st) if (/Compile|Link|Executable|Program/i.test(e.name)) console.log(`open at end: ${e.name} [${th.get(k)}] since ${((e.ts - ts0) / 1e6).toFixed(1)} s`);
// busy compile threads per bin
const bin = +binS * 1e6;
const nb = Math.ceil((tEnd - ts0) / bin);
const busy = new Array(nb).fill(0);
for (const e of d3d) { for (let b = Math.floor((e.ts - ts0) / bin); b < nb && b * bin + ts0 < e.ts + e.dur; b++) { const lo = Math.max(e.ts, ts0 + b * bin), hi = Math.min(e.ts + e.dur, ts0 + (b + 1) * bin); if (hi > lo) busy[b] += (hi - lo) / bin; } }
console.log(`mean D3DCompile threads busy per ${binS} s bin (finished compiles only): ${busy.map((x) => x.toFixed(1)).join(" ")}`);
// renderer navigation marker: first CrRendererMain event with name containing "Navigation" or first GL call
const lk = ev.filter((e) => /LinkProgram|ProgramD3D::link|link/i.test(e.name) && e.ph === "X" && e.dur > 1e5);
console.log(`link-ish X events >100ms: ${lk.length}; ${lk.slice(0, 6).map((e) => `${e.name}[${th.get(`${e.pid}:${e.tid}`)}]@${((e.ts - ts0) / 1e6).toFixed(1)}+${(e.dur / 1e6).toFixed(1)}`).join("; ")}`);
const waits = ev.filter((e) => /wait/i.test(e.name) && e.ph === "X" && e.dur > 2e5 && /CrGpuMain|CrRendererMain|DedicatedWorker/.test(th.get(`${e.pid}:${e.tid}`) ?? ""));
console.log(`waits >200ms on main threads: ${waits.length}; ${waits.slice(0, 8).map((e) => `${e.name}[${th.get(`${e.pid}:${e.tid}`)}]@${((e.ts - ts0) / 1e6).toFixed(1)}+${(e.dur / 1e6).toFixed(2)}`).join("; ")}`);

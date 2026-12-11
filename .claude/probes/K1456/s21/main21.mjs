// K1456 S21: what the renderer's main thread (and its workers) ran in a window of a cold21 load, from its trace:
// complete events >= minMs on CrRendererMain / DedicatedWorker threads of the page's renderer, nested ones indented,
// with the script url / function name / module. Times are s from navigation (cold21's s21-origin alignment).
//   node --max-old-space-size=8192 main21.mjs <cold21 out.json> <trace.json> <fromS> <toS> [minMs=15]
import { readFileSync } from "node:fs";
const [, , outP, trP, fromS, toS, minS = "15"] = process.argv;
const R = JSON.parse(readFileSync(outP, "utf8"));
const T = JSON.parse(readFileSync(trP, "utf8"));
const ev = T.traceEvents ?? T;
const mark = ev.filter((e) => e.name === "s21-origin").pop();
const sOf = (ts) => (R.k.origin ?? 0) / 1000 + (ts - mark.ts) / 1e6;
const names = new Map();
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name);
const rpid = mark.pid;
const from = +fromS, to = +toS, min = +minS * 1000;
const rows = ev.filter((e) => e.pid === rpid && e.ph === "X" && e.dur >= min && sOf(e.ts) < to && sOf(e.ts + e.dur) > from)
  .filter((e) => /CrRendererMain|DedicatedWorker/.test(names.get(`${e.pid}:${e.tid}`) ?? ""))
  .sort((a, b) => a.tid - b.tid || a.ts - b.ts || b.dur - a.dur);
const stack = [];
for (const e of rows) {
  while (stack.length && (stack[stack.length - 1].tid !== e.tid || stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts)) stack.pop();
  const d = e.args?.data ?? e.args?.beginData ?? {};
  const what = d.url ? d.url.replace(/^.*\//, "") : d.functionName ? `${d.functionName}@${(d.url ?? "").replace(/^.*\//, "")}:${d.lineNumber ?? ""}` : d.name ?? d.type ?? "";
  console.log(`${names.get(`${e.pid}:${e.tid}`)?.slice(0, 16).padEnd(16)} ${"  ".repeat(stack.length)}${sOf(e.ts).toFixed(3)}+${(e.dur / 1000).toFixed(0)}ms ${e.name} ${what}`.slice(0, 200));
  stack.push(e);
}

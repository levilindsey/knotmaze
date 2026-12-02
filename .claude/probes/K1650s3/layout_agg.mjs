// K1650 s3: inside the longest task's forced layout - every event aggregated by name (count, total ms), and gaps.
//   node layout_agg.mjs <x.trace.json> [rank=0]
import { readFileSync } from "node:fs";
const [, , file, rank = "0"] = process.argv;
const raw = JSON.parse(readFileSync(file, "utf8"));
const ev = Array.isArray(raw) ? raw : raw.traceEvents;
const names = new Map();
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name);
const mains = new Set([...names].filter(([, n]) => n === "CrRendererMain").map(([k]) => k));
const tasks = ev.filter((e) => e.ph === "X" && e.name === "RunTask" && mains.has(`${e.pid}:${e.tid}`)).sort((a, b) => b.dur - a.dur);
const t = tasks[+rank]; const key = `${t.pid}:${t.tid}`;
const lay = ev.filter((e) => e.ph === "X" && `${e.pid}:${e.tid}` === key && e.ts >= t.ts && e.ts <= t.ts + t.dur && (e.name === "Document::UpdateStyleAndLayout" || e.name === "LocalFrameView::UpdateStyleAndLayout")).sort((a, b) => b.dur - a.dur)[0];
console.log(`task ${(t.dur / 1000).toFixed(1)} ms; layout ${(lay.dur / 1000).toFixed(2)} ms at +${((lay.ts - t.ts) / 1000).toFixed(1)}`);
const inL = ev.filter((e) => `${e.pid}:${e.tid}` === key && e.ts >= lay.ts && e.ts <= lay.ts + lay.dur && e !== lay);
const agg = new Map();
for (const e of inL) { const k = `${e.ph} ${e.name}`; const a = agg.get(k) ?? [0, 0]; a[0]++; a[1] += (e.dur ?? 0) / 1000; agg.set(k, a); }
for (const [k, [n, ms]] of [...agg].sort((a, b) => b[1][1] - a[1][1]).slice(0, 60)) console.log(`${ms.toFixed(2).padStart(8)} ms  ${String(n).padStart(5)}x  ${k}`);
// distinct categories seen
const cats = new Map(); for (const e of inL) cats.set(e.cat, (cats.get(e.cat) ?? 0) + 1); console.log("cats", JSON.stringify([...cats]));
// the long events with args
for (const e of inL.filter((e) => (e.dur ?? 0) > 1500).sort((a, b) => a.ts - b.ts)) console.log(`  +${((e.ts - lay.ts) / 1000).toFixed(2)} ${((e.dur) / 1000).toFixed(2)} ${e.name} ${JSON.stringify(e.args ?? {}).slice(0, 300)}`);

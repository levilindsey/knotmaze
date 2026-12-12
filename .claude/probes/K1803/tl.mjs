// K1456 S32 step 1: one cold load's timeline from navigation, from S28's cold28.mjs output (<out.json>, page clock =
// performance.now(), 0 = navigation) and its Chrome trace (env TRACE): the trace is put on the page clock through the
// "s21-origin" mark cold28 sets at document start (K.origin). Prints, sorted by time (s from navigation):
// the page's workers created, gf's compile worker created / sources posted / each link back (its own ms, so the
// link's start = done - own), main-context links (Pixi), page long tasks, gf's first pass and the loader gone; from
// the trace: each FXC compile span (>= 0.5 s on the GPU process's ThreadPoolForegroundWorker threads), and the long
// tasks (>= minMs) on the renderer's main thread and its worker threads (scene build, script evaluation).
//   node tl32.mjs <out.json> <trace.json> [minMs=40]
import { readFileSync } from "node:fs";
const [, , outF, trF, minS] = process.argv;
const minMs = +(minS || 40);
const R = JSON.parse(readFileSync(outF, "utf8"));
const K = R.k;
const ev = [];
const s = (ms) => (ms / 1000).toFixed(2);
for (const w of K.workers ?? []) ev.push([w.t, `page   worker created: ${w.name}`]);
if (K.gfAt >= 0) ev.push([K.gfAt, "page   __knotGf present (gf renderer up)"]);
if (K.wk.created >= 0) ev.push([K.wk.created, "page   gf compile worker created"]);
if (K.wk.srcAt >= 0) ev.push([K.wk.srcAt, `page   sources posted to the compile worker (${K.wk.n} programs, first [${(K.wk.first ?? []).join(",")}], par ${K.wk.par})`]);
for (const d of K.wk.done) {
  if (typeof d.idx !== "number") { if (d.all) ev.push([d.t, "page   worker: all linked"]); continue; }
  const len = (K.wk.lens ?? [])[d.idx];
  ev.push([d.t, `page   worker link back: idx ${d.idx} (fs ${len}) own ${d.ms} ms -> began ~${s(d.t - d.ms)}`]);
}
for (const l of K.links ?? []) if (l.fs > 0) ev.push([l.t, `page   main-context link: ${l.name || "?"} fs ${l.fs} (${l.c})`]);
for (const [t, d] of K.lt ?? []) if (d >= minMs) ev.push([t, `page   long task ${d} ms (to ${s(t + d)})`]);
if (K.pass1 >= 0) ev.push([K.pass1, "page   == gf first pass (first full picture)"]);
if (K.shown >= 0) ev.push([K.shown, "page   loader gone"]);
if (trF) {
  const raw = JSON.parse(readFileSync(trF, "utf8"));
  const tv = Array.isArray(raw) ? raw : raw.traceEvents;
  const pn = new Map(), tn = new Map();
  for (const e of tv) { if (e.ph !== "M") continue; if (e.name === "process_name") pn.set(e.pid, e.args?.name); if (e.name === "thread_name") tn.set(`${e.pid}:${e.tid}`, e.args?.name); }
  const o = tv.find((e) => e.name === "s21-origin");
  if (!o) console.log("(no s21-origin mark in the trace)");
  else {
    const at = (ts) => K.origin + (ts - o.ts) / 1000;
    const rpid = o.pid;
    for (const e of tv) {
      if (e.ph !== "X" || !(e.dur > 0)) continue;
      const p = String(pn.get(e.pid) || ""), th = String(tn.get(`${e.pid}:${e.tid}`) || "");
      const t = at(e.ts);
      if (t < -500) continue;
      if (/GPU/i.test(p) && /ThreadPoolForegroundWorker/.test(th) && e.dur >= 5e5) ev.push([t, `trace  FXC compile start tid ${e.tid} (${e.name}), ends ${s(at(e.ts + e.dur))}, ${(e.dur / 1e6).toFixed(2)} s`]);
      else if (e.pid === rpid && e.dur >= minMs * 1000 && /^(RunTask|ThreadControllerImpl::RunTask|EvaluateScript|v8.compile|FunctionCall|ParseHTML)$/.test(e.name))
        ev.push([t, `trace  ${th}: ${e.name} ${Math.round(e.dur / 1000)} ms (to ${s(at(e.ts + e.dur))})${e.args?.data?.url ? " " + String(e.args.data.url).slice(-50) : ""}${e.args?.data?.functionName ? " fn " + e.args.data.functionName : ""}`]);
      else if (/GPU/i.test(p) && /CrGpuMain/.test(th) && e.dur >= minMs * 1000) ev.push([t, `trace  GPU main: ${e.name} ${Math.round(e.dur / 1000)} ms`]);
    }
  }
}
ev.sort((a, b) => a[0] - b[0]);
console.log(`navigation = 0 s; pre ${R.pre ?? "-"} ms; url ${R.url}`);
for (const [t, m] of ev) console.log(`${s(t).padStart(7)} ${m}`);

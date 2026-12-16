// K1805 s11b (ana11b.mjs): where a traced load's time went. Reads a Chrome trace (cold11b.mjs TRACE=) and its load json,
// maps the trace clock onto the page's performance.now() (the 'k11b-t0' TimeStamp, res.k.ts0), then prints per process
// and thread: busy time in [from, to] ms (top-level complete events), the longest events, and every event whose name
// matches GREP (default: shader, pipeline, tint, compile, cache, blob, dxc, fxc, wgsl).
//   node ana11b.mjs <trace.json> <load.json> [from=0] [to=full+200] [top=25]
// env: GREP=<regex>; PROC=<regex> only processes whose name matches; MIN=<ms> shortest event listed (default 2).
import { readFileSync } from "node:fs";

const [, , trf, ldf, fromA, toA, topA = "25"] = process.argv;
const tr = JSON.parse(readFileSync(trf, "utf8"));
const ev = Array.isArray(tr) ? tr : tr.traceEvents;
const ld = JSON.parse(readFileSync(ldf, "utf8"));
const k0 = ev.find((e) => e.name === "TimeStamp" && (e.args?.data?.message === "k11b-t0"));
if (!k0) { console.log("no k11b-t0 TimeStamp in the trace"); process.exit(2); }
const ts0 = ld.k?.ts0 ?? 0;
const P = (ts) => (ts - k0.ts) / 1000 + ts0; // trace us -> page ms
const from = fromA ? +fromA : 0;
const to = toA ? +toA : (ld.full ?? 3000) + 200;
const top = +topA;
const MIN = +(process.env.MIN ?? 2);
const GREP = new RegExp(process.env.GREP ?? "shader|pipeline|tint|compile|cache|blob|dxc|fxc|wgsl", "i");
const procRe = process.env.PROC ? new RegExp(process.env.PROC, "i") : null;
const pname = new Map(), tname = new Map();
for (const e of ev) {
  if (e.ph !== "M") continue;
  if (e.name === "process_name") pname.set(e.pid, e.args?.name);
  if (e.name === "thread_name") tname.set(`${e.pid}:${e.tid}`, e.args?.name);
}
// complete events (X) plus B/E pairs, within the window
const spans = [];
const open = new Map();
for (const e of ev) {
  if (e.ph === "X" && e.dur != null) spans.push({ pid: e.pid, tid: e.tid, name: e.name, cat: e.cat, s: P(e.ts), d: e.dur / 1000, args: e.args });
  else if (e.ph === "B") { const k = `${e.pid}:${e.tid}`; (open.get(k) ?? open.set(k, []).get(k)).push(e); }
  else if (e.ph === "E") { const k = `${e.pid}:${e.tid}`; const b = open.get(k)?.pop(); if (b) spans.push({ pid: e.pid, tid: e.tid, name: b.name, cat: b.cat, s: P(b.ts), d: (e.ts - b.ts) / 1000, args: b.args }); }
}
const inWin = spans.filter((x) => x.s + x.d > from && x.s < to);
const byThread = new Map();
for (const x of inWin) { const k = `${x.pid}:${x.tid}`; (byThread.get(k) ?? byThread.set(k, []).get(k)).push(x); }
const f1 = (v) => v.toFixed(1);
console.log(`window ${from}..${f1(to)} ms (page clock); full ${f1(ld.full)}; backend ${ld.backend}`);
if (ld.wg) console.log("wg jobs: " + (ld.wg.jobs ?? []).map((j) => `${j.kind} at ${f1(j.at)} tx ${f1(j.translatedAt)} ready ${f1(j.readyAt)}`).join("; "));
if (ld.prog?.length) console.log("gl prog: " + ld.prog.map((p) => p.join(" ")).join("; "));
const rows = [];
for (const [k, xs] of byThread) {
  const pid = +k.split(":")[0];
  const pn = pname.get(pid) ?? "?";
  if (procRe && !procRe.test(pn)) continue;
  // busy: union of spans clipped to the window
  const iv = xs.map((x) => [Math.max(from, x.s), Math.min(to, x.s + x.d)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
  let busy = 0, ce = -1e18;
  for (const [a, b] of iv) { if (b <= ce) continue; busy += b - Math.max(a, ce); ce = b; }
  rows.push({ k, pn, tn: tname.get(k) ?? "?", busy, n: xs.length, xs });
}
rows.sort((a, b) => b.busy - a.busy);
for (const r of rows.slice(0, 30)) console.log(`${r.pn.padEnd(16)} ${String(r.tn).padEnd(34)} busy ${f1(r.busy).padStart(7)} ms  events ${r.n}`);
for (const r of rows.slice(0, 12)) {
  if (r.busy < 20) continue;
  const lg = r.xs.filter((x) => x.d >= MIN).sort((a, b) => b.d - a.d).slice(0, top);
  console.log(`\n== ${r.pn} / ${r.tn} (busy ${f1(r.busy)}): longest`);
  for (const x of lg.sort((a, b) => a.s - b.s)) console.log(`  ${f1(x.s).padStart(8)} +${f1(x.d).padStart(7)}  ${x.name} [${x.cat}]${x.args && Object.keys(x.args).length ? " " + JSON.stringify(x.args).slice(0, 160) : ""}`);
}
console.log(`\n== events matching ${GREP} (>= ${MIN} ms unless 0-dur instant)`);
const g = inWin.filter((x) => GREP.test(x.name) && (x.d >= MIN)).sort((a, b) => a.s - b.s);
for (const x of g.slice(0, 200)) console.log(`  ${f1(x.s).padStart(8)} +${f1(x.d).padStart(7)}  ${(pname.get(x.pid) ?? "?").slice(0, 14)}/${String(tname.get(`${x.pid}:${x.tid}`) ?? x.tid).slice(0, 26)}  ${x.name} [${x.cat}]`);

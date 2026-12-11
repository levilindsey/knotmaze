// K1456 S21 step 2: the compile timeline of one cold21.mjs load from its Chrome trace and cpu21 csv.
// Every D3DCompile >= 30 ms (GPU process): start and end in s from navigation, the thread, the CPU that thread used in
// that window (cpu/wall: 1.0 = never starved), and how many other D3DCompiles overlapped it. Then the renderer's
// threads by name (main, workers) and every process's cores over [0, first pass], and the GPU process's busy threads.
//   node --max-old-space-size=8192 trace21.mjs <cold21 out.json> <trace.json> <cpu.csv> [minMs=30]
import { readFileSync } from "node:fs";
import { cpuSum } from "./cpusum21.mjs";
const [, , outP, traceP, csvP, minS = "30"] = process.argv;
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
// epoch ms of a trace ts: the mark was made at page time K.origin
const epochOf = (ts) => R.T0 + R.k.origin + (ts - mark.ts) / 1000;
const navEpoch = R.T0; // page time 0
const sec = (ep) => ((ep - navEpoch) / 1000).toFixed(2);
const csv = readFileSync(csvP, "utf8");
const rows = csv.trim().split(/\r?\n/).map((l) => l.split(","));
const thr = new Map(); // tid -> [{t,c}]
for (const [t, , ty, c] of rows) { if (!ty.includes(":")) continue; const tid = ty.split(":")[1]; if (!thr.has(tid)) thr.set(tid, []); thr.get(tid).push({ t: +t, c: +c }); }
const at = (s, t) => { if (!s || !s.length) return NaN; if (t <= s[0].t) return s[0].c; if (t >= s[s.length - 1].t) return s[s.length - 1].c;
  for (let i = 1; i < s.length; i++) if (s[i].t >= t) { const a = s[i - 1], b = s[i]; return a.c + (b.c - a.c) * (t - a.t) / Math.max(1, b.t - a.t); } return NaN; };
const minMs = +minS;
const comp = evs.filter((e) => e.name === "D3DCompile" && e.ph === "X" && (e.dur ?? 0) >= minMs * 1000)
  .map((e) => ({ s: epochOf(e.ts), e: epochOf(e.ts + e.dur), dur: e.dur / 1000, tid: String(e.tid), thread: tname.get(`${e.pid}:${e.tid}`), proc: pname.get(e.pid), args: e.args }));
comp.sort((a, b) => a.s - b.s);
console.log(`D3DCompile >= ${minMs} ms: ${comp.length} (trace marks ${marks.length})`);
for (const c of comp) {
  const s = thr.get(c.tid); const cpu = at(s, c.e) - at(s, c.s);
  const ov = comp.filter((o) => o !== c && o.s < c.e && o.e > c.s).length;
  const tgt = c.args?.data?.target ?? c.args?.target ?? "";
  console.log(`  ${sec(c.s).padStart(7)}-${sec(c.e).padStart(6)} s  ${(c.dur / 1000).toFixed(2).padStart(6)} s  cpu/wall ${isNaN(cpu) ? "-" : (cpu / c.dur).toFixed(2)}  overlap ${ov}  ${c.thread ?? "?"} ${c.tid} ${tgt}`);
}
// concurrency profile of D3DCompile (seconds with n running)
const pts = [...new Set(comp.flatMap((c) => [c.s, c.e]))].sort((a, b) => a - b);
const conc = {};
for (let i = 1; i < pts.length; i++) { const m = (pts[i - 1] + pts[i]) / 2; const n = comp.filter((c) => c.s <= m && c.e > m).length; conc[n] = (conc[n] ?? 0) + (pts[i] - pts[i - 1]) / 1000; }
console.log(`D3DCompile concurrency (s at n running): ${Object.entries(conc).map(([n, s]) => `${n}:${s.toFixed(1)}`).join(" ")}`);
// other long GPU-process / renderer slices of interest
const want = /^(ShaderTranslateTaskD3D::run|GetPixelExecutableTask::run|GetVertexExecutableTask::run|Program::MainLinkLoadEvent::wait|GLES2Implementation::GetProgramiv|GLES2DecoderPassthroughImpl::DoLinkProgram|ProgramD3D::link)$/;
const other = evs.filter((e) => want.test(e.name) && (e.dur ?? 0) >= 100000);
const byName = {};
for (const e of other) { const k = `${e.name} [${tname.get(`${e.pid}:${e.tid}`) ?? e.tid}]`; (byName[k] ??= []).push(`${sec(epochOf(e.ts))}+${(e.dur / 1e6).toFixed(1)}`); }
for (const [k, v] of Object.entries(byName)) console.log(`  ${k}: ${v.slice(0, 12).join(" ")}${v.length > 12 ? ` (+${v.length - 12})` : ""}`);
// process cores and renderer threads by name over [0, first pass]
const p1 = R.k.pass1 > 0 ? R.T0 + R.k.pass1 : R.T0 + 30000;
const S = cpuSum(csv, navEpoch, p1);
console.log(`cores 0..pass1 (${((p1 - navEpoch) / 1000).toFixed(2)} s): ${JSON.stringify(S.procCores)}`);
for (const [k, v] of Object.entries(S.threads)) {
  const named = v.top.map((x) => { const [tid, ms] = x.split(":"); const nm = [...tname.entries()].find(([kk]) => kk.endsWith(":" + tid))?.[1] ?? "?"; return `${nm}(${tid}):${ms}`; });
  console.log(`  ${k} busy max ${v.maxBusy} mean ${v.meanBusy} hist ${JSON.stringify(v.hist)} top ${named.join(" ")}`);
}

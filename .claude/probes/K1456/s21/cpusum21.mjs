// K1456 S21: summarize a cpu21.ps1 csv over a window. Per process type: CPU ms in the window and average cores
// (CPU ms / wall ms). For the GPU process (and renderers) per thread: busy threads per sample interval (a thread
// counts as busy in an interval when it used > 50% of it), the histogram of that count, and the top threads.
//   node cpusum21.mjs <csv> <fromEpochMs> <toEpochMs> [label]
// As a module: import { cpuSum } and call cpuSum(csvText, from, to).
import { readFileSync } from "node:fs";
export function cpuSum(text, from, to) {
  const rows = text.trim().split(/\r?\n/).map((l) => { const [t, pid, ty, c] = l.split(","); return { t: +t, pid, ty, c: +c }; });
  const series = new Map(); // key pid|ty -> [{t,c}]
  for (const r of rows) { const k = `${r.pid}|${r.ty}`; if (!series.has(k)) series.set(k, []); series.get(k).push(r); }
  const at = (s, t) => { // cpu ms at time t (linear between samples, clamped)
    if (t <= s[0].t) return s[0].c; if (t >= s[s.length - 1].t) return s[s.length - 1].c;
    for (let i = 1; i < s.length; i++) if (s[i].t >= t) { const a = s[i - 1], b = s[i]; return a.c + (b.c - a.c) * (t - a.t) / Math.max(1, b.t - a.t); }
    return s[s.length - 1].c;
  };
  const wall = to - from;
  const procs = {}; const threads = {};
  for (const [k, s] of series) {
    const [pid, ty] = k.split("|");
    const used = at(s, to) - at(s, from);
    if (ty.includes(":")) { const base = ty.split(":")[0]; (threads[`${base}#${pid}`] ??= []).push({ tid: ty.split(":")[1], used, s }); }
    else { procs[ty] = (procs[ty] ?? 0) + used; }
  }
  const out = { wallMs: wall, procCores: Object.fromEntries(Object.entries(procs).map(([k, v]) => [k, +(v / wall).toFixed(2)])), threads: {} };
  for (const [k, ths] of Object.entries(threads)) {
    // sample times from the first thread's series
    const ts = [...new Set(ths.flatMap((x) => x.s.map((r) => r.t)))].filter((t) => t >= from && t <= to).sort((a, b) => a - b);
    const hist = {}; let maxBusy = 0; let sumBusy = 0; let n = 0;
    for (let i = 1; i < ts.length; i++) {
      const dt = ts[i] - ts[i - 1]; if (dt <= 0) continue;
      let busy = 0;
      for (const th of ths) { const d = at(th.s, ts[i]) - at(th.s, ts[i - 1]); if (d > 0.5 * dt) busy++; }
      hist[busy] = (hist[busy] ?? 0) + 1; maxBusy = Math.max(maxBusy, busy); sumBusy += busy; n++;
    }
    const top = ths.filter((x) => x.used > 200).sort((a, b) => b.used - a.used).slice(0, 10).map((x) => `${x.tid}:${Math.round(x.used)}`);
    out.threads[k] = { maxBusy, meanBusy: n ? +(sumBusy / n).toFixed(2) : 0, hist, top };
  }
  return out;
}
if (process.argv[1] && process.argv[1].endsWith("cpusum21.mjs")) {
  const [, , csv, from, to, label = ""] = process.argv;
  console.log(label, JSON.stringify(cpuSum(readFileSync(csv, "utf8"), +from, +to)));
}

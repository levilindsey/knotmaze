// K1777 s1: did the screen update while gf's first-draw compile ran? Over page time [fromMs, toMs] (navigationStart, as
// trace_sum.mjs): the frames presented (slices named like Present / SwapBuffers / DrawAndSwap, per thread: count and the
// longest gap between them) and the longest slices on CrGpuMain and the viz threads.
//   node presents.mjs <trace.json> <fromMs> <toMs>
import { readFileSync } from "node:fs";
const [, , file, fromArg, toArg] = process.argv;
const from = +fromArg, to = +toArg;
const j = JSON.parse(readFileSync(file, "utf8"));
const ev = j.traceEvents ?? j;
const th = new Map();
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") th.set(`${e.pid}:${e.tid}`, e.args.name);
let t0 = Infinity;
for (const e of ev) if (e.name === "navigationStart" && e.ts) t0 = Math.min(t0, e.ts);
const pt = (e) => (e.ts - t0) / 1000;
const pres = new Map(), longs = [];
for (const e of ev) {
  if (!e.ts || (e.ph !== "X" && e.ph !== "B")) continue;
  const t = pt(e); if (t < from || t > to) continue;
  const name = th.get(`${e.pid}:${e.tid}`) ?? `${e.pid}:${e.tid}`;
  if (/Present|SwapBuffers|DrawAndSwap/.test(e.name)) { const k = `${name} ${e.name}`; if (!pres.has(k)) pres.set(k, []); pres.get(k).push(t); }
  if (e.ph === "X" && e.dur > 200000 && /CrGpuMain|Viz|DrDc|Compositor/.test(name)) longs.push([Math.round(t), Math.round(e.dur / 1000), name, e.name]);
}
for (const [k, ts] of pres) {
  ts.sort((a, b) => a - b); let mx = 0, at = -1;
  for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > mx) { mx = ts[i] - ts[i - 1]; at = ts[i - 1]; }
  console.log(`${k}: ${ts.length} in window, first ${Math.round(ts[0])} last ${Math.round(ts[ts.length - 1])}, longest gap ${Math.round(mx)}ms@${Math.round(at)}`);
}
longs.sort((a, b) => b[1] - a[1]);
for (const l of longs.slice(0, 8)) console.log(`long ${l[1]}ms@${l[0]} ${l[2]} ${l[3]}`);

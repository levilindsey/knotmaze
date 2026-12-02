// K1643 s12: the table's columns per run and phase, plus the mean of runs sharing a prefix (tA1, tA2 -> tA).
//   node sum12.mjs <dir> [<dir>...]
// Columns: fps, frame interval p50/p95, main busy % (CDP tasks), rAF callback ms p50/p95, gf worker build (workMs) p50,
// main's gap window (gwMs) p50, gf pass GPU ms p50, GPU ms/s, physics substeps/s, installs/s (gf builds shown), passes/s.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const f1 = (x) => (x == null || Number.isNaN(x) ? "-" : Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1));
const p = (s, k = "p50") => (s && s.n ? s[k] : null);
const rows = [];
for (const dir of process.argv.slice(2)) {
  for (const fn of readdirSync(dir).filter((f) => /^[a-zA-Z0-9]+\.json$/.test(f)).sort()) {
    let j; try { j = JSON.parse(readFileSync(join(dir, fn), "utf8")); } catch { continue; }
    const name = fn.slice(0, -5);
    if (j.load) {
      const L = j.load, ms = L.ms ?? {}, ls = L.longSummary ?? {};
      rows.push({ name, ph: "load", v: { firstFrameS: ms.firstFrame / 1000, gfSwitchS: ms.gfSwitch / 1000, gfFirstPassS: ms.gfFirstPass / 1000, longN: ls.n, longTotalS: ls.totalMs / 1000, longestS: ls.longest / 1000 } });
    }
    const ws = [["settle", j.settle], ["rest", j.rest], ["drag", j.drag], ["moves", j.game?.allMoves], ["finish", j.game?.finish]];
    for (const [ph, w] of ws) {
      if (!w) continue;
      const s = w.wallMs / 1000, gf = w.gf ?? {};
      rows.push({ name, ph, v: { wallS: s, fps: w.fps, ivP50: p(w.interval), ivP95: p(w.interval, "p95"), mainBusy: w.cdp?.mainBusyPct, rafP50: p(w.rafMs), rafP95: p(w.rafMs, "p95"),
        work: p(gf.workMs), gw: p(gf.gwMs), pass: p(w.gpuGf), gpuS: w.gpuMsPerS, physS: w.physMsPerS, sub: w.substepsPerS, inst: w.gfRebuilds / s, passS: w.gfPasses / s, asleep: w.asleep ? 1 : 0, plucks: w.plucks ?? null } });
    }
  }
}
const keys = (v) => Object.keys(v);
const line = (label, ph, v) => `${label.padEnd(5)} ${ph.padEnd(6)} ` + keys(v).map((k) => `${k} ${f1(v[k])}`).join("  ");
for (const r of rows) console.log(line(r.name, r.ph, r.v));
console.log("---- means by prefix (name minus its trailing digit) ----");
const groups = new Map();
for (const r of rows) { const g = r.name.replace(/\d+$/, "") + "|" + r.ph; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r.v); }
for (const [g, vs] of groups) {
  const [label, ph] = g.split("|"), m = {};
  for (const k of keys(vs[0])) { const xs = vs.map((v) => v[k]).filter((x) => x != null && !Number.isNaN(x)); m[k] = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; }
  console.log(line(`${label}x${vs.length}`, ph, m));
}

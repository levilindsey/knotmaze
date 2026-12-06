// diag1206 dragcost: one line per run for a phase (default drag), then means by prefix (name minus trailing digits).
//   node sum.mjs <phase> <dir> [<dir>...]
// Columns: fps; frame interval p50/p95; main busy % (CDP tasks); rAF ms p50; physics ms/s (worker step wall), substeps/s,
// sim/wall (substeps/120), ms a substep; lag ms/s; installs/s; gf worker build p50 (workMs); main per install p50 (mainMs),
// gap window p50 (gwMs), upload p50 (uploadMs), cpu pass p50 (cpuPassMs); gf pass GPU p50 and passes/s; other GPU p50 a
// frame; GPU ms/s; app cost ms a frame (__knotPerf); throttle rate and how many targets took it.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const [, , phase = "drag", ...dirs] = process.argv;
const f1 = (x) => (x == null || Number.isNaN(x) ? "-" : Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2));
const p = (s, k = "p50") => (s && s.n ? s[k] : null);
const rows = [];
for (const dir of dirs) for (const fn of readdirSync(dir).filter((f) => /^[\w-]+\.json$/.test(f)).sort()) {
  let j; try { j = JSON.parse(readFileSync(join(dir, fn), "utf8")); } catch { continue; }
  const w = j[phase]; if (!w) continue;
  const s = w.wallMs / 1000, gf = w.gf ?? {};
  const th = j.throttle ? `${j.throttle.rate}x:${j.throttle.applied.main === "ok" ? "m" : "-"}${Object.values(j.throttle.applied.workers).filter((x) => x === "ok").length}/${Object.keys(j.throttle.applied.workers).length}` : "1x";
  rows.push({ name: fn.slice(0, -5), th, v: { fps: w.fps, iv50: p(w.interval), iv95: p(w.interval, "p95"), busy: w.cdp?.mainBusyPct, raf50: p(w.rafMs),
    physS: w.physMsPerS, subS: w.substepsPerS, simW: w.substepsPerS / 120, msSub: w.substepsPerS ? w.physMsPerS / w.substepsPerS : null, lagS: w.lagMsPerS,
    inst: w.gfRebuilds / s, work: p(gf.workMs), main: p(gf.mainMs), gw: p(gf.gwMs), upl: p(gf.uploadMs), cpuP: p(gf.cpuPassMs),
    pass: p(w.gpuGf), passS: w.gfPasses / s, gOth: p(w.gpuOther), gpuS: w.gpuMsPerS, app: w.appCostMsPerFrame, chan: w.chan?.builds != null ? 1 : 0 } });
}
const line = (label, th, v) => `${label.padEnd(8)} ${th.padEnd(9)} ` + Object.keys(v).map((k) => `${k} ${f1(v[k])}`).join(" ");
for (const r of rows) console.log(line(r.name, r.th, r.v));
console.log("---- means by prefix ----");
const groups = new Map();
for (const r of rows) { const g = r.name.replace(/\d+$/, ""); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); }
for (const [g, rs] of groups) {
  const m = {}; for (const k of Object.keys(rs[0].v)) { const xs = rs.map((r) => r.v[k]).filter((x) => x != null && !Number.isNaN(x)); m[k] = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; }
  console.log(line(`${g}x${rs.length}`, rs[0].th, m));
}

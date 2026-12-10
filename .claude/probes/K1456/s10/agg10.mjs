// K1456 S10 checks 7 and 8: over the fl capture runs, all-linked time per run, and the longest page frame (ms) at
// the first picture (pass1 .. +1 s, from longFull), at the reveal's end (evGaps rv=off) and at each gf ready
// cluster after it (ready events within 1 s grouped). Master has two programs fewer than the change, so clusters
// are aligned from the last one back; the change's extra early clusters are listed as "s only".
//   node agg10.mjs <run dir>...      (dir names end <n>-<m|s>-fl-a4)
import { readFileSync } from "node:fs";

const runs = { m: [], s: [] };
for (const dir of process.argv.slice(2)) {
  const b = dir.match(/-(m|s)-fl-/)[1];
  const s = JSON.parse(readFileSync(`${dir}/fc.json`, "utf8")).summary;
  const mx = (g) => { const v = g.match(/max(<?)([\d.]+)/); return v ? +v[2] : NaN; };
  const first = Math.max(...(s.longFull || []).map((x) => x.split(":").map(Number)).filter(([t]) => t >= s.pass1 - 0.05 && t <= s.pass1 + 1).map(([, v]) => v), 0);
  const ev = (s.evGaps || []).map((g) => ({ t: +g.split(":")[0], what: g.split(" ")[0].split(":")[1], max: mx(g) }));
  const rv = ev.find((e) => e.what === "rv=off");
  const cl = [];
  for (const e of ev.filter((e) => e.what.startsWith("ready") && e.t > rv.t)) {
    const c = cl[cl.length - 1];
    if (c && e.t - c.t1 <= 1) { c.t1 = e.t; c.max = Math.max(c.max, e.max); c.r.push(e.what.slice(6)); }
    else cl.push({ t0: e.t, t1: e.t, max: e.max, r: [e.what.slice(6)] });
  }
  runs[b].push({ dir: dir.split(/[\\/]/).pop(), all: s.all, pass1: s.pass1, first, rev: rv.max, cl });
}
const med = (a) => { const v = [...a].sort((x, y) => x - y); return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; };
const f = (v) => (v <= 40 ? "<40" : v.toFixed(1));
for (const b of ["m", "s"]) for (const r of runs[b]) console.log(`${r.dir}: pass1 ${r.pass1.toFixed(2)} all ${r.all} clusters ${r.cl.map((c) => `[${c.r.join(",")}]@${c.t0.toFixed(1)}:${f(c.max)}`).join(" ")}`);
const row = (name, mv, sv) => console.log(`${name.padEnd(22)} m ${mv.map(f).join(" / ").padEnd(20)} med ${f(med(mv)).padEnd(6)} | s ${sv.map(f).join(" / ").padEnd(20)} med ${f(med(sv)).padEnd(6)} | s-m ${(med(sv) - med(mv)).toFixed(1)}`);
row("first picture", runs.m.map((r) => r.first), runs.s.map((r) => r.first));
row("reveal end", runs.m.map((r) => r.rev), runs.s.map((r) => r.rev));
const nm = Math.min(...runs.m.map((r) => r.cl.length)), ns = Math.min(...runs.s.map((r) => r.cl.length));
for (let k = 0; k < ns - nm; k++) { const sv = runs.s.map((r) => r.cl[k].max); console.log(`s only [${runs.s[0].cl[k].r.join(",")}]`.padEnd(22) + ` s ${sv.map(f).join(" / ")} med ${f(med(sv))}`); }
for (let k = 1; k <= nm; k++) {
  const mc = runs.m.map((r) => r.cl[r.cl.length - nm - 1 + k]), sc = runs.s.map((r) => r.cl[r.cl.length - nm - 1 + k]);
  row(`swap m[${mc[0].r.join(",")}] s[${sc[0].r.join(",")}]`, mc.map((c) => c.max), sc.map((c) => c.max));
}
row("all linked (s)", runs.m.map((r) => r.all), runs.s.map((r) => r.all));
console.log(`all linked: s/m median ${((med(runs.s.map((r) => r.all)) / med(runs.m.map((r) => r.all)) - 1) * 100).toFixed(1)}%, first cold run s/m ${((runs.s[0].all / runs.m[0].all - 1) * 100).toFixed(1)}%`);

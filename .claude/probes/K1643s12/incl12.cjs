// K1643 s12: inclusive and self ms of named functions in one .cpuprofile, total and per frame (or per second).
//   node incl12.cjs <file.cpuprofile> <frames|0> <fn1,fn2,...>     (frames 0: per second of the profile's wall)
const fs = require("fs");
const [f, framesArg, fnsArg] = process.argv.slice(2);
const fns = fnsArg.split(",");
const p = JSON.parse(fs.readFileSync(f, "utf8"));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const incl = new Map(fns.map((k) => [k, 0])), self = new Map(fns.map((k) => [k, 0])), calls = new Map(fns.map((k) => [k, new Map()]));
let total = 0;
for (let i = 0; i < p.samples.length; i++) {
  const dt = (p.timeDeltas[i + 1] ?? 0) / 1000; total += dt;
  const id0 = p.samples[i]; const n0 = byId.get(id0).callFrame.functionName;
  if (self.has(n0)) self.set(n0, self.get(n0) + dt);
  const seen = new Set(); let cur = id0;
  while (cur != null) { const n = byId.get(cur).callFrame.functionName; if (incl.has(n) && !seen.has(n)) { seen.add(n); incl.set(n, incl.get(n) + dt);
      const pa = parent.get(cur); const pn = pa != null ? byId.get(pa).callFrame.functionName || "(anon)" : "-"; calls.get(n).set(pn, (calls.get(n).get(pn) ?? 0) + dt); }
    cur = parent.get(cur); }
}
const fr = +framesArg; const per = fr > 0 ? fr : total / 1000; const unit = fr > 0 ? "ms/frame" : "ms/s";
console.log(`${f.split(/[\\/]/).pop()}: wall ${(total / 1000).toFixed(1)} s, per = ${per.toFixed(1)} ${fr > 0 ? "frames" : "s"}`);
for (const k of fns) {
  const top = [...calls.get(k)].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, ms]) => `${n} ${(ms / per).toFixed(2)}`).join(", ");
  console.log(`  ${k}: incl ${(incl.get(k) / per).toFixed(3)} ${unit} (${incl.get(k).toFixed(0)} ms), self ${(self.get(k) / per).toFixed(3)}; callers ${top}`);
}

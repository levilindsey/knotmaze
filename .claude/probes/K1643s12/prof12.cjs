// K1643 s12: per run, each profiled target's busy share and its top self functions as ms a frame (frames = the
// phase window's rAF frames from the run's json), plus each top function's heaviest caller chain.
//   node prof12.cjs <dir> <run> [phase=rest|drag|game] [top=10]
const fs = require("fs");
const path = require("path");
const [dir, run, phaseArg, topArg] = process.argv.slice(2);
const TOP = +(topArg ?? 10);
const j = JSON.parse(fs.readFileSync(path.join(dir, `${run}.json`), "utf8"));
const frameCount = (ph) => {
  if (ph === "game") return (j.game?.allMoves?.frames ?? 0) + (j.game?.finish?.frames ?? 0);
  return j[ph]?.frames ?? 0;
};
const files = fs.readdirSync(dir).filter((f) => f.startsWith(`${run}.json.`) && f.endsWith(".cpuprofile"));
for (const f of files) {
  const [, , target, ph] = f.split(".").slice(0, 4).length === 4 ? f.split(".") : [];
  const parts = f.slice(`${run}.json.`.length, -".cpuprofile".length).split(".");
  const ph2 = parts.pop(), tgt = parts.join(".");
  if (phaseArg && ph2 !== phaseArg) continue;
  const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const self = new Map(); let total = 0, idle = 0;
  for (let i = 0; i < p.samples.length; i++) { const dt = (p.timeDeltas[i + 1] ?? 0) / 1000; total += dt; const id = p.samples[i]; if (byId.get(id).callFrame.functionName === "(idle)") idle += dt; self.set(id, (self.get(id) ?? 0) + dt); }
  const nm = (n) => n.callFrame.functionName || "(anon)";
  const byName = new Map();
  for (const [id, ms] of self) { const k = nm(byId.get(id)); if (k === "(idle)" || k === "(root)") continue; const e = byName.get(k) ?? { ms: 0, chains: new Map() }; e.ms += ms;
    const ch = []; let cur = parent.get(id); while (cur != null && ch.length < 4) { const k2 = nm(byId.get(cur)); if (k2 !== "(root)") ch.push(k2); cur = parent.get(cur); }
    const ck = ch.join(" < "); e.chains.set(ck, (e.chains.get(ck) ?? 0) + ms); byName.set(k, e); }
  const fr = frameCount(ph2) || 1, busy = total - idle;
  console.log(`== ${run} ${ph2} ${tgt}: wall ${(total / 1000).toFixed(1)} s, busy ${(100 * busy / total).toFixed(1)} %, ${(busy / fr).toFixed(2)} ms/frame over ${fr} frames`);
  for (const [k, e] of [...byName].sort((a, b) => b[1].ms - a[1].ms).slice(0, TOP)) {
    const [ck] = [...e.chains].sort((a, b) => b[1] - a[1])[0];
    console.log(`  ${(e.ms / fr).toFixed(2).padStart(6)} ms/f ${(100 * e.ms / busy).toFixed(1).padStart(5)} %  ${k}  < ${ck}`);
  }
}

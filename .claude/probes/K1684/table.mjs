// K1684 (table.mjs): the sitting's tables from out/k1684_<label>.json: per link and setting, the median and the
// spread [min-max] of the reps.   node table.mjs <label> [more labels...]
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const runs = []; let sha = null;
for (const l of process.argv.slice(2)) { const j = JSON.parse(readFileSync(join(here, `out/k1684_${l}.json`), "utf8")); sha ??= j.sha; for (const r of j.runs) runs.push(r); if (j.error) console.log(`${l}: ERROR ${j.error}`); }
const med = (a) => { const s = a.filter((v) => v != null && Number.isFinite(v)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const cell = (a, d = 2) => { const s = a.filter((v) => v != null && Number.isFinite(v)); if (!s.length) return "-"; const f = (v) => (+v).toFixed(d);
  return `${f(med(s))} [${f(Math.min(...s))}-${f(Math.max(...s))}]`; };
const skin = (th) => +((th?.temps ?? []).find((x) => x.startsWith("VIRTUAL-SKIN"))?.split(" ")[1] ?? NaN);
console.log(`build ${sha}`);
for (const r of runs.filter((x) => x.kind === "cold")) {
  console.log(`cold ${r.url}: firstFrame ${r.ms?.firstFrame} gfSwitch ${r.ms?.gfSwitch} gfFirstPass ${r.ms?.gfFirstPass} gfFirstComposite ${r.ms?.gfFirstComposite} firstAsleep ${r.ms?.firstAsleep} | longest task to composite ${r.longestTaskToComposite} (${r.longTasksToComposite} tasks), all ${r.longestTaskAll} | longest frame ${r.longestFrame} at ${r.longestFrameAt} | compile ${JSON.stringify(r.stats)} | skin ${skin(r.thermal)}`);
}
const drags = runs.filter((x) => x.kind === "drag");
const keys = [...new Set(drags.map((r) => `${r.link}:${r.setting}`))];
const rows = (title, cols) => { console.log(`\n${title}`); console.log(["link:setting", "n", ...cols.map((c) => c[0])].join(" | "));
  for (const k of keys) { const a = drags.filter((r) => `${r.link}:${r.setting}` === k); console.log([k, a.length, ...cols.map(([, f, d]) => cell(a.map(f), d))].join(" | ")); } };
rows("REST (K1689): 10 s window 5 s after sleep", [
  ["fps", (r) => r.rest?.fps, 1], ["frame p50", (r) => r.rest?.p50, 1], ["GPU ms/s", (r) => r.rest?.gpuMsPerS, 1], ["gf pass GPU p50", (r) => r.rest?.gfPassGpuP50, 2],
  ["passes/s", (r) => r.rest?.passesPerS, 1], ["gf cpu pass p50", (r) => r.rest?.gfCpuPassP50, 2], ["gpu clk p50 MHz", (r) => r.rest?.clocks?.gpu?.[1], 0], ["gpu clk p90", (r) => r.rest?.clocks?.gpu?.[2], 0],
  ["pulses", (r) => r.rest?.pulses, 0], ["asleep end", (r) => (r.rest?.asleep1 ? 1 : 0), 0], ["substeps", (r) => r.rest?.substeps, 0]]);
rows("DRAG (K1369 / K1684): 20 s CDP touch drag", [
  ["sim/wall", (r) => r.drag?.phys?.simPerWall, 3], ["ms/substep", (r) => r.drag?.phys?.msPerSubstep, 2], ["worker busy ms/s", (r) => r.drag?.phys?.busyPerS, 0],
  ["fps", (r) => r.drag?.fps, 1], ["frame p90", (r) => r.drag?.p90, 1], ["installs/s", (r) => r.drag?.installsPerS, 1], ["gf pass GPU p50", (r) => r.drag?.gfPassGpuP50, 2],
  ["gf cpu pass p50", (r) => r.drag?.gfCpuPassP50, 2], ["gf work p50", (r) => r.drag?.workMsP50, 2], ["main ms/s", (r) => r.drag?.phys?.mainMsPerS, 0],
  ["longest task", (r) => r.drag?.longestTask, 0], ["gpu clk p50", (r) => r.drag?.clocks?.gpu?.[1], 0], ["skin C", (r) => skin(r.thermal), 1]]);
console.log("\nper run: rep link setting | pool seen | chan | grabbed samples | settle s | thermal status");
for (const r of drags) console.log(`${r.rep} ${r.link} ${r.setting} | ${JSON.stringify(r.drag?.poolSeen)} | ${r.drag?.chan} | ${JSON.stringify(r.drag?.grabbedSamples)} | ${r.sleepAfterReleaseS} | ${r.thermal?.status} | ${r.note ?? ""}`);

// K1650 s2: the longest busy runs of a win.mjs run (its out.json's busyRuns), with their inclusive and self lists.
//   node prof_top.mjs <out.json> [runs=3] [rows=25]
import { readFileSync } from "node:fs";
const [, , file, nRuns = "3", nRows = "25"] = process.argv;
const j = JSON.parse(readFileSync(file, "utf8"));
const runs = (j.busyRuns ?? []).map((r, i) => ({ ...r, i })).sort((a, b) => b.ms - a.ms).slice(0, +nRuns);
for (const r of runs) {
  console.log(`== run #${r.i} of ${j.busyRuns.length}: ${r.ms} ms`);
  console.log("  inclusive:");
  for (const [k, v] of r.incl.slice(0, +nRows)) console.log(`    ${String(v).padStart(7)}  ${k}`);
  console.log("  self:");
  for (const [k, v] of r.self) console.log(`    ${String(v).padStart(7)}  ${k}`);
}

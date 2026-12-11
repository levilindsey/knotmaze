// K1456 S21 step 1 summary: one line per par21.mjs row: each program's fragment-translate and link-complete times
// (ms from issue), and over [issue, last done] the GPU process's average cores and its busy threads (cpu21 csv).
//   node sumpar21.mjs <rows.jsonl>
import { readFileSync, existsSync } from "node:fs";
import { cpuSum } from "./cpusum21.mjs";
const rows = readFileSync(process.argv[2], "utf8").trim().split(/\r?\n/).map((l) => JSON.parse(l));
for (const r of rows) {
  const last = Math.max(...r.jobs.map((j) => j.done));
  let cpu = "";
  if (r.cpuCsv && existsSync(r.cpuCsv)) {
    const s = cpuSum(readFileSync(r.cpuCsv, "utf8"), r.t0Epoch, r.t0Epoch + last);
    const g = Object.entries(s.threads).find(([k]) => k.startsWith("gpu-process"));
    cpu = `gpu cores ${s.procCores["gpu-process"]} renderer ${s.procCores["renderer"]} | gpu busy threads max ${g?.[1].maxBusy} mean ${g?.[1].meanBusy} top ${g?.[1].top.join(" ")}`;
  }
  console.log(`${r.conf.padEnd(7)} ${r.ctx}: ${r.jobs.map((j) => `${j.L} ${j.fsDone}/${j.done}${j.ok ? "" : "!"}`).join(" ")} | last ${last} | ${cpu}`);
}

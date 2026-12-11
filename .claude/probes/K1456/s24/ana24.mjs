// K1456 S24: where the cores went over a cold24 load's windows (from its cpu csv, no trace needed).
// Per window: the machine (system), this Chrome's processes, the rest of the machine (system - Chrome), and the GPU
// process's and renderer's top threads in cores (tid:cores). Window edges in s from navigation; "full" = the full look.
//   node ana24.mjs <outDir> <load>[,<load>...] [edges=0,0.9,4.5,10.6,12.7,full]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cpuSum } from "../s21/cpusum21.mjs";
const [, , dir, loads, edgesS = "0,0.9,4.5,10.6,12.7,full"] = process.argv;
for (const L of loads.split(",")) {
  const R = JSON.parse(readFileSync(join(dir, `${L}.json`), "utf8"));
  const csv = readFileSync(join(dir, `${L}.cpu.csv`), "utf8");
  const k = R.k ?? {};
  const Q = R.log?.quick ?? null;
  const full = (Q && Q.shown >= 0 ? Q.full : k.pass1) / 1000;
  const edges = edgesS.split(",").map((e) => (e === "full" ? full : +e)).filter((e, i, a) => i === 0 || e > a[i - 1]);
  console.log(`${L}: full ${full.toFixed(2)} s`);
  for (let i = 1; i < edges.length; i++) {
    const S = cpuSum(csv, R.T0 + edges[i - 1] * 1000, R.T0 + edges[i] * 1000);
    const pc = S.procCores;
    const chrome = Object.entries(pc).filter(([n]) => n !== "system").reduce((a, [, v]) => a + v, 0);
    const thr = (key) => { const t = Object.entries(S.threads).filter(([n]) => n.startsWith(key)).sort((a, b) => b[1].top.length - a[1].top.length)[0];
      return t ? t[1].top.slice(0, 6).map((x) => { const [tid, ms] = x.split(":"); return `${tid}:${(+ms / S.wallMs).toFixed(2)}`; }).join(" ") : "-"; };
    console.log(`  ${edges[i - 1].toFixed(1)}-${edges[i].toFixed(1)}: system ${pc.system} chrome ${chrome.toFixed(2)} (gpu ${pc["gpu-process"] ?? 0} renderer ${pc.renderer ?? 0} browser ${pc.browser ?? 0}) rest ${(pc.system - chrome).toFixed(2)} | gpu ${thr("gpu-process")} | rend ${thr("renderer")}`);
  }
}

// K1456 S28: what else ran, sample by sample, in a cpu21 csv (epochMs,pid,type[:tid],cpuMs). Per interval in
// [from, to]: every thread / process whose CPU over the interval exceeded thr % of it (default 20), as key:% .
//   node tl28.mjs <cpu.csv> <fromEpochMs> <toEpochMs> [thr=20]
import { readFileSync } from "node:fs";
const [, , f, fromS, toS, thrS] = process.argv;
const from = +fromS, to = +toS, thr = +(thrS || 20);
const by = new Map();
for (const l of readFileSync(f, "utf8").trim().split(/\r?\n/)) {
  const [t, pid, ty, c] = l.split(","); if (!by.has(+t)) by.set(+t, new Map()); by.get(+t).set(`${pid}|${ty}`, +c);
}
const ts = [...by.keys()].sort((a, b) => a - b);
for (let i = 1; i < ts.length; i++) {
  if (ts[i] < from || ts[i - 1] > to) continue;
  const dt = ts[i] - ts[i - 1], a = by.get(ts[i - 1]), b = by.get(ts[i]); const out = [];
  for (const [k, c] of b) { if (k.startsWith("0|")) continue; const p = a.has(k) ? (c - a.get(k)) / dt * 100 : 0; if (p > thr) out.push(`${k.split("|")[1]}:${Math.round(p)}`); }
  console.log(`+${((ts[i] - from) / 1000).toFixed(2)} ${out.join(" ")}`);
}

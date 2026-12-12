// K1456 S28: where the busy threads ran, from S21's clk21 csv (epochMs,cpu,timePct,perfPct; 1 s samples). Per sample
// in [from, to] (epoch ms; default the whole file): the logical processors over 50% busy, how many physical cores
// have BOTH SMT siblings busy (2k, 2k+1 on the 5900X), how many busy on CCD0 (logical 0-11) and CCD1 (12-23), and the
// busy processors' mean clock (% of the 3.7 GHz base). Last line: the means over the window's samples.
//   node clk28.mjs <clk.csv> [from] [to] [thr=50]
import { readFileSync } from "node:fs";
const [, , f, fromS, toS, thrS] = process.argv;
const from = Number(fromS || 0), to = Number(toS || 9e15), thr = Number(thrS || 50);
const by = new Map();
for (const l of readFileSync(f, "utf8").split(/\r?\n/)) {
  const [t, c, b, p] = l.split(",").map(Number); if (!Number.isFinite(t) || t < from || t > to) continue;
  if (!by.has(t)) by.set(t, []); by.get(t).push({ c, b, p });
}
let n = 0, sB = 0, sSmt = 0, s0 = 0, s1 = 0, sClk = 0, sBusy = 0;
for (const [t, rows] of [...by].sort((a, b) => a[0] - b[0])) {
  const busy = rows.filter((r) => r.b > thr); const set = new Set(busy.map((r) => r.c));
  let smt = 0; for (let k = 0; k < 24; k += 2) if (set.has(k) && set.has(k + 1)) smt++;
  const c0 = busy.filter((r) => r.c < 12).length, c1 = busy.length - c0;
  const clk = busy.length ? busy.reduce((a, r) => a + r.p, 0) / busy.length : 0;
  const tot = rows.reduce((a, r) => a + r.b, 0) / 100;
  console.log(`${t} busy ${busy.length} [${busy.map((r) => `${r.c}:${Math.round(r.b)}`).join(" ")}] smtPairs ${smt} ccd0 ${c0} ccd1 ${c1} clk ${clk.toFixed(0)}% total ${tot.toFixed(2)} cores`);
  if (busy.length) { n++; sB += busy.length; sSmt += smt; s0 += c0; s1 += c1; sClk += clk; sBusy += tot; }
}
if (n) console.log(`MEAN over ${n} busy samples: busy ${(sB / n).toFixed(2)} smtPairs ${(sSmt / n).toFixed(2)} ccd0 ${(s0 / n).toFixed(2)} ccd1 ${(s1 / n).toFixed(2)} clk ${(sClk / n).toFixed(0)}% total ${(sBusy / n).toFixed(2)} cores`);

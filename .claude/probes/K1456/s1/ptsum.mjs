// K1456 S1c: summarise pt.mjs runs. Per load: the floor (mode of 0.05 ms bins over the N passes; the long tail of
// 13-21 ms passes is GPU-process stalls, not the shader), median, min. Per build and look: the loads' floors.
//   node ptsum.mjs <outDir>... [phase=ab]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const args = process.argv.slice(2);
const phase = (args.find((a) => a.startsWith("phase=")) ?? "phase=ab").slice(6);
const dirs = args.filter((a) => !a.startsWith("phase="));
const by = new Map();
for (const d of dirs) for (const f of readdirSync(d).filter((f) => f.endsWith(".json") && f.startsWith(phase + "_"))) {
  const m = f.match(/^(\w+?)_r(\d+)_(\w+?)_(.+)\.json$/); if (!m) continue;
  const v = JSON.parse(readFileSync(join(d, f), "utf8")).v.filter(Number.isFinite);
  const bins = new Map(); for (const x of v) { const k = Math.round(x / 0.05); bins.set(k, (bins.get(k) ?? 0) + 1); }
  let mk = 0, mc = -1; for (const [k, c] of bins) if (c > mc || (c === mc && k < mk)) { mk = k; mc = c; }
  const s = [...v].sort((a, b) => a - b);
  const key = `${m[3]} ${m[4]}`;
  if (!by.has(key)) by.set(key, []);
  by.get(key).push({ d, r: +m[2], floor: mk * 0.05, share: mc / v.length, med: s[s.length >> 1], min: s[0] });
}
const keys = [...by.keys()].sort();
for (const k of keys) {
  const L = by.get(k).sort((a, b) => a.r - b.r);
  const fl = L.map((x) => x.floor), md = L.map((x) => x.med);
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  console.log(`${k.padEnd(14)} floors ${fl.map((x) => x.toFixed(2)).join(" ")} (mean ${mean(fl).toFixed(3)}, spread ${(Math.max(...fl) - Math.min(...fl)).toFixed(2)})` +
    `  medians ${md.map((x) => x.toFixed(2)).join(" ")} (mean ${mean(md).toFixed(3)})  floor share ${L.map((x) => Math.round(x.share * 100)).join(",")}%`);
}

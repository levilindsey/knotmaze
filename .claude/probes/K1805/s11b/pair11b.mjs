// K1805 s11b (pair11b.mjs): hold11b.ps1's loads.txt as a table. Per cell and visit (v1 = the cold first visit, v2 =
// the profile's next load): n, median and mean of `full` (s), plus `shown` and the WebGPU device time where present.
// Then per pair a-b given (cells of one round run back to back): the paired differences a - b by round, their mean,
// median, min and max.
//   node pair11b.mjs <loads.txt> [a-b ...]      e.g. na-sa ng-sg na-ng sa-sg
import { readFileSync } from "node:fs";

const [, , file, ...pairs] = process.argv;
const rows = new Map(); // cell|v -> Map(round -> {full, shown, device})
for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
  const m = /^\S+ (\w+?)_r(\d+)(_v2)? \| full ([\d.]+).*?shown ([\d.]+)/.exec(line);
  if (!m) continue;
  const key = `${m[1]}|${m[3] ? "v2" : "v1"}`;
  const dv = /device ([\d.]+)/.exec(line);
  if (!rows.has(key)) rows.set(key, new Map());
  rows.get(key).set(+m[2], { full: +m[4], shown: +m[5], device: dv ? +dv[1] : NaN });
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-");
console.log("cell visit  n  full med  mean   shown med  device med   fulls");
for (const [key, byR] of [...rows].sort()) {
  const v = [...byR.values()];
  const fu = v.map((r) => r.full);
  const dv = v.map((r) => r.device).filter(Number.isFinite);
  console.log(`${key.replace("|", " ").padEnd(10)} ${String(v.length).padStart(2)}  ${f2(med(fu)).padStart(8)}  ${f2(mean(fu)).padStart(5)}  ${f2(med(v.map((r) => r.shown))).padStart(9)}  ${f2(dv.length ? med(dv) : NaN).padStart(10)}   ${[...byR].sort((a, b) => a[0] - b[0]).map(([, r]) => f2(r.full)).join(" ")}`);
}
for (const p of pairs) {
  const [a, b] = p.split("-");
  for (const vis of ["v1", "v2"]) {
    const A = rows.get(`${a}|${vis}`), B = rows.get(`${b}|${vis}`);
    if (!A || !B) continue;
    const d = [...A.keys()].filter((r) => B.has(r)).sort((x, y) => x - y).map((r) => A.get(r).full - B.get(r).full);
    if (!d.length) continue;
    console.log(`${p} ${vis}: n ${d.length} mean ${f2(mean(d))} median ${f2(med(d))} min ${f2(Math.min(...d))} max ${f2(Math.max(...d))}  [${d.map(f2).join(" ")}]`);
  }
}

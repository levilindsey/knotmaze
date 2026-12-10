// K1456 S10: two contact sheets per capture run (check 8), through ../s8/sheet.mjs:
//   <out>-load.png   16 kept frames: 4 early loader frames, then the first picture from 0.15 s before to 0.6 s after
//   <out>-swaps.png  per event (reveal end, each gf ready burst): the last kept frame before it and two after
//   node sheet10.mjs <run dir> <out prefix>
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [dir, out] = process.argv.slice(2);
const j = JSON.parse(readFileSync(`${dir}/fc.json`, "utf8"));
const F = j.frames, s = j.summary;
const kept = readdirSync(`${dir}/frames`).map((f) => +f.slice(0, 5)).sort((a, b) => a - b);
const tOf = new Map(F.map((f) => [f.n, f.t]));
const kt = kept.map((n) => [n, tOf.get(n)]).filter(([, t]) => t !== undefined);
const file = (n) => join(dir, "frames", `${String(n).padStart(5, "0")}.png`);
const sheet = (name, ns, cols) => {
  execFileSync("node", [join(dirname(fileURLToPath(import.meta.url)), "../s8/sheet.mjs"), name, String(cols), ...ns.map(file)]);
  console.log(`${name}: ${ns.map((n) => `${n}@${tOf.get(n).toFixed(2)}`).join(" ")}`);
};
const pre = kt.filter(([, t]) => t < s.pass1 - 0.15);
const early = [0, 1, 2, 3].map((i) => pre[Math.floor((i * (pre.length - 1)) / 3)][0]);
const pic = kt.filter(([, t]) => t >= s.pass1 - 0.15 && t <= s.pass1 + 0.6).map(([n]) => n);
const step = Math.max(1, pic.length / 12);
const load = [...early, ...Array.from({ length: Math.min(12, pic.length) }, (_, i) => pic[Math.floor(i * step)])];
sheet(`${out}-load.png`, load, 4);
const evs = [];
for (const g of s.evGaps || []) { const t = +g.split(":")[0]; if (!evs.length || t - evs[evs.length - 1] > 1) evs.push(t); }
const sw = [];
for (const t of evs) {
  const b = kt.filter(([, x]) => x < t).pop(), a = kt.filter(([, x]) => x >= t).slice(0, 2);
  for (const [n] of [b, ...a].filter(Boolean)) if (!sw.includes(n)) sw.push(n);
}
sheet(`${out}-swaps.png`, sw, 6);

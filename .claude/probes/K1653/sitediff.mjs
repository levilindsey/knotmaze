// K1653 s1: diff two sites.mjs outputs: notes, picks, order and every answer.   node sitediff.mjs a.json b.json
import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, "utf8")));
let diffs = 0, cells = 0;
const say = (s) => { if (diffs++ < 10) console.log(s); };
if (a.hash !== b.hash) say(`state hash ${a.hash} vs ${b.hash}`);
if (a.rows.length !== b.rows.length) say(`notes ${a.rows.length} vs ${b.rows.length}`);
for (let i = 0; i < Math.min(a.rows.length, b.rows.length); i++) {
  const x = a.rows[i], y = b.rows[i];
  if (x.f !== y.f || x.flowTime !== y.flowTime) say(`note ${i}: frame/flowTime ${x.f}/${x.flowTime} vs ${y.f}/${y.flowTime}`);
  if (JSON.stringify(x.pick) !== JSON.stringify(y.pick) || x.plucked !== y.plucked) say(`note ${i}: pick ${JSON.stringify(x.pick)} vs ${JSON.stringify(y.pick)}`);
  if (x.ans.length !== y.ans.length) say(`note ${i}: chains ${x.ans.length} vs ${y.ans.length}`);
  for (let c = 0; c < x.ans.length; c++) {
    const p = x.ans[c], q = y.ans[c] ?? "";
    cells += p.length;
    for (let k = 0; k < Math.max(p.length, q.length); k++) if (p[k] !== q[k]) say(`note ${i} chain ${c} step ${k}: ${p[k]} vs ${q[k]}`);
  }
}
console.log(`notes ${a.rows.length}, answers compared ${cells}, differences ${diffs}; skips ${a.leanSkips} / ${b.leanSkips}`);

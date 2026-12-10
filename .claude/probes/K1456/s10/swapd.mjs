// K1456 S10: per capture, each event (first picture, reveal end, every gf ready/swap) with the frames around it:
// the pixel change d of each frame from 0.1 s before to 0.6 s after, the longest frame gap there, and the kept
// frame files nearest the event (for sheets).
//   node swapd.mjs <run dir>...      (a run dir holds fc.json and frames/)
import { readFileSync, readdirSync } from "node:fs";

for (const dir of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(`${dir}/fc.json`, "utf8"));
  const F = j.frames, s = j.summary;
  const kept = new Set(readdirSync(`${dir}/frames`).map((f) => +f.slice(0, 5)));
  const ev = [[`pass1`, s.pass1]];
  for (const g of s.evGaps || []) { const [t, what] = g.split(" ")[0].split(":"); ev.push([what, +t]); }
  for (const p of s.progs || []) ev.push([`progs ${p.split(" ")[1]}`, +p.split(":")[0]]);
  ev.sort((a, b) => a[1] - b[1]);
  console.log(`${dir.split(/[\\/]/).pop()} (${F.length} frames)`);
  for (const [what, t] of ev) {
    const win = F.filter((f) => f.t >= t - 0.1 && f.t <= t + 0.6);
    let gap = 0, gapAt = 0;
    for (let i = 1; i < win.length; i++) { const g = (win[i].t - win[i - 1].t) * 1000; if (g > gap) { gap = g; gapAt = win[i].t; } }
    const ds = win.filter((f) => f.d > 0).map((f) => `${f.t.toFixed(2)}:${f.d}`);
    const near = win.filter((f) => kept.has(f.n)).map((f) => f.n);
    console.log(`  ${t.toFixed(2)} ${what}: frames ${win.length} gap ${gap.toFixed(1)}@${gapAt.toFixed(2)} d>0 [${ds.slice(0, 8).join(" ")}${ds.length > 8 ? ` +${ds.length - 8}` : ""}] kept ${near.slice(0, 6).join(",")}`);
  }
}

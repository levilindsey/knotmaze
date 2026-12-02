// K1650 s2: one line per win.mjs output: the load's first draw and FCP, the burst frame's callback ms and GPU ms, the
// next two frames, the longest frame callback in the 3 s after (and in the 30 frames before), and the burst frame's
// first-use GL calls (count/ms). Then per group (the name up to its last _<n>) medians and the max.
//   node winsum.mjs <out.json>...
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const files = process.argv.slice(2);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : NaN; };
const groups = new Map();
for (const f of files) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const w = j.win; if (!w) { console.log(`${basename(f)}: no win (${j.error ?? ""})`); continue; }
  const bf = w.frames.find((x) => x.k === w.burstFrame) ?? {};
  const gl = Object.entries(bf.gl ?? {}).filter(([k]) => /create|bufferData$|texImage|compile|link|Program(iv|Parameter)|getShader/i.test(k))
    .map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(", ");
  const r = { first: j.load?.firstDraw, fcp: j.load?.paint?.["first-contentful-paint"], b: w.first3?.[0]?.ms, b1: w.first3?.[1]?.ms, b2: w.first3?.[2]?.ms,
    gpu: w.first3?.[0]?.gpu, afterMax: w.after?.ms?.max, beforeMax: w.before?.ms?.max, lost: w.lost };
  console.log(`${basename(f).padEnd(22)} first ${r.first} fcp ${r.fcp} | burst ${r.b} gpu ${r.gpu} | next ${r.b1} ${r.b2} | max after ${r.afterMax} before ${r.beforeMax} | lost ${r.lost} | ${gl}`);
  const g = basename(f).replace(/_\d+\.json$/, ""); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r);
}
console.log("\ngroup                  n  first(med)  burst med/max  gpu med  next med  maxAfter med/max  maxBefore med");
for (const [g, rs] of groups) {
  const c = (k) => rs.map((r) => r[k]).filter((v) => Number.isFinite(v));
  console.log(`${g.padEnd(22)} ${rs.length}  ${med(c("first"))}  ${med(c("b"))}/${Math.max(...c("b"))}  ${med(c("gpu"))}  ${med(c("b1"))}  ${med(c("afterMax"))}/${Math.max(...c("afterMax"))}  ${med(c("beforeMax"))}`);
}

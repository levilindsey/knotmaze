// K1650 s2: the heap series' slopes (least squares, MB/min) before and after the forced GC, per target, over the
// whole series from FROM s and over its second half, plus GPU texture / renderbuffer / buffer counts first and last.
//   node heap_slope.mjs <H_x.json>... [--from=60]
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const args = process.argv.slice(2);
const from = +(args.find((a) => a.startsWith("--from="))?.slice(7) ?? 60);
const files = args.filter((a) => !a.startsWith("--"));
const slope = (pts) => {
  const n = pts.length;
  if (n < 2) return NaN;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  return (sxy / sxx) * 60; // MB per minute
};
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(3) : "-");
for (const file of files) {
  const j = JSON.parse(readFileSync(file, "utf8"));
  const s = j.samples.filter((x) => x.t >= from);
  const tEnd = s.at(-1).t, tMid = s[0].t + (tEnd - s[0].t) / 2;
  const half = s.filter((x) => x.t >= tMid);
  console.log(`== ${basename(file)}  ${j.query}  samples ${s.length} from ${s[0].t}s to ${tEnd}s (drag ${j.drag ? 1 : 0})`);
  const targets = Object.keys(s.at(-1).post);
  // Collapse identical slice workers into one row when their numbers all match.
  console.log("  target                 pre first->last   post first->last  | pre MB/min  post MB/min | 2nd half pre  post");
  for (const k of targets) {
    if (/gf_slice_worker#/.test(k)) continue;
    const pre = s.filter((x) => x.pre?.[k] != null).map((x) => [x.t, x.pre[k]]);
    const post = s.filter((x) => x.post?.[k] != null).map((x) => [x.t, x.post[k]]);
    const preH = half.filter((x) => x.pre?.[k] != null).map((x) => [x.t, x.pre[k]]);
    const postH = half.filter((x) => x.post?.[k] != null).map((x) => [x.t, x.post[k]]);
    const label = k === "gf_slice_worker" ? "gf_slice_worker (x8)" : k;
    console.log(`  ${label.padEnd(22)} ${String(pre[0]?.[1]).padStart(7)} -> ${String(pre.at(-1)?.[1]).padEnd(7)} ${String(post[0]?.[1]).padStart(7)} -> ${String(post.at(-1)?.[1]).padEnd(7)} | ${f2(slope(pre)).padStart(9)}  ${f2(slope(post)).padStart(10)} | ${f2(slope(preH)).padStart(9)} ${f2(slope(postH)).padStart(7)}`);
  }
  const a = s[0], b = s.at(-1);
  const bufs = (x) => (x.bufs ?? []).map((q) => `${q.n}/${q.mb}MB`).join(",");
  console.log(`  GPU: tex ${a.texN} (${a.texMB} MB) -> ${b.texN} (${b.texMB} MB); rb ${a.rbMB} -> ${b.rbMB} MB; bufs ${bufs(a)} -> ${bufs(b)}; lost ${b.lost}; pm ${a.pm} -> ${b.pm}`);
  const texNs = [...new Set(s.map((x) => x.texN))], bufNs = [...new Set(s.map((x) => (x.bufs ?? []).map((q) => q.n).join("+")))];
  console.log(`  distinct tex counts ${texNs.join(" ")}; buffer counts ${bufNs.join(" ")}; perf last ${JSON.stringify(b.perf)} gf ${JSON.stringify(b.gf)}`);
  if (j.snaps) console.log(`  snaps ${JSON.stringify(j.snaps)}`);
}

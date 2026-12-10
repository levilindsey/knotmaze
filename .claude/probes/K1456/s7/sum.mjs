// K1744 s1: a compact view of t2.mjs outputs. node sum.mjs <t2 json>... [--pages] [--blk] [--gaps]
// One line per run: pass1, shown, wave 1 (submit, done, count), the worker's first links, the gf page links,
// fallback. --pages: every non-gf page link by name (issue-ready, ms). --blk: status reads that blocked >= 30 ms.
// --gaps: rAF gaps >= 150 ms.
import { readFileSync } from "node:fs";
const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith("--"));
const flag = (f) => args.includes(f);
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
for (const f of files) {
  const r = JSON.parse(readFileSync(f, "utf8"));
  const K = r.k ?? { page: [], wk: { done: [] }, workers: [] };
  const links = (K.wk?.done ?? []).filter((d) => typeof d.idx === "number");
  const gfp = K.page.filter((p) => p.widx >= 0);
  const w1 = r.w1;
  const name = f.split(/[\\/]/).pop();
  console.log(`${name}: pass1 ${s(K.pass1)} shown ${s(K.shown)} live ${s(K.live)} | w1 n${w1?.names?.length ?? "-"} sub ${s(w1?.submitAt)} done ${s(w1?.doneAt)}${w1?.timedOut ? " TIMEOUT" : ""}` +
    ` | wk ${s(K.wk?.created)} ${links.slice(0, 3).map((d) => `${d.idx}@${s(d.t)}`).join(" ")} | pagegf ${s(Math.min(...gfp.map((p) => p.issue)))}-${s(Math.max(...gfp.map((p) => p.ready)))}` +
    ` | fb ${r.fallback ?? ""} worker ${r.gf?.worker ?? "-"} err ${r.errors?.length ?? 0}${r.capped ? " CAPPED" : ""}`);
  if (flag("--pages")) for (const p of K.page.filter((q) => !(q.widx >= 0))) console.log(`   ${(p.nm || "fs" + p.fs).padEnd(30)} ${s(p.issue)}-${s(p.ready)} (${p.ready > 0 ? Math.round(p.ready - p.issue) : "-"} ms)`);
  if (flag("--blk")) for (const b of K.blk ?? []) console.log(`   blk ${b.nm} @${s(b.t)} +${b.ms} ms q ${b.q}`);
  if (flag("--gaps")) { const g = K.gaps ?? []; console.log(`   gaps ${g.length}: ${g.slice(0, 40).map((x) => `${s(x.t)}+${x.gap}`).join(" ")}`); }
}

// diag1206 dragcost: reduce drag.mjs's PROF=1 summaries (out.profiles["<phase>:<target>"]) to a few lines a run.
//   node prof.mjs <phase> <json>... [--top=6] [--incl=regex]
// Per target: busy % of the window, GC ms, then the top self entries, then the inclusive entries matching --incl
// (default: the physics step, snapshots, gf build/install, gap window, uploads, Pixi render, renderer update).
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const args = process.argv.slice(2);
const phase = args[0];
const top = +(args.find((a) => a.startsWith("--top="))?.slice(6) ?? 6);
const incl = new RegExp(args.find((a) => a.startsWith("--incl="))?.slice(7) ??
  "^(runSubstep|writeSnapshot|gfFlush|flush|applySegmentCollision|applyRepulsion|build\\w*|install\\w*|gwSnap|upload\\w*|render|update|tickPaint|onSnap\\w*|pass\\w*|gather\\w*|solve\\w*) ");
for (const f of args.slice(1).filter((a) => !a.startsWith("--"))) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  console.log(`== ${basename(f, ".json")} ${j.throttle ? j.throttle.rate + "x" : "1x"}`);
  for (const [k, s] of Object.entries(j.profiles ?? {})) {
    if (!k.startsWith(phase + ":")) continue;
    const busyPct = (100 * s.busyMs / s.totalMs).toFixed(1);
    const tops = s.topSelf.slice(0, top).map(([n, ms, pct]) => `${n.split(" ")[0]} ${pct}%`).join(", ");
    const inc = s.topIncl.filter(([n]) => incl.test(n + " ")).slice(0, 8).map(([n, ms, pct]) => `${n.split(" ")[0]} ${pct}%`).join(", ");
    console.log(`  ${k.slice(phase.length + 1).padEnd(14)} busy ${busyPct}% of ${(s.totalMs / 1000).toFixed(1)}s gc ${s.gcMs}ms | self: ${tops}`);
    if (inc) console.log(`  ${"".padEnd(14)} incl: ${inc}`);
  }
}

// K1805 s3: compileSources()'s entry count per configuration against its distinct texts (the plan's "S33 counted 26
// entries" against the table's 24 distinct sources).   node scripts/run_node.mjs .claude/probes/K1805/s3/count.ts
import { gfDefaultSources, gfPassSources } from "../../../../src/render/gpu_field/wgsl/sources";

const all = new Set<string>(gfDefaultSources().map((x) => x.src));
const cases = [["block, quick", {}], ["block, no quick", { quick: false }], ["texture, quick", { maxBlock: 0 }],
  ["whole, block", { halves: false }], ["whole, texture", { halves: false, maxBlock: 0 }]] as const;
for (const [label, o] of cases) {
  const s = gfPassSources(o);
  const fresh = s.filter((x) => !all.has(x.src));
  console.log(`${label}: ${s.length} entries, ${new Set(s.map((x) => x.src)).size} distinct, ${fresh.length} not in the table: ${fresh.map((x) => x.name).join(" ")}`);
}
console.log(`default sources (distinct, vertex and composites included): ${gfDefaultSources().length}`);

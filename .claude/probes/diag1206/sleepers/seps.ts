// diag1206 lane D: the ordering clamps' separations for a link (kinkSep, twistSep, jnSep, MIN_PASS 1.6)
// and which crossings are twist twins / kinks, to attribute a torn pass's holding neighbour.
//   node .claude/probes/K1638/run_ts.mjs .claude/probes/diag1206/sleepers/seps.ts <query> [X...]
import { InThreadHost } from "../../../../src/physics/physics_host";
import { fabricScene, fabricGraph } from "../../../../test/physics/fabric_scene";
const [, , query, ...xs] = process.argv;
const { params, tuning } = fabricScene(query);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
host.frame(0.04, tuning, 0, true, 0);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = host.view as any;
console.log(JSON.stringify({ query, width: tuning.threadWidth, kinkSep: ps.kinkSep, twistSep: ps.twistSep, jnSep: ps.jnSep }));
for (const x of xs.map(Number)) {
  const X = ps.crossings[x];
  const keys = [...Object.keys(X), ...Object.keys(X.over).map((k) => "over." + k)];
  console.log(`X${x}: ` + keys.map((k) => { const v = k.startsWith("over.") ? X.over[k.slice(5)] : X[k]; return `${k}=${typeof v === "object" ? "{..}" : JSON.stringify(v)}`; }).join(" "));
}


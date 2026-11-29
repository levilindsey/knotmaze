// K1626 s6: the params a link sets away from today's defaults, and the physics tuning it builds.
//   node scripts/run_node.mjs .claude/probes/K1626/s6_params.ts <query>
import { resolve } from "node:path";
const q = process.argv[2] ?? "?3.FGH1HtvQeDjm6e4BII";
const fs = (p: string): string => "/@fs/" + resolve(p).replace(/\\/g, "/");
const { fabricScene } = await import(fs("test/physics/fabric_scene.ts"));
const { PARAM_DEFAULTS } = await import(fs("src/ui/url_state.ts"));
const { params, tuning } = fabricScene(q);
const diff: Record<string, unknown> = {};
for (const k of Object.keys(params)) if (JSON.stringify((params as any)[k]) !== JSON.stringify((PARAM_DEFAULTS as any)[k])) diff[k] = (params as any)[k];
console.log(q, "params off default:", JSON.stringify(diff));
console.log("tuning:", JSON.stringify(tuning));

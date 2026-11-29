// K1626 s6: do the junction-adjacent passes the census finds at exactly 2.000 ctrl ever slide? Steps a link
// in-thread at 1/60 s and prints, at chosen frames, each listed crossing's pass ctrls, clampLag, the jn
// records and contactsStatic.
//   node scripts/run_node.mjs .claude/probes/K1626/s6_slidelog.ts <root> <query> <x,x,...> [frames=180]
import { resolve } from "node:path";
const [, , rootArg, q0, xs0, f0] = process.argv;
const root = resolve(rootArg ?? ".");
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { InThreadHost } = await import(fsUrl("src/physics/physics_host.ts"));
const { fabricScene, fabricGraph } = await import("/@fs/" + resolve("test/physics/fabric_scene.ts").replace(/\\/g, "/"));
const { params, tuning } = fabricScene(q0 ?? "?3.FGH1HtvQeDjm6e4BII");
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const ps = host.view;
const xs = (xs0 ?? "273,201,161,235,40,9").split(",").map(Number);
const MAXF = +(f0 ?? 180);
const show = new Set([0, 1, 2, 5, 10, 20, 30, 45, 60, 90, 120, 179, MAXF - 1]);
const fmt = (p: any): string => `c${p.chain}:${p.ctrl.toFixed(4)}${p.jnPrevCtrl !== undefined ? ` jp${p.jnPrevCtrl}` : ""}${p.jnNextCtrl !== undefined ? ` jn${p.jnNextCtrl}` : ""} lag ${(p.clampLag ?? 0).toFixed(3)}`;
console.log(`jnSep ${(ps as any).jnSep} tw ${tuning.threadWidth}`);
for (let f = 0; f < MAXF; f++) {
  if (show.has(f)) {
    const parts = xs.map((i) => { const X = ps.crossings[i]; return `X${i} o ${fmt(X.over)} | u ${fmt(X.under)}`; });
    console.log(`f${f} sim ${ps.simTime.toFixed(2)} static ${ps.contactsStatic} asleep ${host.asleep}\n  ${parts.join("\n  ")}`);
  }
  if (!host.asleep) { host.frame(1 / 60, tuning, performance.now(), true, 0); host.gateFrame(false); }
}

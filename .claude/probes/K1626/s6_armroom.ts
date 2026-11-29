// K1626 s6: why the junction arms under the clear distance stay short - the room the lattice gives the pass.
// Builds the link (jn records, twist twins and kink partners are build-time) and classifies each arm the
// census (s6_census.ts json, m0.arms) finds under CLEAR widths:
//   JXJ  - the pass carries jn records on both sides: a joint-to-joint corridor, centered by design
//          (each side's budget caps at half the span);
//   Jtw  - one jn record and a twist twin or kink partner beside it: the ratchet intersection holds the pass
//          when both budgets are short;
//   Jnb  - one jn record, and the next pass outward sits within 2*MINPASS + slack of the joint;
//   free - one jn record and room behind it (the next pass outward further than that);
//   none - no jn record (the pass is not the first one out on that arm at build).
// Prints the counts, the span each class leaves (ctrl between the joint and the next obstacle) and the
// clear distance in ctrl at this width (CLEAR * tw / the arm's world arc per ctrl).
//   node scripts/run_node.mjs .claude/probes/K1626/s6_armroom.ts <root> <query> <census json> [CLEAR=1.5]
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
const [, , rootArg, q0, j0, c0] = process.argv;
const root = resolve(rootArg ?? ".");
const fsUrl = (p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
const { InThreadHost } = await import(fsUrl("src/physics/physics_host.ts"));
const { fabricScene, fabricGraph } = await import("/@fs/" + resolve("test/physics/fabric_scene.ts").replace(/\\/g, "/"));
const { params, tuning } = fabricScene(q0);
const host = new InThreadHost();
host.build(fabricGraph(params), params);
const ps: any = host.view;
const CLEAR = +(c0 ?? 1.5);
const J = JSON.parse(readFileSync(j0!, "utf8"));
const arms = J.m0.arms.filter((a: any) => a.x !== null && a.arcW < CLEAR);
const seen = new Set<string>();
const cls: Record<string, number> = { JXJ: 0, Jtw: 0, Jnb: 0, free: 0, none: 0 };
const span: Record<string, number[]> = { JXJ: [], Jtw: [], Jnb: [], free: [], none: [] };
const perCtrl: number[] = [];
// passes per chain, sorted by build ctrl
const byChain = new Map<number, any[]>();
for (const X of ps.crossings) for (const p of [X.over, X.under]) { if (!byChain.has(p.chain)) byChain.set(p.chain, []); byChain.get(p.chain)!.push(p); }
for (const l of byChain.values()) l.sort((a, b) => a.ctrl - b.ctrl);
for (const a of arms) {
  const k = `${a.j}:${a.chain}:${a.slot}:${a.dir}`;
  if (seen.has(k)) continue; seen.add(k);
  const X = ps.crossings[a.x];
  const p = a.side === "over" ? X.over : X.under;
  perCtrl.push((a.arcW * tuning.threadWidth) / a.ctrlDist);
  const len = ps.chains[p.chain].length;
  const cyc = (d: number): number => ((d % len) + len) % len;
  const hasP = p.jnPrevCtrl !== undefined, hasN = p.jnNextCtrl !== undefined;
  const twins: Set<any> | undefined = ps.twistBias?.get(p);
  let c: string;
  if (hasP && hasN) { c = "JXJ"; span.JXJ.push(cyc(p.jnNextCtrl - p.jnPrevCtrl) / 2); }
  else if (!hasP && !hasN) { c = "none"; span.none.push(a.ctrlDist); }
  else {
    // the next pass outward (away from the joint) on this chain
    const l = byChain.get(p.chain)!;
    const i = l.indexOf(p);
    const out = hasP ? l[(i + 1) % l.length] : l[(i - 1 + l.length) % l.length];
    const jc = hasP ? p.jnPrevCtrl : p.jnNextCtrl;
    const room = hasP ? cyc(out.ctrl - jc) : cyc(jc - out.ctrl); // joint to the next pass outward
    const tw = (out === p.partner) || (twins?.has(out) ?? false);
    c = tw ? "Jtw" : room <= 4.0 + 1e-6 ? "Jnb" : "free";
    span[c].push(room);
  }
  cls[c]++;
}
const med = (v: number[]): string => v.length ? v.slice().sort((x, y) => x - y)[Math.floor(v.length / 2)].toFixed(2) : "-";
const pc = +med(perCtrl);
console.log(`${q0} tw ${tuning.threadWidth} arms under ${CLEAR} w: ${seen.size}; world arc per ctrl (median) ${pc}; ${CLEAR} w = ${((CLEAR * tuning.threadWidth) / pc).toFixed(2)} ctrl`);
for (const c of Object.keys(cls)) console.log(`  ${c} ${cls[c]}  span/room ctrl median ${med(span[c])}`);

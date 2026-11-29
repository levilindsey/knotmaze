// K1636 s1 step 1: which plan step made A_3's chain 23 (3-ctrl bridge between two junctions on chain 43), and its lattice size.
import { build, isX, isJ, edgeLen } from "./common.mts";
const { plan, graph, pre } = build("?3.FGH1HtvQeDjm6e4BII");
console.log("strands", graph.strands.length, "pre strands", pre.strands.length);
for (const k of [23, 43]) { const s = graph.strands[k]; console.log(k, "closed", s.isClosed, "edges", s.edgeIds.length, "nodes", s.nodes.slice(0, 3).join(","), "...", s.nodes.length, "len", s.edgeIds.reduce((a, e) => a + edgeLen(graph, e), 0).toFixed(2)); }
const s23 = graph.strands[23];
const [ja, jb] = [s23.nodes[0], s23.nodes[s23.nodes.length - 1]];
console.log("s23 ends", ja, graph.nodes.get(ja)!.type, graph.nodes.get(ja)!.latticePos, jb, graph.nodes.get(jb)!.type, graph.nodes.get(jb)!.latticePos);
const all = [...plan.spanningSplices.map(s => ["spanning", s] as const), ...plan.choiceSplices.map(s => ["choice", s] as const)];
all.forEach(([kind, sp], i) => {
  const pa = graph.nodes.get(ja)!.latticePos, pb = graph.nodes.get(jb)!.latticePos;
  const m = (x: number[], y: number[]) => Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) < 1e-9;
  if ((m(sp.a, pa) && m(sp.b, pb)) || (m(sp.a, pb) && m(sp.b, pa))) console.log("MADE BY splice #", i, kind, JSON.stringify(sp), "len", Math.hypot(sp.a[0] - sp.b[0], sp.a[1] - sp.b[1]).toFixed(3));
});
// Along host strand 43: positions of every node with cumulative arc length.
const h = graph.strands[43];
let acc = 0; const rows: string[] = [];
const ia = h.nodes.indexOf(ja), ib = h.nodes.indexOf(jb);
console.log("host idx of ends", ia, ib, "host nodes", h.nodes.length, "edges", h.edgeIds.length);
const lo = Math.max(0, Math.min(ia, ib) - 8), hi = Math.min(h.nodes.length - 1, Math.max(ia, ib) + 8);
const cum: number[] = [0];
for (let i = 0; i < h.edgeIds.length; i++) cum.push(cum[i] + edgeLen(graph, h.edgeIds[i]));
for (let i = lo; i <= hi; i++) { const n = h.nodes[i]; const nd = graph.nodes.get(n)!; rows.push(`${i} ${n} ${nd.type} [${nd.latticePos}] s=${cum[i].toFixed(2)}`); }
console.log(rows.join("\n"));
// crossings: which strands pass through each crossing near
for (let i = lo; i <= hi; i++) { const n = h.nodes[i]; if (!isX(graph, n)) continue; const who = graph.strands.map((s, k) => s.nodes.filter(x => x === n).length ? `${k}x${s.nodes.filter(x => x === n).length}` : "").filter(Boolean); console.log("crossing", n, "strands", who.join(" ")); }
// original pre-plan strand of the host edges

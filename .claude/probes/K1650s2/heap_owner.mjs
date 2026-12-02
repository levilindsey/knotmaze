// K1650 s2: the size of what hangs under a named property in heap snapshots (e.g. lazyByChain): for every node with
// a property edge of that name, the target's subtree to DEPTH (strong edges, no revisits; stops at nodes that have
// another owner outside it only by not counting shared code/strings), summed by node type, plus the biggest arrays.
//   node --max-old-space-size=8192 heap_owner.mjs <prop> <depth> <a.heapsnapshot>...
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const [, , prop, depthS, ...files] = process.argv;
for (const f of files) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const m = j.snapshot.meta, nf = m.node_fields, ef = m.edge_fields, NF = nf.length, EF = ef.length;
  const nT = nf.indexOf("type"), nN = nf.indexOf("name"), nS = nf.indexOf("self_size"), nE = nf.indexOf("edge_count");
  const eT = ef.indexOf("type"), eN = ef.indexOf("name_or_index"), eTo = ef.indexOf("to_node");
  const types = m.node_types[0], etypes = m.edge_types[0], S = j.strings, nodes = j.nodes, edges = j.edges;
  const N = nodes.length / NF;
  const first = new Uint32Array(N + 1);
  for (let n = 0, e = 0; n < N; n++) { first[n] = e; e += nodes[n * NF + nE] * EF; first[n + 1] = e; }
  const propE = etypes.indexOf("property"), weak = etypes.indexOf("weak"), sc = etypes.indexOf("shortcut");
  const roots = [];
  for (let n = 0; n < N; n++) for (let e = first[n]; e < first[n + 1]; e += EF) if (edges[e + eT] === propE && S[edges[e + eN]] === prop) roots.push(edges[e + eTo] / NF);
  const seen = new Set(), byType = new Map(), arrays = [];
  const walk = (n, d) => {
    if (seen.has(n)) return; seen.add(n);
    const t = types[nodes[n * NF + nT]], sz = nodes[n * NF + nS];
    if (t === "code" || t === "string" || t === "hidden" || t === "object shape") return;
    byType.set(t, (byType.get(t) ?? 0) + sz);
    if (t === "array") arrays.push(sz);
    if (d >= +depthS) return;
    for (let e = first[n]; e < first[n + 1]; e += EF) { const et = edges[e + eT]; if (et === weak || et === sc) continue; walk(edges[e + eTo] / NF, d + 1); }
  };
  for (const r of roots) walk(r, 0);
  arrays.sort((a, b) => b - a);
  const tot = [...byType.values()].reduce((a, b) => a + b, 0);
  console.log(`${basename(f)}: ${roots.length} '${prop}' owners, ${seen.size} nodes, ${(tot / 1e6).toFixed(3)} MB  ${[...byType].map(([t, s]) => `${t} ${(s / 1e6).toFixed(3)}`).join(", ")}; arrays ${arrays.length}, biggest ${arrays.slice(0, 6).join(" ")}`);
}

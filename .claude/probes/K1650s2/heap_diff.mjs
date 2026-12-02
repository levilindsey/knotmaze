// K1650 s2: what grew between two heap snapshots of one page (object ids are stable within a session).
// Groups every node by type and name: count and self size in A and B, the net change, and how many of B's are new
// (ids absent from A). For the groups that grew most, the retainer path of a few new objects (shortest from the
// GC roots, weak edges skipped) names the owner.
//   node --max-old-space-size=8192 heap_diff.mjs <a.heapsnapshot> <b.heapsnapshot> [top=25] [paths=3] [groups=6]
import { readFileSync } from "node:fs";
const [, , fa, fb, topS = "25", pathsS = "3", groupsS = "6"] = process.argv;
const load = (f) => {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const m = j.snapshot.meta;
  const nf = m.node_fields, ef = m.edge_fields;
  return {
    nodes: j.nodes, edges: j.edges, strings: j.strings, nodeTypes: m.node_types[0], edgeTypes: m.edge_types[0],
    NF: nf.length, EF: ef.length, nType: nf.indexOf("type"), nName: nf.indexOf("name"), nId: nf.indexOf("id"),
    nSize: nf.indexOf("self_size"), nEdges: nf.indexOf("edge_count"), eType: ef.indexOf("type"),
    eName: ef.indexOf("name_or_index"), eTo: ef.indexOf("to_node"),
  };
};
const key = (s, i) => {
  const t = s.nodeTypes[s.nodes[i + s.nType]];
  if (t === "string" || t === "concatenated string" || t === "sliced string" || t === "number") return `(${t})`;
  if (t === "code") return "(code)";
  if (t === "hidden" || t === "array" || t === "object shape") return `(${t}) ${s.strings[s.nodes[i + s.nName]].slice(0, 40)}`;
  return `${t} ${s.strings[s.nodes[i + s.nName]].slice(0, 60)}`;
};
const A = load(fa);
const ids = new Set();
const agg = new Map(); // key -> {ac, as, bc, bs, nc, ns, samples}
const g = (k) => { let v = agg.get(k); if (!v) agg.set(k, (v = { ac: 0, as: 0, bc: 0, bs: 0, nc: 0, ns: 0, samples: [] })); return v; };
for (let i = 0; i < A.nodes.length; i += A.NF) {
  ids.add(A.nodes[i + A.nId]);
  const v = g(key(A, i)); v.ac++; v.as += A.nodes[i + A.nSize];
}
const totA = { n: A.nodes.length / A.NF, s: [...agg.values()].reduce((s, v) => s + v.as, 0) };
A.nodes = A.edges = null;
const B = load(fb);
const N = B.nodes.length / B.NF;
for (let i = 0; i < B.nodes.length; i += B.NF) {
  const v = g(key(B, i)); v.bc++; v.bs += B.nodes[i + B.nSize];
  if (!ids.has(B.nodes[i + B.nId])) { v.nc++; v.ns += B.nodes[i + B.nSize]; if (v.samples.length < 50) v.samples.push(i / B.NF); }
}
const totB = { n: N, s: [...agg.values()].reduce((s, v) => s + v.bs, 0) };
console.log(`A ${totA.n} nodes ${(totA.s / 1e6).toFixed(2)} MB self; B ${totB.n} nodes ${(totB.s / 1e6).toFixed(2)} MB self; net ${((totB.s - totA.s) / 1e6).toFixed(3)} MB`);
const rows = [...agg.entries()].map(([k, v]) => ({ k, ...v, d: v.bs - v.as, dc: v.bc - v.ac }));
rows.sort((a, b) => b.d - a.d);
const top = +topS;
console.log("\nGrew most (net self bytes):  dCount  dBytes  | B count  B bytes | new in B (count, bytes)  group");
for (const r of rows.slice(0, top)) console.log(`  ${String(r.dc).padStart(7)} ${String(r.d).padStart(9)} | ${String(r.bc).padStart(7)} ${String(r.bs).padStart(9)} | ${String(r.nc).padStart(6)} ${String(r.ns).padStart(9)}  ${r.k}`);
console.log("\nShrank most:");
for (const r of rows.slice(-8).reverse()) console.log(`  ${String(r.dc).padStart(7)} ${String(r.d).padStart(9)} | ${String(r.bc).padStart(7)} ${String(r.bs).padStart(9)}  ${r.k}`);
// Retainers in B: first edge index per node, then reverse lists.
const firstEdge = new Uint32Array(N + 1);
for (let n = 0, e = 0; n < N; n++) { firstEdge[n] = e; e += B.nodes[n * B.NF + B.nEdges] * B.EF; firstEdge[n + 1] = e; }
const E = B.edges.length / B.EF;
const weak = B.edgeTypes.indexOf("weak"), shortcut = B.edgeTypes.indexOf("shortcut");
const rc = new Uint32Array(N + 1);
for (let n = 0; n < N; n++) for (let e = firstEdge[n]; e < firstEdge[n + 1]; e += B.EF) { const t = B.edges[e + B.eType]; if (t === weak || t === shortcut) continue; rc[B.edges[e + B.eTo] / B.NF + 1]++; }
for (let n = 0; n < N; n++) rc[n + 1] += rc[n];
const rFrom = new Uint32Array(rc[N]), rEdge = new Uint32Array(rc[N]), fill = rc.slice();
for (let n = 0; n < N; n++) for (let e = firstEdge[n]; e < firstEdge[n + 1]; e += B.EF) { const t = B.edges[e + B.eType]; if (t === weak || t === shortcut) continue; const to = B.edges[e + B.eTo] / B.NF; rFrom[fill[to]] = n; rEdge[fill[to]++] = e; }
// BFS distance from the root (node 0).
const dist = new Int32Array(N).fill(-1); dist[0] = 0; const q = new Uint32Array(N); let qh = 0, qt = 0; q[qt++] = 0;
while (qh < qt) { const n = q[qh++]; for (let e = firstEdge[n]; e < firstEdge[n + 1]; e += B.EF) { const t = B.edges[e + B.eType]; if (t === weak || t === shortcut) continue; const to = B.edges[e + B.eTo] / B.NF; if (dist[to] < 0) { dist[to] = dist[n] + 1; q[qt++] = to; } } }
const nm = (n) => `${B.nodeTypes[B.nodes[n * B.NF + B.nType]]}:${B.strings[B.nodes[n * B.NF + B.nName]].slice(0, 50)}`;
const en = (e) => { const t = B.edgeTypes[B.edges[e + B.eType]]; const v = B.edges[e + B.eName]; return t === "element" || t === "hidden" ? `[${v}]` : `.${B.strings[v]}`; };
const pathOf = (n) => {
  const out = []; let cur = n;
  for (let d = 0; d < 14 && cur !== 0; d++) {
    let best = -1, bestE = -1;
    for (let r = rc[cur]; r < rc[cur + 1]; r++) { const f = rFrom[r]; if (dist[f] >= 0 && (best < 0 || dist[f] < dist[best])) { best = f; bestE = rEdge[r]; } }
    if (best < 0) { out.push("(unreachable)"); break; }
    out.push(`${nm(best)}${en(bestE)}`); cur = best;
  }
  return out.reverse().join("  ->  ") + `  ->  ${nm(n)}`;
};
const groups = rows.filter((r) => r.nc > 0 && r.d > 0).slice(0, +groupsS);
console.log("\nRetainer paths of new objects (root first):");
for (const r of groups) {
  console.log(`-- ${r.k}  (new ${r.nc}, ${r.ns} bytes)`);
  const step = Math.max(1, Math.floor(r.samples.length / +pathsS));
  for (let i = 0, c = 0; i < r.samples.length && c < +pathsS; i += step, c++) console.log(`   ${pathOf(r.samples[i])}`);
}

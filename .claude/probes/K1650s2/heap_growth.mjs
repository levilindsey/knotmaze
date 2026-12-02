// K1650 s2: where two snapshots of one page differ, by OWNER rather than by object id (a reallocated backing store
// gets a new id, so "new objects" mostly names churn). Each node's owner signature is the last K steps of its shortest
// strong path from the root (parent class name + edge name, indexes collapsed to []); self sizes are summed per
// signature in each snapshot and the biggest differences printed.
//   node --max-old-space-size=8192 heap_growth.mjs <a.heapsnapshot> <b.heapsnapshot> [K=4] [top=30]
import { readFileSync } from "node:fs";
const [, , fa, fb, kS = "4", topS = "30"] = process.argv;
const K = +kS;
const sigs = (f) => {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const m = j.snapshot.meta, nf = m.node_fields, ef = m.edge_fields, NF = nf.length, EF = ef.length;
  const nT = nf.indexOf("type"), nN = nf.indexOf("name"), nS = nf.indexOf("self_size"), nE = nf.indexOf("edge_count");
  const eT = ef.indexOf("type"), eN = ef.indexOf("name_or_index"), eTo = ef.indexOf("to_node");
  const types = m.node_types[0], etypes = m.edge_types[0], S = j.strings, nodes = j.nodes, edges = j.edges;
  const N = nodes.length / NF;
  const first = new Uint32Array(N + 1);
  for (let n = 0, e = 0; n < N; n++) { first[n] = e; e += nodes[n * NF + nE] * EF; first[n + 1] = e; }
  const weak = etypes.indexOf("weak"), sc = etypes.indexOf("shortcut");
  const parent = new Int32Array(N).fill(-1), pedge = new Int32Array(N).fill(-1);
  parent[0] = 0;
  const q = new Uint32Array(N); let h = 0, t = 0; q[t++] = 0;
  while (h < t) {
    const n = q[h++];
    for (let e = first[n]; e < first[n + 1]; e += EF) {
      const et = edges[e + eT]; if (et === weak || et === sc) continue;
      const to = edges[e + eTo] / NF; if (parent[to] >= 0) continue;
      parent[to] = n; pedge[to] = e; q[t++] = to;
    }
  }
  const cls = (n) => { const ty = types[nodes[n * NF + nT]]; const nm = S[nodes[n * NF + nN]]; return ty === "object" || ty === "closure" || ty === "native" ? nm.slice(0, 32) : `(${ty})`; };
  const en = (e) => { const ty = etypes[edges[e + eT]]; return ty === "element" ? "[]" : ty === "hidden" ? "[h]" : ty === "internal" ? `<${S[edges[e + eN]]}>` : `.${S[edges[e + eN]]}`; };
  const out = new Map();
  for (let n = 1; n < N; n++) {
    const sz = nodes[n * NF + nS]; if (!sz || parent[n] < 0) continue;
    const ty = types[nodes[n * NF + nT]];
    let sig = ty === "array" || ty === "code" || ty === "string" || ty === "number" ? `(${ty})` : cls(n);
    let cur = n;
    for (let k = 0; k < K && cur !== 0; k++) { sig = `${cls(parent[cur])}${en(pedge[cur])} > ${sig}`; cur = parent[cur]; }
    out.set(sig, (out.get(sig) ?? 0) + sz);
  }
  return out;
};
const A = sigs(fa), B = sigs(fb);
const rows = [];
for (const k of new Set([...A.keys(), ...B.keys()])) rows.push([k, (B.get(k) ?? 0) - (A.get(k) ?? 0), A.get(k) ?? 0, B.get(k) ?? 0]);
rows.sort((a, b) => b[1] - a[1]);
const net = rows.reduce((s, r) => s + r[1], 0);
console.log(`net ${(net / 1e6).toFixed(3)} MB over ${rows.length} owner signatures (K=${K})`);
console.log("grew:   dBytes      A        B   signature");
for (const r of rows.slice(0, +topS)) console.log(`  ${String(r[1]).padStart(8)} ${String(r[2]).padStart(8)} ${String(r[3]).padStart(8)}  ${r[0]}`);
console.log("shrank:");
for (const r of rows.slice(-10).reverse()) console.log(`  ${String(r[1]).padStart(8)} ${String(r[2]).padStart(8)} ${String(r[3]).padStart(8)}  ${r[0]}`);

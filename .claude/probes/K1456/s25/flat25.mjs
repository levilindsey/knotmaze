// K1456 S25 (copied from S19 flat19, missing-function guard): a static picture of what FXC inlines. Parses a GLSL frag's top-level functions, counts each call site,
// and reports for every function its inlined copies in main (sum over call chains) and copies x own size (chars,
// comments and blanks dropped). FXC inlines every call, so this is the text the compiler really sees.
//   node flat19.mjs <frag> [N] [rootFn]
import { readFileSync } from "node:fs";
const [, , inp, nArg, rootArg] = process.argv;
const N = +(nArg || 30); const root = rootArg || "main";
const src = readFileSync(inp, "utf8").replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const fns = new Map();
const re = /^[ \t]*(?:highp |mediump |lowp )?(\w+)\s+(\w+)\s*\(([^)]*)\)\s*\{/gm;
let m;
while ((m = re.exec(src))) {
  const name = m[2]; if (["if", "for", "while", "switch", "return", "else"].includes(m[1]) || ["if", "for", "while", "switch"].includes(name)) continue;
  let i = re.lastIndex, dep = 1;
  while (dep > 0 && i < src.length) { const c = src[i++]; if (c === "{") dep++; else if (c === "}") dep--; }
  const body = src.slice(re.lastIndex, i - 1);
  const size = body.replace(/\s+/g, " ").length;
  if (!fns.has(name)) fns.set(name, { body, size, calls: new Map() }); else { const f = fns.get(name); f.body += body; f.size += size; }
  re.lastIndex = i;
}
for (const [, f] of fns) for (const [g] of fns) {
  const c = (f.body.match(new RegExp(`(?<![\\w.])${g}\\s*\\(`, "g")) || []).length;
  if (c) f.calls.set(g, c);
}
const copies = new Map([[root, 1]]);
// topological: repeat relaxation from the root (no recursion in GLSL)
const order = []; const seen = new Set();
const visit = (n) => { if (seen.has(n)) return; seen.add(n); if (!fns.has(n)) { console.log("no definition parsed for " + n); fns.set(n, { body: "", size: 0, calls: new Map() }); } for (const [g] of fns.get(n).calls) visit(g); order.push(n); };
visit(root); order.reverse();
for (const n of order) { const k = copies.get(n) || 0; for (const [g, c] of fns.get(n).calls) copies.set(g, (copies.get(g) || 0) + k * c); }
const rows = order.map((n) => ({ n, k: copies.get(n), s: fns.get(n).size, t: copies.get(n) * fns.get(n).size }));
const tot = rows.reduce((a, r) => a + r.t, 0);
console.log(`flat ${root}: ${tot} chars over ${rows.length} fns`);
const incl = new Map();
for (const n of [...order].reverse()) { let t = fns.get(n).size; for (const [g, c] of fns.get(n).calls) t += c * incl.get(g); incl.set(n, t); }
console.log("name copies own copies*own % | inclusive(one call) inclusive*copies");
rows.sort((a, b) => b.t - a.t).slice(0, N).forEach((r) => console.log(`${r.n.padEnd(16)} x${String(r.k).padStart(3)} ${String(r.s).padStart(6)} ${String(r.t).padStart(7)} ${(100 * r.t / tot).toFixed(1)}% | ${incl.get(r.n)} ${incl.get(r.n) * r.k}`));
if (process.env.INCL) for (const n of process.env.INCL.split(",")) { const k = [...fns.keys()].find((x) => x.includes(n)); if (k) console.log(`incl ${k}: x${copies.get(k)} ${incl.get(k)} each, ${(100 * incl.get(k) * copies.get(k) / tot).toFixed(1)}%`); }

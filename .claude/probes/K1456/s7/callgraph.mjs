// K1456 s3: the call graph of one preprocessed gf fragment source (variants.mjs pp output): per function, its
// body chars, how many times FXC inlines it (copies = sum over callers of copies(caller) x call sites there,
// function-like macros expanded as call sites), its fully inlined size, and the chars its copies add.
//   node callgraph.mjs <pp.frag> [top=40]
import { readFileSync } from "node:fs";
const [, , inPath, topArg = "40"] = process.argv;
const src = readFileSync(inPath, "utf8");
const re = /^([A-Za-z_][\w]*(?:\s+[A-Za-z_][\w]*)?)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/gm;
const fns = new Map();
for (let m; (m = re.exec(src)); ) {
  const [all, type, name] = m;
  if (["if", "for", "while", "else", "return"].includes(name) || /^(uniform|in|out|const|precision|struct)\b/.test(type)) continue;
  const open = m.index + all.length - 1;
  let d = 0, i = open;
  for (; i < src.length; i++) { const c = src[i]; if (c === "{") d++; else if (c === "}") { d--; if (d === 0) break; } }
  fns.set(name, { name, body: src.slice(open, i + 1) });
}
// function-like macros: name -> body text
const macros = new Map();
for (const m of src.matchAll(/^\s*#\s*define\s+(\w+)\(([^)]*)\)\s*(.*)$/gm)) macros.set(m[1], m[3]);
const strip = (t) => t.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
// expand macro uses into the text (one level deep, repeated a few times) for call counting only
function expand(t) {
  for (let r = 0; r < 4; r++) {
    let changed = false;
    t = t.replace(/\b(\w+)\s*\(/g, (all, n) => { if (macros.has(n)) { changed = true; return ` ${macros.get(n)} (`; } return all; });
    if (!changed) break;
  }
  return t;
}
const calls = new Map();
for (const f of fns.values()) {
  const t = expand(strip(f.body));
  const c = new Map();
  for (const m of t.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)) if (fns.has(m[1]) && m[1] !== f.name) c.set(m[1], (c.get(m[1]) ?? 0) + 1);
  calls.set(f.name, c);
  f.chars = strip(f.body).replace(/\s+/g, " ").length;
}
const inl = new Map();
const inlined = (n, seen = new Set()) => {
  if (inl.has(n)) return inl.get(n);
  if (seen.has(n)) return 0; seen.add(n);
  let s = fns.get(n).chars;
  for (const [g, k] of calls.get(n)) s += k * inlined(g, seen);
  inl.set(n, s); return s;
};
for (const n of fns.keys()) inlined(n);
// copies: topological from main
const copies = new Map([["main", 1]]);
const order = []; const vis = new Set();
const dfs = (n) => { if (vis.has(n)) return; vis.add(n); for (const g of calls.get(n).keys()) dfs(g); order.push(n); };
dfs("main"); order.reverse();
for (const n of order) { const c = copies.get(n) ?? 0; for (const [g, k] of calls.get(n)) copies.set(g, (copies.get(g) ?? 0) + c * k); }
const rows = [...fns.values()].filter((f) => copies.get(f.name)).map((f) => ({ n: f.name, chars: f.chars, copies: copies.get(f.name), inl: inl.get(f.name), adds: copies.get(f.name) * f.chars,
  callers: [...calls].filter(([, c]) => c.has(f.name)).map(([n, c]) => `${n}x${c.get(f.name)}`).join(",") }));
console.log(`main inlined: ${inl.get("main")} chars; functions reachable: ${rows.length}`);
for (const r of rows.sort((a, b) => b.adds - a.adds).slice(0, +topArg))
  console.log(`${r.n.padEnd(16)} body ${String(r.chars).padStart(6)} copies ${String(r.copies).padStart(4)} inl ${String(r.inl).padStart(7)} adds ${String(r.adds).padStart(7)}  ${r.callers.slice(0, 90)}`);

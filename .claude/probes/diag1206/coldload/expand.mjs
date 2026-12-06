// K1673 s2: how much of each function FXC sees after inlining. FXC inlines every call, so a function's body appears in
// main once per call path. For each function g: M(g) = copies of g's body in main's full inlining, own = g's body
// chars, total = M * own (chars main carries because of g's own body). Constant-bound loops (for (int i = A; i < B;))
// are listed per function with their trip count (FXC may unroll those; dynamic-bound loops it cannot).
//   node expand.mjs <flat.frag> [root=main]
import { readFileSync } from "node:fs";
import { fns } from "../../K1673/flat.mjs";

const [, , inp, root = "main"] = process.argv;
const src = readFileSync(inp, "utf8");
// function-like macros: expand their bodies' calls into the caller's count by textual substitution of the macro name
const macros = new Map();
for (const m of src.matchAll(/^#define (\w+)\(([^)]*)\)\s*(.*)$/gm)) macros.set(m[1], m[3]);
const F = fns(src);
const byName = new Map();
for (const f of F) { const a = byName.get(f.name) || []; a.push(f); byName.set(f.name, a); }
const names = [...byName.keys()];
const body = (f) => {
  let b = src.slice(f.open, f.close + 1);
  for (let i = 0; i < 3; i++) for (const [n, v] of macros) b = b.replace(new RegExp(`\\b${n}\\s*\\(`, "g"), `(${v} `);
  return b;
};
const calls = new Map(); // name -> [callee names, one per call site]
for (const [n, fs] of byName) {
  const out = [];
  for (const f of fs) { const b = body(f); for (const g of names) { if (g === n) continue; const k = (b.match(new RegExp(`\\b${g}\\s*\\(`, "g")) || []).length; for (let i = 0; i < k; i++) out.push(g); } }
  calls.set(n, out);
}
const own = (n) => byName.get(n).reduce((s, f) => s + f.close - f.open, 0);
const M = new Map(names.map((n) => [n, 0]));
const visit = (n, w) => { M.set(n, M.get(n) + w); for (const g of calls.get(n)) visit(g, w); };
visit(root, 1);
const rows = names.filter((n) => M.get(n) > 0).map((n) => ({ n, m: M.get(n), own: own(n), tot: M.get(n) * own(n) }));
rows.sort((a, b) => b.tot - a.tot);
const total = rows.reduce((s, r) => s + r.tot, 0);
console.log(`${root}: inlined ${total} chars (${rows.length} functions)`);
for (const r of rows) {
  const loops = byName.get(r.n).flatMap((f) => [...body(f).matchAll(/for \(int (\w+) = (-?\d+); \1 (<|<=) (-?\d+);/g)].map((x) => `${x[2]}${x[3]}${x[4]}`));
  console.log(`${String(r.tot).padStart(7)} ${(100 * r.tot / total).toFixed(1).padStart(5)}% ${String(r.m).padStart(4)}x ${String(r.own).padStart(6)} ${r.n}${loops.length ? "  loops " + loops.join(" ") : ""}`);
}

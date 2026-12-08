// K1456 s1b: who calls a function and how often, with each caller's inlined copy count M (from main).
//   node callers.mjs <flat.frag> <name> [name ...]
import { readFileSync } from "node:fs";
import { fns } from "../../K1673/flat.mjs";

const [, , inp, ...want] = process.argv;
const src = readFileSync(inp, "utf8");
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
const calls = new Map();
for (const [n, fs] of byName) {
  const out = [];
  for (const f of fs) { const b = body(f); for (const g of names) { if (g === n) continue; const k = (b.match(new RegExp(`\\b${g}\\s*\\(`, "g")) || []).length; for (let i = 0; i < k; i++) out.push(g); } }
  calls.set(n, out);
}
const M = new Map(names.map((n) => [n, 0]));
const visit = (n, w) => { M.set(n, M.get(n) + w); for (const g of calls.get(n)) visit(g, w); };
visit("main", 1);
for (const w of want) {
  console.log(`${w}: M=${M.get(w)}`);
  const rows = [];
  for (const [n, cs] of calls) { const k = cs.filter((c) => c === w).length; if (k && M.get(n) > 0) rows.push({ n, k, m: M.get(n) }); }
  rows.sort((a, b) => b.k * b.m - a.k * a.m);
  for (const r of rows) console.log(`  ${String(r.k * r.m).padStart(4)} = ${r.k} sites x ${r.m} ${r.n}`);
}

// K1456 s1b: a function's direct callees with call sites and each callee's inlined subtree size (chars).
//   node tree.mjs <flat.frag> [root=main] [depth=1]
import { readFileSync } from "node:fs";
import { fns } from "../../K1673/flat.mjs";
const [, , inp, root = "main", depthArg = "1"] = process.argv;
const src = readFileSync(inp, "utf8");
const macros = new Map();
for (const m of src.matchAll(/^#define (\w+)\(([^)]*)\)\s*(.*)$/gm)) macros.set(m[1], m[3]);
const F = fns(src);
const byName = new Map();
for (const f of F) { const a = byName.get(f.name) || []; a.push(f); byName.set(f.name, a); }
const names = [...byName.keys()];
const body = (f) => { let b = src.slice(f.open, f.close + 1); for (let i = 0; i < 3; i++) for (const [n, v] of macros) b = b.replace(new RegExp(`\\b${n}\\s*\\(`, "g"), `(${v} `); return b; };
const calls = new Map();
for (const [n, fs] of byName) { const out = []; for (const f of fs) { const b = body(f); for (const g of names) { if (g === n) continue; const k = (b.match(new RegExp(`\\b${g}\\s*\\(`, "g")) || []).length; for (let i = 0; i < k; i++) out.push(g); } } calls.set(n, out); }
const own = (n) => byName.get(n).reduce((s, f) => s + f.close - f.open, 0);
const memo = new Map();
const sub = (n) => { if (memo.has(n)) return memo.get(n); let t = own(n); for (const g of calls.get(n)) t += sub(g); memo.set(n, t); return t; };
const show = (n, d, ind) => {
  const cnt = new Map(); for (const g of calls.get(n)) cnt.set(g, (cnt.get(g) || 0) + 1);
  const rows = [...cnt].map(([g, k]) => ({ g, k, t: k * sub(g) })).sort((a, b) => b.t - a.t);
  for (const r of rows) { console.log(`${ind}${String(r.t).padStart(7)} ${r.k}x ${r.g} (${sub(r.g)})`); if (d > 1) show(r.g, d - 1, ind + "    "); }
};
console.log(`${root}: own ${own(root)}, subtree ${sub(root)}`);
show(root, +depthArg, "  ");

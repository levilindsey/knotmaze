// K1805 s11d (inl11d.mjs): a WGSL table entry's call tree as DXC would inline it. Every function's own size (lines,
// statements), its loops, its calls; then the inlined size (own + each call's callee inlined) and which callees make
// up main's inlined size. Static analysis only.
//   node inl11d.mjs <gfw-*.json | .wgsl> [top]
import { readFileSync } from "node:fs";

const [, , file, topN = "25"] = process.argv;
const raw = readFileSync(file, "utf8");
const wgsl = file.endsWith(".json") ? JSON.parse(raw).wgsl : raw;
const lines = wgsl.split("\n");
const fns = new Map();
let cur = null, depth = 0;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  const m = depth === 0 && l.match(/^(?:@\w+(?:\([^)]*\))?\s*)*fn (\w+)\(/);
  if (m) { cur = { name: m[1], start: i, lines: 0, stmts: 0, loops: 0, calls: new Map(), loads: 0, tex: 0 }; fns.set(m[1], cur); }
  for (const ch of l) { if (ch === "{") depth++; else if (ch === "}") depth--; }
  if (cur) {
    cur.lines++;
    if (/;\s*$/.test(l)) cur.stmts++;
    if (/^\s*loop \{/.test(l)) cur.loops++;
    cur.tex += (l.match(/\btextureLoad\(/g) ?? []).length;
    for (const c of l.matchAll(/\b(\w+)\(/g)) {
      if (c[1] === cur.name && m) continue;
      cur.calls.set(c[1], (cur.calls.get(c[1]) ?? 0) + 1);
    }
    if (depth === 0) cur = null;
  }
}
for (const f of fns.values()) for (const k of [...f.calls.keys()]) if (!fns.has(k)) f.calls.delete(k);
const memo = new Map();
const inl = (n) => {
  if (memo.has(n)) return memo.get(n);
  const f = fns.get(n);
  let s = f.stmts, t = f.tex, lp = f.loops;
  for (const [c, k] of f.calls) { const r = inl(c); s += k * r.s; t += k * r.t; lp += k * r.lp; }
  const r = { s, t, lp };
  memo.set(n, r);
  return r;
};
// how many times each function is inlined into main (call paths)
const count = new Map();
const walk = (n, mult) => { count.set(n, (count.get(n) ?? 0) + mult); for (const [c, k] of fns.get(n).calls) walk(c, mult * k); };
const entry = [...fns.keys()].find((n) => n === "main") ?? [...fns.keys()].pop();
walk(entry, 1);
const tot = inl(entry);
console.log(`${file.split(/[\\/]/).pop()}: ${lines.length} lines, ${fns.size} fns, ${[...fns.values()].reduce((a, f) => a + f.stmts, 0)} stmts own; ` +
  `${entry} inlined: ${tot.s} stmts, ${tot.t} textureLoads, ${tot.lp} loops`);
const rows = [...fns.values()].map((f) => ({ n: f.name, own: f.stmts, loops: f.loops, tex: f.tex, times: count.get(f.name) ?? 0, share: (count.get(f.name) ?? 0) * f.stmts }));
rows.sort((a, b) => b.share - a.share);
console.log("fn | own stmts | own loops | own tex | times inlined into main | stmts contributed (times x own) | % | subtree stmts (times x inlined) | % | subtree tex");
for (const r of rows.slice(0, +topN)) console.log(`${r.n} | ${r.own} | ${r.loops} | ${r.tex} | ${r.times} | ${r.share} | ${(100 * r.share / tot.s).toFixed(1)} | ${r.times * inl(r.n).s} | ${(100 * r.times * inl(r.n).s / tot.s).toFixed(1)} | ${r.times * inl(r.n).t}`);

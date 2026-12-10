// K1456 S14: the call graph of one ANGLE-translated HLSL fragment shader (functions at column 0, body between
// a column-0 "{" and "}"): per function its lines, body chars, call sites, inlined copies (copies = sum over
// callers of copies(caller) x sites), inlined chars, loops ("for(", "while("), texture reads, [loop]/[unroll].
//   node fns14.mjs <x.hlsl> [top=30] [sort=adds|body|copies]
import { readFileSync } from "node:fs";
const [, , inPath, topArg = "30", sortKey = "adds"] = process.argv;
const L = readFileSync(inPath, "utf8").split("\n");
const fns = new Map();
for (let i = 0; i < L.length - 1; i++) {
  const mm = /^PS_OUTPUT (main)\(.*\)\{\s*$/.exec(L[i]);
  const m = mm ?? /^[A-Za-z_][\w]*\s+([A-Za-z_]\w*)\s*\((.*)\)\s*$/.exec(L[i]);
  if (!m || (!mm && L[i + 1].trim() !== "{")) continue;
  const b0 = mm ? i + 1 : i + 2;
  let j = b0, dep = 1; for (; j < L.length; j++) { for (const ch of L[j]) { if (ch === "{") dep++; else if (ch === "}") dep--; } if (dep === 0) break; }
  const body = L.slice(b0, j).join("\n");
  const name = m[1];
  const key = fns.has(name) ? `${name}#${i}` : name;
  fns.set(key, { name, line: i + 1, end: j + 1, body, chars: body.length });
  i = j;
}
const names = [...new Set([...fns.values()].map((f) => f.name))];
const calls = new Map(); // caller -> Map(callee -> n)
for (const [k, f] of fns) {
  const c = new Map();
  for (const n of names) { if (n === f.name) continue; const r = new RegExp(`\\b${n}\\s*\\(`, "g"); const cnt = (f.body.match(r) || []).length; if (cnt) c.set(n, cnt); }
  calls.set(k, c);
}
const byName = (n) => [...fns.keys()].filter((k) => fns.get(k).name === n);
const copies = new Map(); const main = [...fns.keys()].find((k) => fns.get(k).name === "gl_main" || fns.get(k).name === "main");
const memo = new Map();
const cp = (n, seen = new Set()) => { // copies of function name n
  if (memo.has(n)) return memo.get(n);
  if (n === fns.get(main).name) return 1;
  if (seen.has(n)) return 0; seen.add(n);
  let s = 0;
  for (const [k, c] of calls) if (c.has(n)) s += c.get(n) * cp(fns.get(k).name, seen);
  memo.set(n, s); return s;
};
const inl = new Map();
const inlSize = (k, d = 0) => { if (inl.has(k)) return inl.get(k); if (d > 50) return 0; let s = fns.get(k).chars; for (const [n, c] of calls.get(k)) for (const kk of byName(n)) s += c * inlSize(kk, d + 1); inl.set(k, s); return s; };
const rows = [...fns.keys()].map((k) => { const f = fns.get(k); const n = cp(f.name); return { k, line: `${f.line}-${f.end}`, body: f.chars, copies: n, inl: inlSize(k), adds: n * f.chars,
  loops: (f.body.match(/\b(for|while)\s*\(/g) || []).length, tex: (f.body.match(/gl_texture|\.Load\(|\.Sample/g) || []).length,
  attr: (f.body.match(/\[(loop|unroll|branch|flatten)\]/g) || []).join(""), callees: [...calls.get(k)].map(([n, c]) => `${n}x${c}`).join(",").slice(0, 90) }; });
rows.sort((a, b) => b[sortKey] - a[sortKey]);
console.log(`${inPath}: ${fns.size} functions; main ${main} inlined ${inlSize(main)} chars`);
for (const r of rows.slice(0, +topArg)) console.log(`${r.k.padEnd(28)} ${r.line.padEnd(11)} body ${String(r.body).padStart(6)} copies ${String(r.copies).padStart(5)} inl ${String(r.inl).padStart(8)} adds ${String(r.adds).padStart(8)} loops ${r.loops} tex ${r.tex} ${r.attr} | ${r.callees}`);



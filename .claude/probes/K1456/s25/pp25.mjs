// K1456 S25: a small GLSL preprocessor, enough for the gf programs: object-like #define/#undef, #ifdef/#ifndef/#if/
// #elif/#else/#endif with defined() and integer expressions. Function-like macros are kept as #define lines (not
// expanded). Output: the live text only, so brace-counting tools (flat25.mjs) see what the compiler sees.
//   node pp25.mjs <in.frag> <out.frag>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp] = process.argv;
const lines = readFileSync(inp, "utf8").split(/\r?\n/);
const defs = new Map(); const out = []; const st = []; // st: {live, taken, parentLive}
const live = () => st.every((s) => s.live);
const ev = (e) => {
  e = e.replace(/\/\/.*$/, "").replace(/defined\s*\(\s*(\w+)\s*\)/g, (_, n) => (defs.has(n) ? "1" : "0")).replace(/defined\s+(\w+)/g, (_, n) => (defs.has(n) ? "1" : "0"));
  e = e.replace(/[A-Za-z_]\w*/g, (n) => { const v = defs.get(n); return v !== undefined && /^-?\d+$/.test(v.trim()) ? v.trim() : "0"; });
  return !!Function(`return (${e});`)();
};
for (const l of lines) {
  const m = l.match(/^\s*#\s*(\w+)\s*(.*)$/);
  if (!m) { if (live()) out.push(l); continue; }
  const [, d, rest] = m;
  if (d === "ifdef" || d === "ifndef") { const n = rest.trim().split(/\s/)[0]; const c = d === "ifdef" ? defs.has(n) : !defs.has(n); st.push({ live: c, taken: c }); }
  else if (d === "if") { const c = live() ? ev(rest) : false; st.push({ live: c, taken: c }); }
  else if (d === "elif") { const s = st.at(-1); st.pop(); const pl = live(); st.push(s); if (s.taken || !pl) s.live = false; else { s.live = ev(rest); s.taken = s.live; } }
  else if (d === "else") { const s = st.at(-1); s.live = !s.taken; s.taken = true; }
  else if (d === "endif") st.pop();
  else if (!live()) continue;
  else if (d === "define") { const mm = rest.match(/^(\w+)(\(?)(.*)$/); if (mm[2] !== "(") defs.set(mm[1], mm[3].replace(/\/\/.*$/, "").trim()); out.push(l); }
  else if (d === "undef") { defs.delete(rest.trim()); out.push(l); }
  else out.push(l);
}
writeFileSync(outp, out.join("\n"));
console.log(`${inp}: ${lines.length} -> ${out.length} lines; defined: ${[...defs.keys()].filter((k) => !/^S25_/.test(k)).join(" ")}`);

// K1456 S17: a reading aid. Drops the inactive #if branches of a gf fragment source (object-like #define / #undef
// tracked; #if expressions of defined() and numeric macros), keeps every other line as is. Not a full preprocessor.
//   node pp17.mjs <in.frag> <out.glsl>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, outp] = process.argv;
const lines = readFileSync(inp, "utf8").split(/\r?\n/);
const defs = new Map(); const out = []; const st = []; // st: {act, taken, parentAct}
const active = () => st.every((s) => s.act);
const ev = (e) => {
  e = e.replace(/\/\/.*$/, "").replace(/defined\s*\(\s*(\w+)\s*\)/g, (_, n) => (defs.has(n) ? "1" : "0"));
  e = e.replace(/\b[A-Za-z_]\w*\b/g, (n) => { const v = defs.get(n); return v !== undefined && /^-?[\d.]+$/.test(v) ? v : defs.has(n) ? "1" : "0"; });
  // eslint-disable-next-line no-new-func
  return !!Function(`return (${e});`)();
};
for (const l of lines) {
  const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(l);
  if (m) {
    const [, d, rest] = m;
    if (d === "ifdef" || d === "ifndef" || d === "if") {
      const pa = active();
      const c = pa && (d === "ifdef" ? defs.has(rest.trim().split(/\s/)[0]) : d === "ifndef" ? !defs.has(rest.trim().split(/\s/)[0]) : ev(rest));
      st.push({ act: c, taken: c, pa }); continue;
    }
    if (d === "elif") { const s = st[st.length - 1]; const c = s.pa && !s.taken && ev(rest); s.act = c; s.taken ||= c; continue; }
    if (d === "else") { const s = st[st.length - 1]; s.act = s.pa && !s.taken; s.taken = true; continue; }
    if (d === "endif") { st.pop(); continue; }
    if (!active()) continue;
    if (d === "define") { const dm = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(rest); if (dm) defs.set(dm[1], dm[2] ? "fn" : dm[3].replace(/\/\/.*$/, "").trim()); }
    if (d === "undef") defs.delete(rest.trim());
    out.push(l); continue;
  }
  if (active()) out.push(l);
}
writeFileSync(outp, out.join("\n"));
console.log(`${inp}: ${lines.length} -> ${out.length} lines`);

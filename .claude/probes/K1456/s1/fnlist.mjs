// K1456 s1: list a GLSL source's functions: name, body chars, textual call sites (excluding the definition).
//   node fnlist.mjs <in.frag> [filterRegex]
import { readFileSync } from "node:fs";
const [, , inp, filt] = process.argv;
const s = readFileSync(inp, "utf8");
const re = /^[ \t]*(?:float|vec[234]|int|bool|void|ivec[234]|uvec[234]|mat[234])[ \t]+([A-Za-z_]\w*)[ \t]*\(/gm;
const rows = []; let m;
while ((m = re.exec(s))) {
  const name = m[1]; const open = s.indexOf("{", m.index); const semi = s.indexOf(";", m.index);
  if (semi >= 0 && semi < open) continue; // prototype
  let d = 0, i = open; for (; i < s.length; i++) { if (s[i] === "{") d++; else if (s[i] === "}" && --d === 0) break; }
  rows.push({ name, len: i - m.index + 1 });
}
for (const r of rows) r.calls = (s.match(new RegExp(`\\b${r.name}\\s*\\(`, "g")) || []).length - 1;
const f = filt ? new RegExp(filt) : null;
for (const r of rows.filter((r) => !f || f.test(r.name)).sort((a, b) => b.len - a.len)) console.log(`${String(r.len).padStart(6)} ${String(r.calls).padStart(3)} ${r.name}`);

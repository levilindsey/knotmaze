// list function definitions in an HLSL/GLSL file with their line spans and sizes
import { readFileSync } from "node:fs";
const s = readFileSync(process.argv[2], "utf8").split(/\r?\n/);
const re = /^(?:static\s+)?(?:inline\s+)?([A-Za-z_][\w]*\d?)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{?\s*$/;
const out = []; let cur = null, depth = 0;
for (let i = 0; i < s.length; i++) {
  const l = s[i];
  if (depth === 0) { const m = l.match(re); if (m && !/^(if|for|while|return)$/.test(m[1])) { cur = { name: m[2], start: i + 1, chars: 0 }; } }
  for (const ch of l) { if (ch === "{") depth++; else if (ch === "}") { depth--; if (depth === 0 && cur) { cur.end = i + 1; out.push(cur); cur = null; } } }
  if (cur) cur.chars += l.length;
}
const f = process.argv[3]; const rows = out.filter(r => !f || new RegExp(f).test(r.name));
rows.sort((a, b) => b.chars - a.chars).slice(0, +process.argv[4] || 40).forEach(r => console.log(`${r.name.padEnd(28)} ${String(r.start).padStart(5)}-${String(r.end).padEnd(5)} ${r.chars}`));

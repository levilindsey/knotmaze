// K1456 S25: per variant of a one25 jsonl: n, wall s median [min-max], GPU-process CPU s median [min-max].
//   node sum25.mjs <a.jsonl> [b.jsonl ...]
import { readFileSync } from "node:fs";
const rows = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)));
const by = new Map();
for (const r of rows) { if (!by.has(r.name)) by.set(r.name, []); by.get(r.name).push(r); }
const med = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const f = (x) => (x / 1000).toFixed(2);
for (const [k, rs] of by) {
  const w = rs.map((r) => r.ms), c = rs.map((r) => r.cpu), bad = rs.filter((r) => !r.ok).length;
  console.log(`${k.padEnd(14)} n ${rs.length}  wall ${f(med(w))} [${f(Math.min(...w))}-${f(Math.max(...w))}]  cpu ${f(med(c))} [${f(Math.min(...c))}-${f(Math.max(...c))}]${bad ? "  FAIL " + bad : ""}`);
}

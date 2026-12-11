// K1456 S27: summarize st27's loads.txt files: per link and kind, n, median [min-max] of the first picture (pass1),
// the quick picture, the full look, and full0/full1/full2's worker done (s from navigation) and own seconds; the
// bounding program per load (the last first-set program to finish) and how far the next one trails it.
//   node ana27.mjs <loads.txt> [more loads.txt ...] [--warm]   (--warm: the warm loads instead of the cold ones)
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const warm = args.includes("--warm");
const files = args.filter((a) => !a.startsWith("--"));
const rows = [];
for (const f of files) {
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = /^(\w+?)_(\w+)_r(\d+) (cold|warm) : (.*)$/.exec(line);
    if (!m || (m[4] === "warm") !== warm) continue;
    const body = m[5];
    const num = (re) => { const x = re.exec(body); return x && x[1] !== "-" ? Number(x[1]) : null; };
    const prog = {};
    for (const p of ["full0", "full1", "full2"]) {
      const x = new RegExp(`${p} (-?[\\d.]+)/(-|[\\d.]+)`).exec(body);
      prog[p] = x ? { done: Number(x[1]) >= 0 ? Number(x[1]) : null, own: x[2] === "-" ? null : Number(x[2]) } : null;
    }
    rows.push({ link: m[1], kind: m[2], round: Number(m[3]), pass1: num(/pass1 (-?[\d.]+)/), quick: num(/quick (-|-?[\d.]+)/),
      full: num(/full (-?[\d.]+) \(/), lost: num(/lost (\d+)/), cpu: num(/cpu (-?\d+)/), quiet: /NOTQUIET/.test(body) ? "NOTQUIET" : "", prog });
  }
}
const med = (a) => { const s = a.filter((x) => x != null && x >= 0).sort((x, y) => x - y); if (!s.length) return null;
  const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const cell = (a) => { const s = a.filter((x) => x != null && x >= 0); if (!s.length) return "-";
  return `${med(s).toFixed(2)} [${Math.min(...s).toFixed(2)}-${Math.max(...s).toFixed(2)}]`; };
const groups = new Map();
for (const r of rows) { const k = `${r.link} ${r.kind}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const links = [...new Set(rows.map((r) => r.link))];
const kinds = [...new Set(rows.map((r) => r.kind))];
console.log(`${warm ? "WARM" : "COLD"} loads: median [min-max] seconds from navigation`);
console.log(["link", "kind", "n", "first picture", "quick", "full look", "full0 done", "full1 done", "full2 done", "full0 own", "full1 own", "full2 own", "bound by (count)", "trail to next", "cpu"].join(" | "));
for (const l of links) for (const k of kinds) {
  const g = groups.get(`${l} ${k}`); if (!g) continue;
  const bound = {}; const trail = [];
  for (const r of g) {
    const d = ["full0", "full1", "full2"].map((p) => [p, r.prog[p]?.done]).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]);
    if (d.length) { bound[d[0][0]] = (bound[d[0][0]] ?? 0) + 1; if (d.length > 1) trail.push(d[0][1] - d[1][1]); }
  }
  const flags = g.filter((r) => r.quiet || r.lost).map((r) => `r${r.round}${r.quiet ? " NQ" : ""}${r.lost ? ` lost${r.lost}` : ""}`);
  console.log([l, k, g.length, cell(g.map((r) => r.pass1)), cell(g.map((r) => r.quick)), cell(g.map((r) => r.full)),
    ...["full0", "full1", "full2"].map((p) => cell(g.map((r) => r.prog[p]?.done))),
    ...["full0", "full1", "full2"].map((p) => cell(g.map((r) => r.prog[p]?.own))),
    Object.entries(bound).map(([p, c]) => `${p} ${c}`).join(", "), cell(trail), cell(g.map((r) => r.cpu)) + (flags.length ? ` (${flags.join("; ")})` : "")].join(" | "));
}

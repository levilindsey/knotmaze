const fs = require("fs");
const rows = fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/).map((l) => /^(\w+?)_(\w+)_r(\d+) cold : (.*)$/.exec(l)).filter(Boolean);
const g = {};
for (const m of rows) {
  const b = m[4]; const d = (p) => Number(new RegExp(`${p} ([\\d.]+)/`).exec(b)[1]);
  const full = Number(/full ([\d.]+) \(/.exec(b)[1]);
  const C = d("full0"), A = d("full1"), B = d("full2"); const last = Math.max(A, B, C);
  (g[`${m[1]} ${m[2]}`] ??= []).push({ AminusB: A - B, Clead: last - C, tail: full - last, last });
}
const c = (a) => { const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; const md = s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; return `${md.toFixed(2)} [${s[0].toFixed(2)}..${s.at(-1).toFixed(2)}]`; };
console.log("link kind | n | last of the three (s) | A - B done (s, + = A later) | C ahead of the last (s) | full look - last link (s)");
for (const [k, v] of Object.entries(g)) if (/ (m|b|s|w)$/.test(k)) console.log(`${k} | ${v.length} | ${c(v.map((x) => x.last))} | ${c(v.map((x) => x.AminusB))} | ${c(v.map((x) => x.Clead))} | ${c(v.map((x) => x.tail))}`);

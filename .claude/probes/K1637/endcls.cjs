// K1637: per splice host junction, its end class (from the two host arms' lattice distances) and whether any arm settles under 1 w
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "out", "base");
const tot = {};
for (const f of fs.readdirSync(dir).filter((f) => /^join_A_.\.json$/.test(f))) {
  const S = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const byJ = new Map();
  for (const a of S.arms) { if (!byJ.has(a.j)) byJ.set(a.j, []); byJ.get(a.j).push(a); }
  for (const [j, arms] of byJ) {
    const h = arms.filter((a) => a.kind === "Th"); if (h.length !== 2) continue;
    if (!/^(span|choice)/.test(h[0].src)) continue;
    const l = h.map((a) => (a.latDist === null ? 9 : a.latDist)).sort((p, q) => p - q);
    const cls = l[0] < 0.6 ? "XT" : l[0] < 0.8 && l[1] < 0.8 ? "XX" : l[0] < 0.8 ? "X?" : "TT";
    const bad = arms.some((a) => a.arcW !== null && a.arcW < 1);
    const k = cls; tot[k] ??= { n: 0, bad: 0 }; tot[k].n++; if (bad) tot[k].bad++;
  }
}
for (const [k, v] of Object.entries(tot)) console.log(k, v.n, v.bad, (100 * v.bad / v.n).toFixed(1) + "%");

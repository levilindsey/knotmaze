// K1777 s1: per load JSON (k1777.mjs): the longest rAF gap from <fromMs> (default 800) to the end, gaps over 300 ms
// (start@len), long animation frames over 300 ms, first pass, loader gone, last program.
//   node gapsum.mjs <dir> [fromMs]
import { readFileSync, readdirSync } from "node:fs";
const [, , dir, fromArg = "800"] = process.argv; const from = +fromArg;
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json") && !x.includes("trace")).sort()) {
  const r = JSON.parse(readFileSync(`${dir}/${f}`, "utf8")); const K = r.k; if (!K) { console.log(f, "no record"); continue; }
  let mx = 0, at = -1; const big = [];
  for (let i = 1; i < K.fr.length; i++) { const x = K.fr[i - 1], y = K.fr[i]; if (y <= from) continue; const g = y - x;
    if (g > mx) { mx = g; at = x; } if (g > 300) big.push(`${(x / 1000).toFixed(2)}+${Math.round(g)}`); }
  const pass = r.log?.pass ?? []; const last = pass.length ? Math.max(...pass.map((e) => e.done ?? -1)) : -1;
  const loaf = (K.loaf ?? []).filter((l) => l[1] > 300 && l[0] > from).map((l) => `${(l[0] / 1000).toFixed(2)}+${l[1]}`);
  console.log(`${f.replace(".json", "").padEnd(24)} pass1 ${(K.pass1 / 1000).toFixed(2)} shown ${(K.shown / 1000).toFixed(2)} last ${(last / 1000).toFixed(2)} maxgap ${Math.round(mx)}@${(at / 1000).toFixed(2)} >300 [${big.join(" ")}] loaf>300 [${loaf.join(" ")}]`);
}

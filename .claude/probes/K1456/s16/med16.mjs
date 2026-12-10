// K1456 S16: medians per program of an fxcbatch log (JSON lines; names <prog>.r<k>.hlsl).  node med16.mjs <log> [...]
import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) {
  const by = {}; let load = "";
  for (const l of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = /load-before (\d+)%/.exec(l); if (m) load += m[1] + "% ";
    if (!l.startsWith("{")) continue; const j = JSON.parse(l); const k = j.hlsl.replace(/\.r\d+\.hlsl$/, "");
    (by[k] ??= []).push(j.ms / 1000); if (j.hr !== "0x00000000") console.log(`${j.hlsl} FAILED ${j.hr} ${j.err.slice(0, 200)}`);
  }
  let sum = 0; const rows = [];
  for (const [k, v] of Object.entries(by)) { const s = [...v].sort((a, b) => a - b); const med = s[Math.floor(s.length / 2)]; sum += med;
    rows.push(`${k} med ${med.toFixed(2)} [${v.map((x) => x.toFixed(2)).join(" ")}]`); }
  console.log(`${f.split(/[\\/]/).slice(-2).join("/")} load ${load}\n  ${rows.join("\n  ")}\n  sum ${sum.toFixed(2)}`);
}

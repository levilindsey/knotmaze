// K1456 S5: a short summary of table.mjs JSONs (never print one whole).
//   node sum.mjs <file.json>...  [env ROWS=4 USE=6]
import { readFileSync } from "node:fs";
const ROWS = +(process.env.ROWS ?? 4), USE = +(process.env.USE ?? 6);
for (const f of process.argv.slice(2)) {
  let j;
  try { j = JSON.parse(readFileSync(f, "utf8")); } catch (e) { console.log(`${f}: ${e.message}`); continue; }
  const name = f.split(/[\\/]/).pop();
  const w = j.worker ?? {};
  console.log(`${name}: [${(j.build ?? "").slice(-40)}] load ${j.loadMs} ms | worker created ${w.created} sources ${w.sources} n ${w.n} | first pass ${j.firstPassSecs} composite ${j.firstCompositeSecs} switch ${j.switchSecs} | reveal ${j.rvStartSecs}..${j.rvDoneSecs}`);
  for (const r of (j.rows ?? []).slice(0, ROWS)) console.log(`   w#${r.idx} ${r.tag} fs ${r.fs}: worker ${r.wStart}..${r.wEnd} (${r.wSecs} s) | page issue ${r.pIssue} ready ${r.pReady} (${r.pSecs} s, block ${r.pBlockMs} ms)`);
  for (const r of (j.pageOnly ?? []).slice(0, 3)) console.log(`   page-only ${r.tag} fs ${r.fs}: issue ${r.pIssue} ready ${r.pReady}`);
  console.log(`   use: ${(j.use ?? []).slice(0, USE).map((u) => `${u.t}s ${u.tag}#${u.widx}`).join(" | ")}`);
  const g = (j.gaps ?? []).filter((x) => x.ms > 50);
  console.log(`   gaps > 50 ms after the first pass: ${g.length}${g.length ? ", largest " + g.sort((a, b) => b.ms - a.ms).slice(0, 5).map((x) => `${x.t}s ${x.ms}ms`).join(" ") : ""}`);
  if (process.env.ORD) console.log(`   orders: ${(w.orders ?? []).map((o) => `${o.t}s [${o.order}]`).join(" ")}`);
}

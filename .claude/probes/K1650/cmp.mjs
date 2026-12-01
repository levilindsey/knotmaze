// K1650 s1: count differing pixels between exact.mjs captures of two builds.
//   node .claude/probes/K1650/cmp.mjs <dirA> <nameA> <dirB> <nameB>
// compares _c1, _c2, _c3, _steady pairwise (A's c1 vs B's c1, ...), prints px differing and max channel delta.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const [, , dA, nA, dB, nB] = process.argv;
for (const k of ["c1", "c2", "c3", "steady"]) {
  const fa = join(dA, `${nA}_${k}.rgba`), fb = join(dB, `${nB}_${k}.rgba`);
  if (!existsSync(fa) || !existsSync(fb)) { console.log(k, "missing"); continue; }
  const a = readFileSync(fa), b = readFileSync(fb);
  if (a.length !== b.length) { console.log(k, "size differs", a.length, b.length); continue; }
  let px = 0, mx = 0;
  for (let i = 0; i < a.length; i += 4) {
    let d = 0;
    for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(a[i + c] - b[i + c]));
    if (d) { px++; if (d > mx) mx = d; }
  }
  console.log(`${k}: ${px} px differ (max delta ${mx}) of ${a.length / 4}`);
}
const ja = JSON.parse(readFileSync(join(dA, `${nA}.json`), "utf8")), jb = JSON.parse(readFileSync(join(dB, `${nB}.json`), "utf8"));
console.log("hash", ja.hash, jb.hash, ja.hash === jb.hash ? "same" : "DIFFER");
console.log("view", ja.view === jb.view ? "same" : `DIFFER ${ja.view} | ${jb.view}`);

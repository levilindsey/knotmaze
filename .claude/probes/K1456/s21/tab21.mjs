// K1456 S21 step 4 table: medians (and every value) per link and build over the cold21 jsons of a folder.
// Columns: each first-picture program's worker link (named by gf's compileLog kind via its length), first pass,
// loader gone, the worker's last link and `all`. Warm loads (`_warm`) get their own rows.
//   node tab21.mjs <dir> [<dir>...]
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const files = process.argv.slice(2).flatMap((d) => readdirSync(d).filter((f) => /^(a4|dy)_.*\.json$/.test(f)).map((f) => join(d, f)));
const groups = new Map();
for (const f of files) {
  const R = JSON.parse(readFileSync(f, "utf8")); const K = R.k; if (!K) continue;
  const m = f.match(/(a4|dy)_([0-9a-f]+)_r\d+(_warm)?\.json$/); if (!m) continue;
  const key = `${m[1]} ${m[2]}${m[3] ? " warm" : ""}`;
  const kindOf = (len) => (R.log?.pass ?? []).find((e) => e.len === len);
  const first = (K.wk.first ?? []).map((i) => ({ name: (() => { const e = kindOf((K.wk.lens ?? [])[i]); return e ? `${e.set}/${e.kind}` : `#${i}`; })(), t: (K.wk.done.find((d) => d.idx === i) ?? { t: -1 }).t }));
  const idxDone = K.wk.done.filter((d) => typeof d.idx === "number");
  const row = { first, pass1: K.pass1, shown: K.shown, last: idxDone.length ? Math.max(...idxDone.map((d) => d.t)) : -1, n: idxDone.length, of: K.wk.n,
    all: (K.wk.done.find((d) => d.all) ?? { t: -1 }).t, lost: K.lost, err: R.errors?.length ?? 0, capped: !!R.capped };
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(row);
}
const s = (x) => (x == null || x < 0 ? "-" : (x / 1000).toFixed(2));
const med = (a) => { const b = a.filter((x) => x >= 0).sort((x, y) => x - y); return b.length ? b[(b.length - 1) >> 1] : -1; };
for (const [key, rows] of [...groups.entries()].sort()) {
  const names = rows[0].first.map((f) => f.name);
  const fc = names.map((n, i) => `${n} ${s(med(rows.map((r) => r.first[i]?.t ?? -1)))} [${rows.map((r) => s(r.first[i]?.t)).join(",")}]`).join(" | ");
  console.log(`${key.padEnd(18)} n${rows.length} | ${fc} | pass1 ${s(med(rows.map((r) => r.pass1)))} [${rows.map((r) => s(r.pass1)).join(",")}]` +
    ` | shown ${s(med(rows.map((r) => r.shown)))} [${rows.map((r) => s(r.shown)).join(",")}] | last ${s(med(rows.map((r) => r.last)))} [${rows.map((r) => `${s(r.last)}(${r.n}/${r.of})`).join(",")}]` +
    ` | all ${s(med(rows.map((r) => r.all)))}${rows.some((r) => r.lost || r.err || r.capped) ? ` | lost ${rows.map((r) => r.lost).join(",")} err ${rows.map((r) => r.err).join(",")} capped ${rows.filter((r) => r.capped).length}` : ""}`);
}

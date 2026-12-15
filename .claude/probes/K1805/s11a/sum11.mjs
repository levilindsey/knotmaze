// K1805 s11a (sum11.mjs): hold11.ps1's table from its per-load json (<cell>_r<n>[_v2].json, cold11.mjs).
// Per cell (and its second visits): n, median, mean and range of the first FULL picture (s from navigation), the
// backends and whys seen, the record; the start's phases (median): DCL, the loader's t0, the first gf program asked,
// long tasks before the picture (count, ms), gf programs asked before it. Then the paired differences for each pair
// given (a-b, same round): each pair, median, mean, how many of a were faster. Then the requests each cell's loads
// made (serve11's log cut by t0wall..t1wall; paths with the hash kept, union, bytes), and the ones only one side made.
//   node sum11.mjs <dir> [a:b ...]
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const [, , dir, ...pairs] = process.argv;
const rows = [];
for (const f of readdirSync(dir).filter((n) => /^[a-z0-9]+_r\d+(_v2)?\.json$/.test(n))) {
  const m = /^([a-z0-9]+)_r(\d+)(_v2)?\.json$/.exec(f);
  rows.push({ cell: m[1] + (m[3] ? "_v2" : ""), r: +m[2], j: JSON.parse(readFileSync(join(dir, f), "utf8")) });
}
const reqs = existsSync(join(dir, "requests.jsonl")) ? readFileSync(join(dir, "requests.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
const med = (xs) => { const s = xs.filter((x) => x != null && Number.isFinite(x)).sort((a, b) => a - b); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = (xs) => { const s = xs.filter((x) => x != null && Number.isFinite(x)); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null; };
const f2 = (ms) => (ms == null ? "-" : (ms / 1000).toFixed(2));
const full = (x) => (x.j.full > 0 ? x.j.full : null);
const cells = [...new Set(rows.map((x) => x.cell))].sort();
console.log(`dir ${dir}`);
console.log("cell | n | full median | mean | min-max | backend (why) | record | dcl | loaderT0 | prog1 asked | long tasks before (n, ms) | progs before | errors/capped/lost");
for (const c of cells) {
  const xs = rows.filter((x) => x.cell === c).sort((a, b) => a.r - b.r);
  const F = xs.map(full);
  const bk = [...new Set(xs.map((x) => `${x.j.backend} (${String(x.j.why ?? "").slice(0, 70)})`))].join("; ");
  const rec = xs.filter((x) => x.j.record).length;
  const prog1 = xs.map((x) => (x.j.prog?.length ? Math.min(...x.j.prog.map((p) => p[2])) : null));
  const nprog = xs.map((x) => (x.j.prog ?? []).filter((p) => full(x) == null || p[2] <= full(x)).length);
  const bad = xs.filter((x) => x.j.errors?.length || x.j.capped || x.j.k?.lost).map((x) => `r${x.r}:${x.j.capped ? "CAP " : ""}${x.j.k?.lost ? "lost " : ""}${(x.j.errors ?? [])[0]?.slice(0, 60) ?? ""}`);
  console.log(`${c} | ${F.filter((x) => x != null).length} | ${f2(med(F))} | ${f2(mean(F))} | ${f2(Math.min(...F.filter(Boolean)))}-${f2(Math.max(...F.filter(Boolean)))} | ${bk} | ${rec}/${xs.length} | ${f2(med(xs.map((x) => x.j.nav?.dcl)))} | ${f2(med(xs.map((x) => x.j.loaderT0)))} | ${f2(med(prog1))} | ${med(xs.map((x) => x.j.ltN))}, ${med(xs.map((x) => x.j.ltMs))} | ${med(nprog)} | ${bad.join(" ") || "none"}`);
  console.log(`  loads: ${xs.map((x) => `r${x.r} ${f2(full(x))}`).join("  ")}`);
}
for (const p of pairs) {
  const [a, b] = p.split(":");
  const A = rows.filter((x) => x.cell === a), B = rows.filter((x) => x.cell === b);
  const d = [];
  for (const x of A) { const y = B.find((z) => z.r === x.r); if (y && full(x) && full(y)) d.push({ r: x.r, d: full(x) - full(y) }); }
  const ds = d.map((x) => x.d);
  const sd = ds.length > 1 ? Math.sqrt(ds.reduce((s, v) => s + (v - mean(ds)) ** 2, 0) / (ds.length - 1)) : null;
  console.log(`pair ${a}-${b}: n ${d.length}, median ${f2(med(ds))} s, mean ${f2(mean(ds))} s, sd ${f2(sd)}, se ${sd == null ? "-" : f2(sd / Math.sqrt(ds.length))}, ${a} faster ${ds.filter((v) => v < 0).length}/${ds.length}`);
  console.log(`  pairs: ${d.map((x) => `r${x.r} ${f2(x.d)}`).join("  ")}`);
}
if (reqs.length) {
  const per = {};
  for (const c of cells) {
    const m = new Map();
    for (const x of rows.filter((z) => z.cell === c)) {
      for (const q of reqs.filter((q) => q.t >= x.j.t0wall - 50 && q.t <= x.j.t1wall)) {
        const k = q.path.replace(/^\/[^/]+\//, "/");
        const e = m.get(k) ?? { n: 0, bytes: q.bytes };
        e.n++; m.set(k, e);
      }
    }
    per[c] = m;
  }
  for (const c of cells) {
    const m = per[c];
    const tot = [...m.values()].reduce((s, e) => s + e.bytes, 0);
    console.log(`requests ${c}: ${m.size} paths, ${(tot / 1e6).toFixed(2)} MB (one each)`);
    for (const [k, e] of [...m.entries()].sort((a, b) => b[1].bytes - a[1].bytes)) console.log(`  ${k} ${e.bytes} x${e.n}`);
  }
}

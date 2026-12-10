// K1456 S15: summarize r15.ps1's t15-*.json in a folder: per tag and link, medians of the marks (s from timeOrigin),
// and the paired differences (runs in file order, the n-th of tag a against the n-th of tag b, same link).
//   node sum15.mjs <dir> [a=m] [b=s]
import { readdirSync, readFileSync } from "node:fs";
const [, , dir, A = "m", B = "s"] = process.argv;
const med = (xs) => { const v = xs.filter((x) => x != null && x >= 0).sort((p, q) => p - q); if (!v.length) return null; const h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
const f2 = (x) => (x == null ? "-" : (x / 1000).toFixed(2));
const rows = {};
for (const f of readdirSync(dir).filter((n) => /^t15-\d+-.*\.json$/.test(n)).sort((p, q) => +p.split("-")[1] - +q.split("-")[1])) {
  const [, , tag, lk, thr] = f.replace(/\.json$/, "").split("-");
  const j = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  const K = j.k ?? { wk: { done: [] }, lt: [], cs: {} };
  const rel = (a) => (a == null ? null : a - j.T0);
  const first = K.wk.first ?? [];
  const links = K.wk.done.filter((d) => typeof d.idx === "number");
  const l0 = links.reduce((m, d) => (d.prb?.s != null ? Math.min(m, rel(d.prb.s)) : m), Infinity);
  const fl = links.filter((d) => first.includes(d.idx));
  const heard = fl.length >= first.length && first.length ? fl.reduce((m, d) => Math.max(m, d.t), -1) : null;
  const end = K.pass1 >= 0 ? K.pass1 : K.shown;
  const lt = K.lt.filter(([a]) => a < end);
  const r = {
    file: f, wk: K.wk.created, src: K.wk.srcAt, l0: Number.isFinite(l0) ? l0 : null, heard, pass1: K.pass1, shown: K.shown,
    w1s: j.wu?.w1s, w1d: j.wu?.w1d, csN: K.cs?.n, csMs: K.cs?.ms, pollMs: j.gf?.pollMs, polls: j.gf?.polls,
    ltSum: lt.reduce((x, [, d]) => x + d, 0), ltMax: lt.reduce((x, [, d]) => Math.max(x, d), 0), capped: !!j.capped, err: j.errors?.[0],
    lost: j.k?.lost ?? null,
  };
  const key = `${lk}${thr ? "-" + thr : ""}`;
  ((rows[key] ??= {})[tag] ??= []).push(r);
}
for (const [lk, byTag] of Object.entries(rows)) {
  console.log(`== ${lk}`);
  for (const [tag, rs] of Object.entries(byTag)) {
    const m = (k) => med(rs.map((r) => r[k]));
    console.log(`${tag} n${rs.length} wk ${f2(m("wk"))} src ${f2(m("src"))} l0 ${f2(m("l0"))} heard ${f2(m("heard"))} pass1 ${f2(m("pass1"))} shown ${f2(m("shown"))}` +
      ` w1 ${f2(m("w1s"))}-${f2(m("w1d"))} cs ${m("csN")}/${(m("csMs") ?? 0).toFixed(0)}ms poll ${m("polls") ?? "-"}/${m("pollMs") != null ? m("pollMs").toFixed(0) : "-"}ms lt ${m("ltSum")}/${m("ltMax")}` +
      ` | pass1 all: ${rs.map((r) => f2(r.pass1 >= 0 ? r.pass1 : r.shown)).join(" ")}${rs.some((r) => r.capped) ? " CAPPED" : ""}${rs.some((r) => r.err) ? " ERR" : ""}`);
  }
  const a = byTag[A] ?? [], b = byTag[B] ?? [];
  const n = Math.min(a.length, b.length);
  if (n) {
    const key = lk.startsWith("dn") ? "shown" : "pass1";
    const d = []; for (let i = 0; i < n; i++) d.push(b[i][key] - a[i][key]);
    const w1 = []; for (let i = 0; i < n; i++) if (a[i].w1d > 0 && b[i].w1d > 0) w1.push((b[i].w1d - a[i].w1d));
    console.log(`${B}-${A} ${key} paired: ${d.map((x) => (x / 1000).toFixed(2)).join(" ")} | median ${(med(d.map((x) => x + 1e9)) - 1e9) / 1000 | 0 ? "" : ""}${((med(d.map((x) => x + 1e9)) - 1e9) / 1000).toFixed(2)}` +
      ` | medians ${f2(med(b.map((r) => r[key])))} - ${f2(med(a.map((r) => r[key])))} = ${((med(b.map((r) => r[key])) - med(a.map((r) => r[key]))) / 1000).toFixed(2)}` +
      (w1.length ? ` | w1 done paired median ${((med(w1.map((x) => x + 1e9)) - 1e9) / 1000).toFixed(2)}` : ""));
  }
}

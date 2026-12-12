// K1805 s6 (coldsum6.mjs): s2's coldsum.mjs for hold6.ps1's json (wgcold6.mjs), plus per WebGPU cell the table's hits
// and misses and the last pipeline's ready time against the reveal's end (wgcold6 runs without WAITRV in the hold, so
// that is only where the load lasted past the reveal's end).
// K1805 s2 (coldsum.mjs): hold2.ps1's cold table from its per-load json (<link>_<kind>_<variant>_r<n>.json): per link,
// variant and kind, n, the median and range of the first FULL picture (wgcold's `full`: the full set's first draw,
// after WebGL's quick tier when one showed; s from navigation), the first picture of any tier (pass1) and how many
// loads showed the quick tier, and for
// WebGPU the median timeline (adapter, device, each pipeline ready in order, first draw, first composite), fallbacks
// and caps; then per link and variant the paired differences (wg - gl, same round).
//   node coldsum.mjs <dir>
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const rows = [];
for (const f of readdirSync(dir).filter((n) => /^[a-z0-9]+_(gl|wg|mw|m)_(launch|open|open2)_r\d+\.json$/.test(n))) {
  const [link, kind, variant, rr] = f.replace(".json", "").split("_");
  const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
  rows.push({ link, kind, variant, r: +rr.slice(1), j });
}
const med = (xs) => { const s = xs.filter((x) => x != null && x >= 0).sort((a, b) => a - b); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f2 = (ms) => (ms == null ? "-" : (ms / 1000).toFixed(2));
const p1 = (x) => (x.j.full > 0 ? x.j.full : null);
const pAny = (x) => (x.j.k?.pass1 > 0 ? x.j.k.pass1 : null);
for (const link of [...new Set(rows.map((x) => x.link))]) for (const variant of ["launch", "open", "open2"]) {
  const g = rows.filter((x) => x.link === link && x.variant === variant);
  if (!g.length) continue;
  console.log(`\n${link} ${variant}`);
  // mw (hold6 -Kinds wg,mw): master with gfb=wgpu, s2's runtime translation
  for (const kind of ["m", "gl", "wg", "mw"]) {
    const k = g.filter((x) => x.kind === kind).sort((a, b) => a.r - b.r);
    if (!k.length) continue;
    const ps = k.map(p1);
    const bad = k.filter((x) => x.j.capped || x.j.fallback || (kind === "m" ? x.j.backend != null && x.j.backend !== "gl" : x.j.backend !== (kind === "wg" || kind === "mw" ? "wgpu" : "gl")) || (x.j.errors ?? []).length).map((x) => `r${x.r}:${x.j.capped ? "CAP" : ""}${x.j.fallback ? "fb" : ""}${x.j.backend}${(x.j.errors ?? []).length ? "err" : ""}`);
    const rng = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? `${f2(s[0])}-${f2(s[s.length - 1])}` : "-"; };
    const nq = k.filter((x) => (x.j.quick?.shown ?? -1) >= 0).length;
    let line = `  ${kind}: n ${k.length} full med ${f2(med(ps))} range ${rng(ps)} [${ps.map(f2).join(" ")}] | pass1 med ${f2(med(k.map(pAny)))} | quick ${nq}/${k.length}`;
    if (kind === "wg" || kind === "mw") {
      const W = k.map((x) => x.j.wg).filter(Boolean);
      const jobs = (w, kind2, i) => (w.jobs ?? []).filter((q) => q.kind === kind2).map((q) => q.readyAt).sort((a, b) => a - b)[i];
      line += ` | adapter ${f2(med(W.map((w) => w.adapterAt)))} device ${f2(med(W.map((w) => w.deviceAt)))} comp ${f2(med(W.map((w) => jobs(w, "comp", 0))))} lcomp ${f2(med(W.map((w) => jobs(w, "lcomp", 0))))}`
        + ` pass#1 ${f2(med(W.map((w) => jobs(w, "pass", 0))))} #2 ${f2(med(W.map((w) => jobs(w, "pass", 1))))} #3 ${f2(med(W.map((w) => jobs(w, "pass", 2))))}`
        + ` draw1 ${f2(med(W.map((w) => w.firstDrawAt)))} comp1 ${f2(med(W.map((w) => w.firstCompAt)))} translate(max of 3) ${f2(med(W.map((w) => Math.max(...(w.jobs ?? []).filter((q) => q.kind === "pass").map((q) => q.translatedAt)))))}`
        + `${W.some((w) => w.fail) ? " FAIL " + W.find((w) => w.fail).fail.slice(0, 100) : ""}`;
      // K1805 s6: the table (programs from it / all, misses) and the last pipeline's ready against the reveal's end
      const tot = W.reduce((a, w) => a + (w.jobs ?? []).length, 0), hit = W.reduce((a, w) => a + (w.jobs ?? []).filter((q) => q.from === "table").length, 0);
      const late = k.map((x) => { const w = x.j.wg, off = x.j.k?.rvOff ?? -1; if (!w || off < 0) return null; return Math.max(...(w.jobs ?? []).map((q) => q.readyAt)) - off; }).filter((v) => v != null);
      const ls = [...late].sort((a, b) => a - b), lm = ls.length >> 1, lmed = !ls.length ? null : ls.length % 2 ? ls[lm] : (ls[lm - 1] + ls[lm]) / 2;
      line += ` | table ${hit}/${tot} misses ${W.reduce((a, w) => a + (w.misses ?? []).length, 0)} | last pipeline - reveal end med ${f2(lmed)} [${late.map(f2).join(" ")}]`;
    }
    if (bad.length) line += ` | flagged ${bad.join(",")}`;
    console.log(line);
  }
  const pairOf = (ka, kb, lab) => {
    const ps = [];
    for (const r of [...new Set(g.map((x) => x.r))].sort((a, b) => a - b)) {
      const a = g.find((x) => x.r === r && x.kind === ka), b = g.find((x) => x.r === r && x.kind === kb);
      if (a && b && p1(a) && p1(b)) ps.push(p1(b) - p1(a));
    }
    const s = [...ps].sort((a, b) => a - b), m = s.length >> 1;
    if (ps.length) console.log(`  ${lab} paired: med ${f2(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2)} [${ps.map(f2).join(" ")}], ${kb} faster in ${ps.filter((x) => x < 0).length}/${ps.length}`);
  };
  pairOf("m", "gl", "gl(change, no key) - m(master)");
  pairOf("mw", "wg", "wg(change, key) - mw(master, key)");
  const pairs = [];
  for (const r of [...new Set(g.map((x) => x.r))].sort((a, b) => a - b)) {
    const a = g.find((x) => x.r === r && x.kind === "gl"), b = g.find((x) => x.r === r && x.kind === "wg");
    if (a && b && p1(a) && p1(b)) pairs.push(p1(b) - p1(a));
  }
  const medAll = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  if (pairs.length) console.log(`  wg - gl paired: med ${f2(medAll(pairs))} [${pairs.map(f2).join(" ")}], wg faster in ${pairs.filter((x) => x < 0).length}/${pairs.length}`);
}

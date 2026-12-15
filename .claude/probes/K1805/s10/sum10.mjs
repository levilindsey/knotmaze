// K1805 s10 (sum10.mjs): drag10.mjs's rows summed per build tag, link and kind (counted rows only): the median over
// rounds of each per-load number. API=1 rows: the per-frame cost and bytes of each hooked call (median over rounds).
//   node sum10.mjs <out.json>... [--api]
import { readFileSync } from "node:fs";
const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const API = process.argv.includes("--api");
const rows = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((r) => r.counted);
const med = (a) => { const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f1 = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : "-");
const groups = new Map();
for (const r of rows) { const k = `${r.tag} ${r.link} ${r.kind}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const pick = (g, f) => med(g.map((r) => { try { return f(r); } catch { return NaN; } }));
console.log("tag link kind n | drag frame med/p95/fps tick p50/p95/mean sim/wall glGpu | rest frame med/fps tick p50/p95 pass/s | idle pass/s tick p95 | pluck fps tick p95 rip/s | lost errs");
for (const [k, g] of groups) {
  const lost = g.reduce((s, r) => s + (r.lost || 0), 0);
  const errs = g.reduce((s, r) => s + (r.errors ?? []).filter((e) => !String(e).startsWith("info:")).length, 0);
  console.log(`${k} ${g.length} | ${f1(pick(g, (r) => r.drag.raf.med))}/${f1(pick(g, (r) => r.drag.raf.p95))}/${f1(pick(g, (r) => r.drag.raf.fps))}` +
    ` ${f1(pick(g, (r) => r.drag.tick.p50))}/${f1(pick(g, (r) => r.drag.tick.p95))}/${f1(pick(g, (r) => r.drag.tick.mean), 2)} ${f1(pick(g, (r) => r.drag.simWall), 3)} ${f1(pick(g, (r) => r.drag.glGpu?.med), 2)}` +
    ` | ${f1(pick(g, (r) => r.rest.raf.med))}/${f1(pick(g, (r) => r.rest.raf.fps))} ${f1(pick(g, (r) => r.rest.tick.p50))}/${f1(pick(g, (r) => r.rest.tick.p95))} ${f1(pick(g, (r) => r.rest.passesPerS))}` +
    ` | ${f1(pick(g, (r) => r.idle.passesPerS))} ${f1(pick(g, (r) => r.idle.tick.p95))}` +
    ` | ${f1(pick(g, (r) => r.pluck.raf.fps))} ${f1(pick(g, (r) => r.pluck.tick.p95))} ${f1(pick(g, (r) => r.pluck.rippleCompsPerS))} | ${lost} ${errs}`);
  if (process.argv.includes("--rows")) for (const r of g) console.log(`   drag ${r.drag.raf.med}/${r.drag.raf.p95}/${r.drag.raf.fps} tick ${r.drag.tick.p50}/${r.drag.tick.p95}`);
}
if (API) {
  for (const [k, g] of groups) {
    const ph = "drag";
    const names = new Set(g.flatMap((r) => Object.keys(r[ph]?.api ?? {})));
    const lines = [...names].map((n) => ({ n, ms: pick(g, (r) => r[ph].api[n].msPerFrame), per: pick(g, (r) => r[ph].api[n].perS), kb: pick(g, (r) => r[ph].api[n].kbPerFrame), same: pick(g, (r) => r[ph].api[n].same) }))
      .filter((l) => l.per > 0).sort((a, b) => b.ms - a.ms);
    console.log(`\n${k} (${ph}, per app frame)`);
    for (const l of lines) console.log(`  ${l.n.padEnd(44)} ${f1(l.ms, 3)} ms  ${f1(l.per, 1)}/s  ${f1(l.kb, 1)} KB  same ${f1(l.same, 1)}`);
  }
}

// diag1206 coldload: reduce one cold.mjs record to short tables.
//   node sum.mjs <out/b1/name.json> [full=0]
import { readFileSync, existsSync, statSync } from "node:fs";

const [, , inp, full = "0"] = process.argv;
const r = JSON.parse(readFileSync(inp, "utf8"));
const dg = r.dg ?? {};
const s = (ms) => (ms === undefined || ms === null || ms < 0 ? "-" : (ms / 1000).toFixed(1));
const cw = r.cw ?? { log: [], lens: [] };
const sw = r.polls.find((p) => p.switchedMs >= 0);
console.log(`${r.name} ${r.query.slice(0, 60)} fresh=${r.fresh} navToLoad ${r.navToLoadS}s worker created ${s(cw.created)}s switched page ${s(sw?.switchedMs)}s firstMs ${s(r.final?.firstMs)} final issued/ready ${r.final?.issued}/${r.final?.ready} fallback ${r.final?.fallback} perf ${JSON.stringify(r.perf)}`);
const inT = cw.log.find((e) => e.dir === "in" && e.n)?.t;
console.log(`worker: sources posted ${s(inT)}s, ${cw.lens.length} programs; order msgs ${cw.log.filter((e) => e.order).length}; all ${s(cw.log.find((e) => e.all)?.t)} error ${cw.log.find((e) => e.error)?.error ?? "-"}`);
console.log("links (worker idx, done at page s, own s, frag chars):");
console.log("  " + (r.links ?? []).map((l) => `${l.idx}:${l.s}s@${l.at} (${((cw.lens[l.idx]?.[1] ?? 0) / 1000).toFixed(1)}k)`).join("  "));
// main-thread programs
const P = dg.progs ?? [];
const big = P.filter((p) => p.fsLen > 30000);
const tot = (a, f) => a.reduce((x, p) => x + (f(p) ?? 0), 0);
console.log(`main programs ${P.length} (frag chars ${(tot(P, (p) => p.fsLen) / 1000).toFixed(0)}k); >30k: ${big.length}; statusMs sum ${tot(P, (p) => p.statusMs).toFixed(0)} ms; firstDrawMs sum ${tot(P, (p) => p.firstDrawMs).toFixed(0)} ms`);
const row = (p) => `  #${p.id} ${p.name || "?"} fs ${(p.fsLen / 1000).toFixed(1)}k link@${s(p.linkT)} status@${s(p.statusT)} (${p.statusMs ?? "-"} ms, ok ${p.ok}) done@${s(p.doneT)} draw1@${s(p.firstDrawT)} (${p.firstDrawMs ?? "-"} ms) draws ${p.draws}`;
const byStat = [...P].sort((a, b) => (b.statusMs ?? 0) - (a.statusMs ?? 0)).slice(0, 5);
console.log("top status waits:"); for (const p of byStat) if (p.statusMs > 0) console.log(row(p));
const byDraw = [...P].sort((a, b) => (b.firstDrawMs ?? 0) - (a.firstDrawMs ?? 0)).slice(0, 4);
console.log("top first-draw blocks:"); for (const p of byDraw) if (p.firstDrawMs > 20) console.log(row(p));
console.log("gf-size programs (>30k):"); for (const p of big.slice(0, full === "1" ? 99 : 14)) console.log(row(p));
// blocks
const top = (a, n) => [...a].sort((x, y) => y[1] - x[1]).slice(0, n).map((x) => `${s(x[0])}+${x[1]}`).join(" ");
const sum = (a) => a.reduce((x, e) => x + e[1], 0);
console.log(`longtasks ${dg.lt?.length ?? 0} total ${sum(dg.lt ?? [])} ms; top ${top(dg.lt ?? [], 6)}`);
console.log(`interval gaps >250ms ${dg.ig?.length ?? 0} total ${sum(dg.ig ?? [])} ms; top ${top(dg.ig ?? [], 6)}`);
console.log(`rAF gaps >250ms ${dg.rg?.length ?? 0} total ${sum(dg.rg ?? [])} ms; top ${top(dg.rg ?? [], 6)}`);
console.log(`slow GL calls ${dg.slow?.length ?? 0}: ${(dg.slow ?? []).slice(0, 8).map((x) => `${s(x[0])} ${x[2]} ${x[1]}ms p${x[3]}`).join("; ")}`);
console.log(`first draw ${s(dg.firstDraw)}s; ctx ${JSON.stringify(dg.ctx ?? [])}; state ${(dg.st ?? []).map((x) => `${s(x[0])}:${x[1]}`).join(" ")}`);
console.log(`gpu pids ${JSON.stringify(r.gpuPids)}; errs ${r.errs.length}: ${r.errs.slice(0, 3).join(" | ").slice(0, 400)}`);
// switch-time breakdown of the polls
const pol = r.polls.filter((p, i) => i % 15 === 0 || p === sw).map((p) => `${p.wall}:${p.issued}/${p.ready}`).join(" ");
console.log(`polls wall:issued/ready ${pol}`);
const log = inp.replace(/\.json$/, "_chrome_debug.log");
if (existsSync(log)) {
  const L = readFileSync(log, "utf8").split(/\r?\n/);
  const hits = L.filter((l) => /GPU process|gpu_process|exited|watchdog|Watchdog|lost|crash|TDR|DXGI_ERROR|D3D11.*fail|program cache|ShaderCache/i.test(l));
  console.log(`chrome_debug.log ${L.length} lines, ${hits.length} hits:`); for (const h of hits.slice(0, 8)) console.log("  " + h.slice(0, 220));
}
const tr = inp.replace(/\.json$/, ".trace.json");
if (existsSync(tr)) {
  console.log(`trace ${(statSync(tr).size / 1e6).toFixed(1)} MB`);
  const T = JSON.parse(readFileSync(tr, "utf8"));
  const ev = Array.isArray(T) ? T : T.traceEvents;
  const th = new Map(); for (const e of ev) if (e.ph === "M" && e.name === "thread_name") th.set(`${e.pid}:${e.tid}`, e.args.name);
  const agg = new Map();
  for (const e of ev) {
    if (e.ph !== "X" || !(e.dur > 5000)) continue;
    const k = `${e.name} [${th.get(`${e.pid}:${e.tid}`) ?? e.tid}]`;
    const a = agg.get(k) ?? { n: 0, d: 0, max: 0 }; a.n++; a.d += e.dur; a.max = Math.max(a.max, e.dur); agg.set(k, a);
  }
  const rows = [...agg].sort((a, b) => b[1].d - a[1].d).slice(0, 16);
  console.log("trace X events >5ms by name [thread]: n, total s, max s");
  for (const [k, a] of rows) console.log(`  ${k.slice(0, 90)}  ${a.n} ${(a.d / 1e6).toFixed(1)} ${(a.max / 1e6).toFixed(1)}`);
}

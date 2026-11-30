// K1643 s1: one line per run and phase from k1643.mjs outputs.  node table.mjs <dir> [<dir>...]
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const f1 = (x) => (x == null ? "-" : typeof x === "number" ? (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1)) : String(x));
const st = (s, k = "p50") => (s && s.n ? s[k] : null);
for (const dir of process.argv.slice(2)) {
  for (const fn of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    let j; try { j = JSON.parse(readFileSync(join(dir, fn), "utf8")); } catch { console.log(fn, "unreadable"); continue; }
    const name = fn.replace(/\.json$/, "");
    if (j.load) {
      const L = j.load, ms = L.ms ?? {}, ls = L.longSummary ?? {};
      console.log(`${name} LOAD fcp ${f1(L.paint?.["first-contentful-paint"])} firstFrame ${f1(ms.firstFrame)} notLoading ${f1(ms.notLoading)} gfFirstProgram ${f1(ms.gfFirstProgram)} gfSwitch ${f1(ms.gfSwitch)} gfFirstPass ${f1(ms.gfFirstPass)} switchedMs ${f1(L.gf?.switchedMs)} long n ${ls.n} total ${ls.totalMs} longest ${f1(ls.longest)} >200 ${ls.over200} lost ${L.lost} cw ${L.gf?.compileWorker ?? "-"} fb ${L.gf?.fallback || "-"}`);
    }
    for (const ph of ["settle", "rest", "drag"]) {
      const w = j[ph]; if (!w) continue;
      const gf = w.gf ?? {};
      const inh = w.inh ? Object.entries(w.inh).map(([k, v]) => `${k} ${v.h}/${v.h + v.m}`).join(" ") : "";
      console.log(`${name} ${ph.toUpperCase()} ${f1(w.wallMs / 1000)}s fps ${f1(w.fps)} int p50/p95 ${f1(st(w.interval))}/${f1(st(w.interval, "p95"))} raf p50/p95 ${f1(st(w.rafMs))}/${f1(st(w.rafMs, "p95"))} rafBusy% ${f1(w.rafBusyPct)} mainBusy% ${f1(w.cdp?.mainBusyPct)} script ${f1(w.cdp?.scriptMs)} phys/s ${f1(w.physMsPerS)} sub/s ${f1(w.substepsPerS)} gpuOther p50/p95 ${f1(st(w.gpuOther))}/${f1(st(w.gpuOther, "p95"))} gpuGf p50 ${f1(st(w.gpuGf))} gpu/s ${f1(w.gpuMsPerS)} rebuilds ${w.gfRebuilds} passes ${w.gfPasses} work p50 ${f1(st(gf.workMs))} main p50 ${f1(st(gf.mainMs))} lat p50 ${f1(st(gf.latencyMs))} gw p50 ${f1(st(gf.gwMs))} asleep ${w.asleep} stopped ${w.loopStopped} loop ${w.loopFrames} plucks ${w.plucks} lost ${w.lost}${inh ? " inh " + inh : ""}${w.loopBy ? " by " + JSON.stringify(w.loopBy) : ""}`);
    }
    if (j.memAfterLoad) for (const [k, m] of [["MEM0", j.memAfterLoad], ["MEM1", j.memAfterDrags]]) if (m) console.log(`${name} ${k} ` + Object.entries(m).filter(([a]) => a !== "gpu").map(([a, b]) => `${a} ${b}`).join(" ") + ` texMB ${m.gpu?.texMB} rbMB ${m.gpu?.rbMB} ntex ${m.gpu?.n ?? "-"}`);
    if (j.game) {
      const g = j.game, mv = g.moves ?? [];
      const p95s = mv.map((m) => st(m.int, "p95")).filter((x) => x != null).sort((a, b) => a - b);
      console.log(`${name} GAME moves ${mv.length} solvedAt ${g.solvedAt ?? "-"} perMove intP95 med ${f1(p95s[p95s.length >> 1])} max ${f1(p95s[p95s.length - 1])} all fps ${f1(g.allMoves?.fps)} int p50/p95 ${f1(st(g.allMoves?.interval))}/${f1(st(g.allMoves?.interval, "p95"))} raf p95 ${f1(st(g.allMoves?.rafMs, "p95"))} gpuOther p95 ${f1(st(g.allMoves?.gpuOther, "p95"))} | finish solved ${g.finish?.solved} fps ${f1(g.finish?.fps)} int p50/p95 ${f1(st(g.finish?.interval))}/${f1(st(g.finish?.interval, "p95"))} raf p95 ${f1(st(g.finish?.rafMs, "p95"))} gpuOther p95 ${f1(st(g.finish?.gpuOther, "p95"))} err ${g.error ?? "-"}`);
    }
    if (j.error) console.log(`${name} ERROR ${j.error.slice(0, 200)}`);
  }
}

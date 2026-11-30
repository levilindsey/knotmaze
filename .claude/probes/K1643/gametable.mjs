// K1643 s1: one line per run for the gameplay (moves, finish) and memory phases of k1643.mjs outputs.
// node gametable.mjs <outDir> [names...]
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2];
const want = process.argv.slice(3);
const files = fs.readdirSync(dir).filter((f) => /^[a-zA-Z0-9]+\.json$/.test(f) && (!want.length || want.includes(f.slice(0, -5))));
const f1 = (x) => (x == null ? "-" : typeof x === "number" ? x.toFixed(1) : String(x));
const loopStr = (lb) => (lb ? Object.entries(lb).map(([k, v]) => `${k} ${v[0]}`).join(" ") : "-");
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const name = f.slice(0, -5);
  if (j.memAfterLoad) {
    const a = j.memAfterLoad, b = j.memAfterDrags;
    const workers = (m) => Object.entries(m).filter(([k]) => k !== "main" && k !== "gpu").reduce((s, [, v]) => s + (typeof v === "number" ? v : 0), 0);
    console.log(`${name} mem: main ${f1(a.main)} -> ${f1(b?.main)} MB (after GC), workers ${f1(workers(a))} -> ${f1(b ? workers(b) : null)} MB, GPU tex ${f1(a.gpu?.texMB)} -> ${f1(b?.gpu?.texMB)} MB (${a.gpu?.texN} -> ${b?.gpu?.texN}), rb ${f1(a.gpu?.rbMB)} MB, canvas ${a.gpu?.canvas?.join("x")}`);
  }
  const g = j.game;
  if (!g) continue;
  for (const [k, ph] of [["moves", g.allMoves], ["finish", g.finish]]) {
    if (!ph) continue;
    const gf = ph.gf ?? {};
    console.log(`${name} ${k}: ${ph.wallMs} ms, fps ${f1(ph.fps)}, interval p50/p95/max ${f1(ph.interval?.p50)}/${f1(ph.interval?.p95)}/${f1(ph.interval?.max)}, rAF mean ${f1(ph.rafMs?.mean)} (busy ${f1(ph.rafBusyPct)} %, cdp ${f1(ph.cdp?.mainBusyPct)} %), gf rebuilds ${ph.gfRebuilds}/${ph.loopFrames}, gw p50 ${f1(gf.gwMs?.p50)}, main p50 ${f1(gf.mainMs?.p50)}, tables p50 ${f1(gf.tablesMs?.p50)}, gpuGf p50 ${f1(ph.gpuGf?.p50)}, gpuOther p95/max ${f1(ph.gpuOther?.p95)}/${f1(ph.gpuOther?.max)}, substeps/s ${f1(ph.substepsPerS)}, asleep ${ph.asleep}, flags ${loopStr(ph.loopBy)}`);
  }
  console.log(`${name} game: moves ${g.moves?.length}, solvedAt ${g.solvedAt}, per-move fps ${(g.moves ?? []).map((m) => m.fps).join(" ")}, confetti ${JSON.stringify(g.confetti?.stats ?? null)}`);
}

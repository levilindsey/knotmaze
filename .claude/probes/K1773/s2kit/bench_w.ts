// K1773 s2: bench73's workload (A_4 or L in Node: settle 0-400, drag 400-1400, release, to 1600) on three variants:
//   M  = <rootM> unpatched (plain JS),
//   CJ = <rootC> (mk.ps1's patched copy) with the glue in "js" mode (the JS function, timed per call),
//   CW = <rootC> with the WASM collision.
// Exactness: the positions + z hash at every 100th substep must be equal across all three. With K1773_CHECK=1 the
// glue also runs the JS function on clones at every WASM call and compares positions, z, collector and violation
// rows bit for bit (timings are then void). Rounds rotate the order. Run under the perf lock:
//   node scripts/run_node.mjs .claude/probes/K1773/s2kit/bench_w.ts <rootM> <rootC> [rounds=3] [link=A]
import { resolve } from "node:path";

const [, , rootM, rootC, roundsArg, linkArg] = process.argv;
const ROUNDS = +(roundsArg ?? 3);
const SUBSTEP = 1 / 120;
const QUERIES: Record<string, string> = {
  A: "?4.FGH1HtvQeDjm6e4BII&am=instant",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
};
const QUERY = QUERIES[linkArg ?? "A"];
const fsUrl = (root: string, p: string): string => "/@fs/" + resolve(root, p).replace(/\\/g, "/");
async function load(root: string) {
  const { ParticleSystem } = await import(/* @vite-ignore */ fsUrl(root, "src/physics/particle_system.ts"));
  const { buildSceneGraph } = await import(/* @vite-ignore */ fsUrl(root, "src/core/scene_graph.ts"));
  const { parseParams } = await import(/* @vite-ignore */ fsUrl(root, "src/ui/url_state.ts"));
  return { ParticleSystem, buildSceneGraph, parseParams };
}
const modM = await load(rootM);
const modC = await load(rootC);
const glue = await import(/* @vite-ignore */ fsUrl(rootC, "src/physics/k1773_wasm/coll_glue.ts"));

function mix(hash: { h: number }, a: Float32Array): void {
  const u = new Uint32Array(a.buffer, a.byteOffset, a.length);
  for (let i = 0; i < u.length; i++) { hash.h ^= u[i]; hash.h = Math.imul(hash.h, 0x01000193) >>> 0; }
}

type K = "M" | "CJ" | "CW";
function run(k: K) {
  const m = k === "M" ? modM : modC;
  if (k !== "M") glue.setMode(k === "CJ" ? "js" : "wasm");
  glue.resetStats();
  const p = m.parseParams(QUERY);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  const anyPs = ps as unknown as { zPos: Float32Array };
  let cx = 0, cy = 0;
  for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
  cx /= ps.particleCount; cy /= ps.particleCount;
  const hashes: string[] = [];
  const hash = { h: 0x811c9dc5 };
  let settleMs = 0, dragMs = 0, settleN = 0, dragN = 0;
  let dragCollMs = 0, dragCalls = 0, dragCopyMs = 0;
  for (let s = 0; s < 1600; s++) {
    if (s === 400) {
      let best = -1, bestD = Infinity;
      for (let i = 0; i < ps.particleCount; i++) {
        const dx = ps.positions[i * 2] - cx, dy = ps.positions[i * 2 + 1] - cy;
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = i; }
      }
      ps.grabAt(best, ps.positions[best * 2], ps.positions[best * 2 + 1]);
    }
    if (s >= 400 && s < 1400) {
      const t = s - 400;
      ps.dragTo(cx + 3 * Math.sin(t * 0.01), cy + 2 * Math.cos(t * 0.013));
    }
    if (s === 1400) ps.release();
    const st0 = glue.wasmStats();
    const before = { js: st0.jsMs, run: st0.runMs, cin: st0.copyInMs, cout: st0.copyOutMs, calls: st0.calls + st0.jsCalls };
    const t0 = performance.now();
    const n = ps.beginFrame(SUBSTEP);
    for (let q = 0; q < n; q++) ps.runSubstep(tuning);
    const dt = performance.now() - t0;
    if (s < 400) { settleMs += dt; settleN += n; } else if (s < 1400) {
      dragMs += dt; dragN += n;
      const st = glue.wasmStats();
      dragCollMs += st.jsMs - before.js + st.runMs - before.run;
      dragCopyMs += st.copyInMs - before.cin + st.copyOutMs - before.cout;
      dragCalls += st.calls + st.jsCalls - before.calls;
    }
    if ((s + 1) % 100 === 0) {
      hash.h = 0x811c9dc5;
      mix(hash, ps.positions);
      mix(hash, anyPs.zPos);
      hashes.push(hash.h.toString(16).padStart(8, "0"));
    }
  }
  const st = glue.wasmStats();
  return {
    hashes, settle: settleMs / settleN, drag: dragMs / dragN, n: ps.particleCount,
    coll: dragCalls ? dragCollMs / dragN : NaN, copy: dragCalls ? dragCopyMs / dragN : NaN,
    callsPerSub: dragCalls / dragN, checked: st.checked, mismatches: st.mismatches, first: st.first,
  };
}

const KS: K[] = ["M", "CJ", "CW"];
const res: Record<K, { settle: number[]; drag: number[]; coll: number[]; copy: number[] }> = {
  M: { settle: [], drag: [], coll: [], copy: [] }, CJ: { settle: [], drag: [], coll: [], copy: [] }, CW: { settle: [], drag: [], coll: [], copy: [] },
};
const hs: Partial<Record<K, string>> = {};
let diverge = false;
let mism = 0;
for (let r = 0; r < ROUNDS; r++) {
  const order = KS.map((_, q) => KS[(q + r) % 3]);
  for (const k of order) {
    const o = run(k);
    res[k].settle.push(o.settle); res[k].drag.push(o.drag); res[k].coll.push(o.coll); res[k].copy.push(o.copy);
    const h = o.hashes.join(" ");
    if (hs[k] !== undefined && hs[k] !== h) console.log(`${k}: NOT REPEATABLE`);
    hs[k] = h;
    mism += o.mismatches;
    console.log(
      `round ${r} ${k}: settle ${o.settle.toFixed(3)} drag ${o.drag.toFixed(3)} ms/substep` +
        (k === "M" ? "" : `, collision ${o.coll.toFixed(3)} copies ${o.copy.toFixed(3)} ms/substep (${o.callsPerSub.toFixed(2)} calls/substep)`) +
        (o.checked ? `, checked ${o.checked} calls, mismatches ${o.mismatches}${o.first ? ` FIRST ${o.first}` : ""}` : "") +
        `, ${o.n} particles`,
    );
  }
  if (hs.M !== hs.CJ || hs.M !== hs.CW) diverge = true;
}
const med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(`digest: ${diverge ? "DIVERGE" : "equal at all 16 checkpoints (M, CJ, CW)"}\n  M  ${hs.M}${diverge ? `\n  CJ ${hs.CJ}\n  CW ${hs.CW}` : ""}`);
console.log(
  `SUMMARY ${linkArg ?? "A"} settle M ${med(res.M.settle).toFixed(3)} CJ ${med(res.CJ.settle).toFixed(3)} CW ${med(res.CW.settle).toFixed(3)}` +
    ` | drag M ${med(res.M.drag).toFixed(3)} CJ ${med(res.CJ.drag).toFixed(3)} CW ${med(res.CW.drag).toFixed(3)} CW/M ${(med(res.CW.drag) / med(res.M.drag)).toFixed(3)}` +
    ` | drag collision ms/substep CJ ${med(res.CJ.coll).toFixed(3)} CW ${med(res.CW.coll).toFixed(3)} (+copies ${med(res.CW.copy).toFixed(3)}) CW/CJ ${(med(res.CW.coll) / med(res.CJ.coll)).toFixed(3)}` +
    (mism ? ` | CHECK MISMATCHES ${mism}` : ""),
);
process.exit(diverge || mism ? 1 : 0);

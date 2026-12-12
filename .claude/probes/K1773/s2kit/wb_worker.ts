// K1773 s2: bench_w.ts's workload in a browser module worker (served by wb.mjs's Vite dev server from mk.ps1's -Out,
// which holds src = the WASM-patched copy and srcm = the unpatched one). Variants as in bench_w: M (srcm, plain JS),
// CJ (src, glue "js" mode), CW (src, WASM). No gf, no app, nothing else on the page.
// With Chrome's --js-flags=--allow-natives-syntax, it also reports V8's optimization status of the hot functions.
import * as PSm from "./srcm/physics/particle_system";
import * as SGm from "./srcm/core/scene_graph";
import * as USm from "./srcm/ui/url_state";
import * as Fm from "./srcm/physics/forces";
import * as PSc from "./src/physics/particle_system";
import * as SGc from "./src/core/scene_graph";
import * as USc from "./src/ui/url_state";
import * as glue from "./src/physics/k1773_wasm/coll_glue";

const SUBSTEP = 1 / 120;
const QUERIES: Record<string, string> = {
  A: "?4.FGH1HtvQeDjm6e4BII&am=instant",
  L: "?3.FCBQ1H6L4-6NPbeg8HHN09w",
};
type K = "M" | "CJ" | "CW";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mods: Record<"M" | "C", { ParticleSystem: any; buildSceneGraph: any; parseParams: any }> = {
  M: { ParticleSystem: PSm.ParticleSystem, buildSceneGraph: SGm.buildSceneGraph, parseParams: USm.parseParams },
  C: { ParticleSystem: PSc.ParticleSystem, buildSceneGraph: SGc.buildSceneGraph, parseParams: USc.parseParams },
};

function mix(hash: { h: number }, a: Float32Array): void {
  const u = new Uint32Array(a.buffer, a.byteOffset, a.length);
  for (let i = 0; i < u.length; i++) { hash.h ^= u[i]; hash.h = Math.imul(hash.h, 0x01000193) >>> 0; }
}

function run(k: K, query: string) {
  const m = k === "M" ? mods.M : mods.C;
  if (k !== "M") glue.setMode(k === "CJ" ? "js" : "wasm");
  glue.resetStats();
  const p = m.parseParams(query);
  const tuning = {
    temperature: 0, slack: p.slack, drag: p.drag, repulsion: p.repulsion, bend: p.bend,
    smooth: p.smooth, stiffness: p.stiffness, gridAlign: p.gridAlign, threadWidth: p.threadWidth,
  };
  const graph = m.buildSceneGraph({ ...p, title: "", glyphs2: "" }).graph;
  const ps = new m.ParticleSystem(graph);
  let cx = 0, cy = 0;
  for (let i = 0; i < ps.particleCount; i++) { cx += ps.positions[i * 2]; cy += ps.positions[i * 2 + 1]; }
  cx /= ps.particleCount; cy /= ps.particleCount;
  const hashes: string[] = [];
  const hash = { h: 0x811c9dc5 };
  let settleMs = 0, dragMs = 0, settleN = 0, dragN = 0, dragCollMs = 0, dragCalls = 0, dragCopyMs = 0;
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
    const b = { js: st0.jsMs, run: st0.runMs, cin: st0.copyInMs, cout: st0.copyOutMs, calls: st0.calls + st0.jsCalls };
    const t0 = performance.now();
    const n = ps.beginFrame(SUBSTEP);
    for (let q = 0; q < n; q++) ps.runSubstep(tuning);
    const dt = performance.now() - t0;
    if (s < 400) { settleMs += dt; settleN += n; } else if (s < 1400) {
      dragMs += dt; dragN += n;
      const st = glue.wasmStats();
      dragCollMs += st.jsMs - b.js + st.runMs - b.run;
      dragCopyMs += st.copyInMs - b.cin + st.copyOutMs - b.cout;
      dragCalls += st.calls + st.jsCalls - b.calls;
    }
    if ((s + 1) % 100 === 0) {
      hash.h = 0x811c9dc5;
      mix(hash, ps.positions);
      mix(hash, (ps as { zPos: Float32Array }).zPos);
      hashes.push(hash.h.toString(16).padStart(8, "0"));
    }
  }
  return {
    hashes, settle: settleMs / settleN, drag: dragMs / dragN, n: ps.particleCount,
    coll: dragCalls ? dragCollMs / dragN : NaN, copy: dragCalls ? dragCopyMs / dragN : NaN, callsPerSub: dragCalls / dragN,
  };
}

function optStatus(): Record<string, string> {
  const out: Record<string, string> = {};
  let get: ((f: unknown) => number) | null = null;
  try {
    get = new Function("f", "return %GetOptimizationStatus(f)") as (f: unknown) => number;
  } catch {
    return { note: "no --allow-natives-syntax" };
  }
  // The active tier, through V8's %ActiveTierIs* (robust across versions; the status bit layout is not).
  const tiers = ["Ignition", "Sparkplug", "Maglev", "Turbofan"].map((t) => {
    try {
      return [t, new Function("f", `return %ActiveTierIs${t}(f)`) as (f: unknown) => boolean] as const;
    } catch {
      return [t, null] as const;
    }
  });
  const fns: Record<string, unknown> = {
    "M applySegmentCollision": Fm.applySegmentCollision,
    "M applyRepulsion": (Fm as Record<string, unknown>).applyRepulsion,
  };
  for (const [k, f] of Object.entries(fns)) {
    if (typeof f !== "function") { out[k] = "absent"; continue; }
    const tier = tiers.filter(([, fn]) => fn !== null && fn(f)).map(([t]) => t).join(",") || "none";
    out[k] = `status ${get(f)}, active tier ${tier}`;
  }
  return out;
}

self.onmessage = (e: MessageEvent) => {
  const { link, rounds, variants } = e.data as { link: string; rounds: number; variants: K[] };
  const query = QUERIES[link];
  const KS = variants;
  const res: Record<string, { settle: number[]; drag: number[]; coll: number[]; copy: number[] }> = {};
  for (const k of KS) res[k] = { settle: [], drag: [], coll: [], copy: [] };
  const hs: Record<string, string> = {};
  let diverge = false;
  const say = (line: string) => (self as unknown as Worker).postMessage({ line });
  for (let r = 0; r < rounds; r++) {
    const order = KS.map((_, q) => KS[(q + r) % KS.length]);
    for (const k of order) {
      const o = run(k, query);
      res[k].settle.push(o.settle); res[k].drag.push(o.drag); res[k].coll.push(o.coll); res[k].copy.push(o.copy);
      const h = o.hashes.join(" ");
      if (hs[k] !== undefined && hs[k] !== h) say(`${k}: NOT REPEATABLE`);
      hs[k] = h;
      say(`round ${r} ${k}: settle ${o.settle.toFixed(3)} drag ${o.drag.toFixed(3)} ms/substep` +
        (k === "M" ? "" : `, collision ${o.coll.toFixed(3)} copies ${o.copy.toFixed(3)} ms/substep (${o.callsPerSub.toFixed(2)} calls/substep)`) +
        `, ${o.n} particles`);
    }
    for (const k of KS) if (hs[k] !== hs[KS[0]]) diverge = true;
  }
  const med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];
  const f = (k: string, key: "settle" | "drag" | "coll" | "copy") => (res[k] ? med(res[k][key]).toFixed(3) : "-");
  say(`digest: ${diverge ? "DIVERGE" : `equal at all 16 checkpoints (${KS.join(", ")})`}\n  ${KS[0]} ${hs[KS[0]]}`);
  say(`SUMMARY ${link} settle M ${f("M", "settle")} CJ ${f("CJ", "settle")} CW ${f("CW", "settle")}` +
    ` | drag M ${f("M", "drag")} CJ ${f("CJ", "drag")} CW ${f("CW", "drag")}` +
    (res.M && res.CW ? ` CW/M ${(med(res.CW.drag) / med(res.M.drag)).toFixed(3)}` : "") +
    ` | drag collision ms/substep CJ ${f("CJ", "coll")} CW ${f("CW", "coll")} (+copies ${f("CW", "copy")})` +
    (res.CJ && res.CW ? ` CW/CJ ${(med(res.CW.coll) / med(res.CJ.coll)).toFixed(3)}` : ""));
  (self as unknown as Worker).postMessage({ done: true, diverge, digest: hs[KS[0]], opt: optStatus() });
};

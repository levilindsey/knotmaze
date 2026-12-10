// K1604 s11: the inherited windows (gf_inherit.ts). An end-chain arc E leaving a junction near a crossing of its
// through thread U inherits that crossing's window, so the crossing's over thread O cuts E's outline there too, with
// the soft fade at the crossing's angle (Levi's pick, stage 10 column 4). The bake runs on the CPU over T's vertices;
// the pack appends the entries to the gap table and flags only the gap texels of vertices that have one, so a pixel on
// any other arc reads exactly master's texels and takes master's path (the shader's lkGF / uGi gates).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { FieldScene } from "../../src/render/field/scene";
import { buildTables, type GfTables } from "../../src/render/gpu_field/tables";
import { gfGapHeads, gfInheritBake, gfInheritFinish, gfInheritGw, gfInheritGwCache, gfInheritPack, gfInheritRowCache, gfInheritRows, inhKeyDepth, INH_FLAG, type GfInheritSource } from "../../src/render/gpu_field/gf_inherit";
import { GfEval } from "../../src/render/gpu_field/eval";
import { GF_TW } from "../../src/render/gpu_field/gf_pack";
import { lookForm } from "../../src/render/gpu_field/gf_look";
import { gfFs } from "../../src/render/gpu_field/gf_glsl";

const dir = join(__dirname, "field", "scenes");
const load = (n: string): FieldScene => {
  const s = JSON.parse(readFileSync(join(dir, n), "utf8")) as FieldScene;
  s.look.ctrlArc ??= 0.47;
  return s;
};
const AA = 0.5 / 320;

/** A gap table of default texels (-64, -1, 0, 0) over T's vertices (one sample per vertex, open chains' leading
 * extension vertex dropped, as the gap table samples them), padded to whole rows. */
function source(T: GfTables): GfInheritSource {
  const nC = T.nC, gBase = new Int32Array(nC), gCount = new Int32Array(nC), gClosed = new Uint8Array(nC);
  let pb = 0;
  for (let c = 0; c < nC; c++) {
    const closed = T.cClosed[c] > 0.5, ext = !closed && Math.fround(T.vs[T.cV0[c]]) < 0 ? 1 : 0;
    gBase[c] = pb; gCount[c] = T.cNV[c] - ext; gClosed[c] = closed ? 1 : 0; pb += gCount[c] + gClosed[c];
  }
  const hb = Math.ceil(pb / GF_TW) * GF_TW, V = new Float32Array(4 * hb);
  for (let i = 0; i < hb; i++) { V[4 * i] = -64 + (i % 7) * 0.25; V[4 * i + 1] = -1; V[4 * i + 2] = i % 5; V[4 * i + 3] = (i % 3) / 1024; }
  // the fixtures are in h = 1 units: the look's margin, fade and fill scale with h
  return { V, gBase, gCount, gClosed, arcPer: () => 0.6, fillHalf: T.h, margin: 0.54 * T.h, fade: 1.08 * T.h };
}
const bakeOf = (n: string) => {
  const T = buildTables(load(n), { aa: AA });
  const S = source(T);
  return { T, S, B: gfInheritBake(T, S) };
};

describe("K1604 s11 inherited windows: the bake", () => {
  it("records the crossing and junction inputs on the tables", () => {
    const T = buildTables(load("j_cross.json"), { aa: AA });
    // j_cross: chain 2 over chain 0 at s 16 / 18.5; the junction's arms: chain 0 through both ways, chain 1's end
    expect(Array.from(T.inhX!)).toEqual([2, 16, 0, 18.499999999999993]);
    expect(Array.from(T.inhJ0!)).toEqual([0, 3]);
    expect(Array.from(T.inhA!)).toEqual([0, 0, 16, 1, 1, 1, 0, 1, 0, 0, 16, -1]);
  });
  it("pins the counts on the fixtures (entries, vertices, crossings, arms, drops)", () => {
    const counts = (n: string) => { const { B } = bakeOf(n); return [B.entries, B.vertices, B.crossings, B.arms, B.gt1, B.gt2, B.droppedAll]; };
    // an end arm next to a crossing of its through thread: j_cross (the over passes beside the junction) and
    // j_hook_cross (the over is the other junction's end arm) inherit one crossing's window on one arm
    expect(counts("j_cross.json")).toEqual([7, 7, 1, 1, 0, 0, 0]);
    expect(counts("j_hook_cross.json")).toEqual([7, 7, 1, 1, 0, 0, 0]);
    // the crossing is between two end arms (no through thread to inherit from), or there is no junction or crossing
    for (const n of ["j_pair_cross.json", "k42.json", "kink.json", "oblique30.json", "x4_ends.json", "t90.json", "dead_end.json"]) {
      expect(counts(n), n).toEqual([0, 0, 0, 0, 0, 0, 0]);
    }
  });
  it("names the crossing's over thread on the end chain, inside the window's reach", () => {
    const { B } = bakeOf("j_cross.json");
    expect([...B.byChain.keys()]).toEqual([1]);
    const M = B.byChain.get(1)!;
    const ks = [...M.keys()].sort((a, b) => a - b);
    for (const k of ks) {
      const L0 = M.get(k)!;
      expect(L0.length).toBe(1);
      expect(L0[0].o).toBe(2);
      expect(L0[0].wm).toBeGreaterThanOrEqual(-0.3);
      expect(L0[0].wm).toBeLessThanOrEqual(1);
      expect(L0[0].sx).toBeGreaterThan(0);
      expect(L0[0].sx).toBeLessThanOrEqual(1);
    }
    // the window shrinks away from the junction (wm = tEnd - t)
    const wms = ks.map((k) => M.get(k)![0].wm);
    for (let i = 1; i < wms.length; i++) expect(wms[i]).toBeLessThan(wms[i - 1]);
  });
});

describe("K1604 s11 inherited windows: the pack leaves every other texel alone", () => {
  it("flags exactly the vertices with an entry and appends the header and slots after the table", () => {
    const { T, S, B } = bakeOf("j_cross.json");
    const P = gfInheritPack(T, S, B);
    const hb = S.V.length / 4;
    expect(P.gi).toBe(hb);
    expect(P.texels % GF_TW).toBe(0);
    // the table's own texels: identical except the flag on w at the flagged vertices
    const flagged = new Set<number>();
    // the shader's walk (lkWinM): k less an open chain's leading extension vertex, clamped to [0, last]
    for (const [E, M] of B.byChain) {
      const closed = T.cClosed[E] > 0.5, ext = !closed && Math.fround(T.vs[T.cV0[E]]) < 0 ? 1 : 0;
      const last = closed ? S.gCount[E] : S.gCount[E] - 1;
      for (const k of M.keys()) flagged.add(S.gBase[E] + Math.min(Math.max(k - ext, 0), last));
    }
    let other = 0;
    for (let i = 0; i < S.V.length; i++) {
      const t = i >> 2;
      if (i % 4 === 3 && flagged.has(t)) expect(P.V[i]).toBe(S.V[i] + INH_FLAG);
      else if (P.V[i] !== S.V[i]) other++;
    }
    expect(other).toBe(0);
    // 7 vertices, 6 gap samples: chain 1's extension vertex and its first vertex share gap sample 0
    expect(B.vertices).toBe(7);
    expect(flagged.size).toBe(6);
    // the header: chain 1's entries (base, kLo, kHi); every other chain's base -1
    for (let c = 0; c < T.nC; c++) {
      const h = Array.from(P.V.subarray(4 * (hb + c), 4 * (hb + c) + 4));
      if (c !== 1) { expect(h[0]).toBe(-1); continue; }
      const ks = [...B.byChain.get(1)!.keys()];
      expect(h.slice(1, 3)).toEqual([Math.min(...ks), Math.max(...ks)]);
      // eight texels a vertex: right slots 0, 1, then left slots 0, 1; a slot = (o, wm, nk, scan), (sc, sinX, mc)
      const k = ks[0], at = h[0] + 8 * (k - h[1]); const e = B.byChain.get(1)!.get(k)![0];
      const s0 = 4 * (at + (e.right ? 0 : 4));
      expect(P.V[s0]).toBe(2);
      expect(P.V[s0 + 1]).toBeCloseTo(e.wm, 6);
      expect(P.V[s0 + 6]).toBeCloseTo(e.sx, 6);
      expect(P.V[s0 + 7]).toBe(e.mc);
      expect(P.V[s0 + 8]).toBe(-1); // the second slot on that border is empty
      expect(P.V[4 * (at + (e.right ? 4 : 0))]).toBe(-1); // and the other border's first
    }
  });
  it("leaves the table untouched and the uniform off (gi 0) when nothing inherits", () => {
    const T = buildTables(load("j_pair_cross.json"), { aa: AA });
    const S = source(T);
    const nPos = S.V.length / 4;
    const kcv = Array.from({ length: T.nC }, (_, c) => ({ nCtrl: 1, closed: T.cClosed[c] > 0.5, arcPer: 0.6 }));
    const chainSamples = Array.from({ length: T.nC }, (_, c) => ({ count: S.gCount[c] }));
    expect(Array.from(gfGapHeads({ kcv, chainSamples }).gBase)).toEqual(Array.from(S.gBase));
    const V = S.V.slice();
    const R = gfInheritGw(T, { kcv, chainSamples }, V, nPos, { fillHalf: S.fillHalf, margin: S.margin, fade: S.fade });
    expect(R.gi).toBe(0);
    expect(R.V).toBe(V);
    expect(Array.from(R.V)).toEqual(Array.from(S.V));
  });
});

describe("K1604 s12 the split bake: rows with the tables, the finish on main", () => {
  const gw = (T: GfTables, S: GfInheritSource, V: Float32Array, o: { fillHalf: number; margin: number; fade: number }) => {
    const kcv = Array.from({ length: T.nC }, (_, c) => ({ nCtrl: 1, closed: T.cClosed[c] > 0.5, arcPer: 0.6 }));
    const chainSamples = Array.from({ length: T.nC }, (_, c) => ({ count: S.gCount[c] }));
    return gfInheritGw(T, { kcv, chainSamples }, V, S.V.length / 4, o);
  };
  const entries = (B: ReturnType<typeof gfInheritBake>) => JSON.stringify([...B.byChain].map(([c, M]) => [c, [...M]]));
  it("finishes the worker's rows into the whole bake, entry for entry", () => {
    for (const n of ["j_cross.json", "j_hook_cross.json", "j_pair_cross.json", "k42.json"]) {
      const { T, S, B } = bakeOf(n);
      const F = gfInheritFinish(T, S, gfInheritRows(T, S.margin, S.fade));
      expect(entries(F), n).toEqual(entries(B));
      expect([F.entries, F.vertices, F.crossings, F.arms, F.gt1, F.gt2, F.droppedAll, F.dropped], n).toEqual([B.entries, B.vertices, B.crossings, B.arms, B.gt1, B.gt2, B.droppedAll, B.dropped]);
    }
  });
  it("takes the tables' rows only when they were baked for this margin and fade, with the same table either way", () => {
    const T = buildTables(load("j_cross.json"), { aa: AA });
    const S = source(T);
    const o = { fillHalf: S.fillHalf, margin: S.margin, fade: S.fade };
    const R0 = gw(T, S, S.V.slice(), o);
    expect(R0.bake.rowsHere).toBe(true);
    const Tm = { ...T, inhR: gfInheritRows(T, o.margin, o.fade), inhG: Float64Array.of(o.margin, o.fade) };
    const R1 = gw(Tm, S, S.V.slice(), o);
    expect(R1.bake.rowsHere).toBe(false);
    expect([R1.gi, R1.texels]).toEqual([R0.gi, R0.texels]);
    expect(Array.from(R1.V.subarray(0, 4 * R1.texels))).toEqual(Array.from(R0.V.subarray(0, 4 * R0.texels)));
    // a slider move since the build: the rows are baked again here, for the new fade
    const o2 = { ...o, fade: o.fade * 1.25 };
    const R2 = gw(Tm, S, S.V.slice(), o2);
    expect(R2.bake.rowsHere).toBe(true);
    expect(Array.from(R2.V.subarray(0, 4 * R2.texels))).toEqual(Array.from(gw(T, S, S.V.slice(), o2).V.subarray(0, 4 * R2.texels)));
  });
  it("packs into the pooled array when it has room", () => {
    const { T, S, B } = bakeOf("j_cross.json");
    const P0 = gfInheritPack(T, S, B);
    expect(P0.V.length).toBeGreaterThanOrEqual(4 * P0.texels);
    const pool = new Float32Array(P0.V.length).fill(7);
    const P1 = gfInheritPack(T, S, B, pool);
    expect(P1.V).toBe(pool);
    expect(Array.from(P1.V.subarray(0, 4 * P1.texels))).toEqual(Array.from(P0.V.subarray(0, 4 * P0.texels)));
  });
});

describe("K1633 28B the bake caches: the same floats, hit or miss", () => {
  it("reuses an arm only on bit-identical inputs (rows, finish, pack)", () => {
    for (const n of ["j_cross.json", "j_hook_cross.json", "k42.json"]) {
      const T = buildTables(load(n), { aa: AA });
      const S = source(T);
      const o = { fillHalf: S.fillHalf, margin: S.margin, fade: S.fade };
      const kcv = Array.from({ length: T.nC }, (_, c) => ({ nCtrl: 1, closed: T.cClosed[c] > 0.5, arcPer: 0.6 }));
      const chainSamples = Array.from({ length: T.nC }, (_, c) => ({ count: S.gCount[c] }));
      const gwC = (oo: typeof o, gc?: ReturnType<typeof gfInheritGwCache>, rc?: ReturnType<typeof gfInheritRowCache>) =>
        gfInheritGw(T, { kcv, chainSamples }, S.V.slice(), S.V.length / 4, oo, gc, rc);
      const flat = (r: ReturnType<typeof gfInheritGw>) => Array.from(r.V.subarray(0, 4 * r.texels));
      const ref = gwC(o);
      const rc = gfInheritRowCache(), gc = gfInheritGwCache();
      // cold, then warm: the memo's floats are the bake's, value for value
      expect(flat(gwC(o, gc, rc)), n).toEqual(flat(ref));
      expect(flat(gwC(o, gc, rc)), n).toEqual(flat(ref));
      if (ref.bake.arms > 0) { expect(gc.hits, n).toBeGreaterThan(0); expect(rc.hits, n).toBeGreaterThan(0); }
      // one moved vertex: every affected arm misses, and the cached bake still equals the uncached one
      T.vx[T.cV0[0]] += 0.01; T.vy[T.cV0[0]] -= 0.004;
      expect(Array.from(gfInheritRows(T, o.margin, o.fade, rc)), n).toEqual(Array.from(gfInheritRows(T, o.margin, o.fade)));
      expect(flat(gwC(o, gc, rc)), n).toEqual(flat(gwC(o)));
      // a moved look (fade) misses too, with the same table
      const o2 = { ...o, fade: o.fade * 1.25 };
      expect(flat(gwC(o2, gc, rc)), n).toEqual(flat(gwC(o2)));
    }
  });
});

// K1604 s16 (Levi, 2026-11-28, on stage 14's version 1: the gradual fade is better at every place, but at six places it
// cut border where master cut nothing): the taper runs only on a window whose arm master's hard gate cuts somewhere
describe("K1604 s16 the taper flag", () => {
  const armMc = (T: GfTables): number[] => {
    const R = gfInheritRows(T, 0.54 * T.h, 1.08 * T.h); const out: number[] = [];
    for (let i = 0; i < R.length; i += 12 + 3 * R[i + 10]) out.push(R[i + 11]);
    return out;
  };
  it("reads the key depth exactly as the evaluator does", () => {
    for (const n of ["j_cross.json", "j_hook_cross.json", "j_pair_cross.json", "k42.json"]) {
      const T = buildTables(load(n), { aa: AA }); const ev = new GfEval(T) as unknown as { depth(c: number, s: number): number };
      for (let c = 0; c < T.nC; c++) for (let k = 0; k <= 200; k++) {
        const s = T.cS0[c] - 1 + ((T.cLen[c] + 2) * k) / 200;
        expect(inhKeyDepth(T, c, s), `${n} ${c} ${s}`).toBe(ev.depth(c, s));
      }
    }
  });
  it("flags a window where the over lies above the end chain's key, and not where both lie level", () => {
    for (const n of ["j_cross.json", "j_hook_cross.json"]) {
      const T = buildTables(load(n), { aa: AA });
      expect(armMc(T), n).toEqual([1]);
      // the end chain and the over at one depth (the six "no master cut nearby" places): the gate never passes
      const R = gfInheritRows(T, 0.54 * T.h, 1.08 * T.h); const E = R[0], O = R[1];
      const pinZ = T.pinZ.slice();
      for (const c of [E, O]) for (let i = T.cPin0[c]; i < T.cPin0[c] + T.cPinN[c]; i++) pinZ[i] = 0;
      expect(armMc({ ...T, pinZ }), n).toEqual([0]);
    }
  });
  it("carries the arm's flag onto each entry it keeps (the pack test reads it back from the slot's B.w)", () => {
    const { B } = bakeOf("j_cross.json");
    for (const M of B.byChain.values()) for (const L0 of M.values()) for (const e of L0) expect(e.mc).toBe(1);
  });
});

describe("K1604 s11 inherited windows: the shader reads them only on flagged arcs", () => {
  const f = lookForm(gfFs(false, true));
  it("gates every inherited read on the flag and the uniform", () => {
    const one = f.replace(/\s+/g, " ");
    expect(one).toContain("uniform int uGi;");
    expect(one).toContain("lkGF = max(A.w, B.w) >= 512.0;");
    // K1604 s12/s13: a tier routed a flagged arc's pixel to the full program (by LKDK, not a discard inside
    // lkGap: ANGLE D3D11 X3507, a ~30 s draw-time recompile). K1633: the tier handles a flagged arc itself,
    // so lkInhAt runs in every program and no program discards for a flagged arc
    expect(one).toContain("bool iF = lkGF; iN = 0; if (iF) lkInhAt(cU, qU, p, tu);");
    expect(one).toContain("if (uGi <= 0) return;");
    // lkGwSlot takes the flag off before decoding the left code
    expect(one).toContain("if (A.w >= 512.0) A.w -= 1024.0; if (B.w >= 512.0) B.w -= 1024.0;");
    // the depth-only path and the fringe fallback that stage 10 applied everywhere apply only on flagged arcs
    expect(one).toContain("if (cS < 0 && !iF) br = 1;");
    expect(one).toContain("if (br == 1) { gA = max(gA, c1); g = max(g, c1); }");
  });
  // K1604 s14: row 11's hard edge was the far term's depth gate; past it the cut now tapers (lkInhRz).
  // K1633: in every program (the tier handles a flagged arc itself), still with no discard
  it("tapers the inherited far term below its depth gate, in every program, with no discard", () => {
    const one = f.replace(/\s+/g, " ");
    expect(one).not.toContain("if (!(zN > key + uZt)) continue;");
    // K1604 s16: only on a window whose entry carries the taper flag (B.w); elsewhere the gate alone
    expect(one).toContain("iTp[iN] = B.w; iN++;");
    // (K1456 S16: lkGap's loops are one, an inherited trip is inh with window ii; lkInhRz and lkInhRzOn are one
    // body, lkInhRzT, its mode on = false here)
    expect(one).toContain("float rz = 1.0; if (inh && !(zN > key + uZt)) rz = 0.0;");
    expect(one).toContain("if (rzOn || (inh && !(zN > key + uZt) && iTp[ii] > 0.5)) rz = lkInhRzT(o, s, rzOn ? pkey[j] - key - uZt : min(zN - key - uZt, 0.0), key, rzOn);");
    expect(one).toContain("float sinT = iSx[ii];");
    expect(one).toContain("float c1 = lkCut(d, sinT, exg, inh ? iW[ii] : wm, pxw, inh ? iSc[ii] : scA);");
    expect(one).toContain("} else { if (!(rz > 0.0)) continue; float cN = c1 * rz; g = max(g, cN); if (gA < 0.999) gA = max(gA, cN); }");
    const a = one.indexOf("float lkInhRzT("), b = one.indexOf("vec2 lkGap(");
    expect(a).toBeGreaterThan(0);
    expect(one.slice(Math.max(0, a - 13), a)).not.toBe("#ifndef TIER ");
    const body = one.slice(a, b);
    expect(body).not.toContain("discard");
    expect(body).toContain("if (e > 0.0) return 1.0;");
    expect(body).toContain("mz = mz0;");
    expect(body.trimEnd().endsWith("#endif")).toBe(false);
  });
});

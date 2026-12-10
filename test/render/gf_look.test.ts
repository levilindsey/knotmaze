// K1389: today's thread look under rp=gf (gf_look.ts). The look form finds
// its label sites in every program the pass draws (alone and over the reveal
// form) and leaves the originals as they were. s2: the colour table is static
// (section colours by ctrl), the positions place each sample in it from the
// current arcs, and the colour twin (lookColour) lerps the segment's two
// samples and clamps to the chain's.
import { describe, expect, it, vi } from "vitest";
vi.mock("../../src/render/paint_math", async (orig) => ({
  ...(await orig<typeof import("../../src/render/paint_math")>()),
  knotSection: (_D: unknown, _U: unknown, c: { ch: number }, ctrl: number, out: number[]) => { out[0] = ctrl; out[1] = c.ch; out[2] = 0; },
}));
vi.mock("../../src/render/paint_model", async (orig) => ({
  ...(await orig<typeof import("../../src/render/paint_model")>()),
  knotUniformValues: () => ({}),
}));
import { gfFs } from "../../src/render/gpu_field/gf_glsl";
import { cornerPlan, GF_TIERS } from "../../src/render/gpu_field/gf_pass";
import { revealForm } from "../../src/render/gpu_field/gf_reveal";
import { GfLookGate, GfLookTable, lookColour, lookFade, lookForm, lookGap, lookHi, lookKey, LOOK_COMP_FS, LOOK_R } from "../../src/render/gpu_field/gf_look";
import { kComposePaint, kRimOver, kTeleOver, type KChain, type KData, type KPaintState, type KUniforms } from "../../src/render/paint_math";

describe("K1389 look form", () => {
  const T = GF_TIERS[0];
  const programs = [...cornerPlan(T).map((e) => gfFs(false, true, e.tier)), gfFs(false, true)];
  it("finds its sites in every program the pass draws, alone and over the reveal form", () => {
    for (const src of programs) {
      for (const f of [lookForm(src), lookForm(revealForm(src))]) {
        expect(f).toContain("uniform highp sampler2D uLk; uniform highp sampler2D uLkP;");
        expect(f).toContain("lkJb = lkJ; lkSb = lkS; lkKb = lkK;");
        // K1456 S1b: one segment walk (lkWalk) feeds the colour, the paint, the pulse, the tele, the fan window and the FX
        // (K1456 S17: the label's read is lkCornerMix's first trip, which writes the walk, the colour and the gold)
        expect(f).toContain("if (lab >= 0) { vec4 lkW = vec4(0.0); float lkgp = 0.0; lq = lkCornerMix(lab, lkKib, p, lkQ0, lkW, lkgp);");
        expect(f).toContain("vec4 wq = lkWalk(c, q); vec4 cw = lkColourW(c, wq); float g = lkPaintW(wq); vec3 col = mix(cw.rgb, uGold, g);\n    if (i == 0) { lq = q; W = wq; lkCo = vec4(col, cw.a); lkOwnC = cw.rgb; gp = g; }");
        // the colour rides a second target; o0 keeps (ink, coverage)
        expect(f).toContain("o0 = vec4(oInk, oCov, lkHi, lkE); o1 = lkCo; o2 = vec4(lkHiC, lkHiA);");
        expect(f).toContain("layout(location = 0) out vec4 o0;\nlayout(location = 1) out vec4 o1;\nlayout(location = 2) out vec4 o2;");
        expect(f).not.toMatch(/\nout vec4 o0;/);
        // the ink band takes today's stroke profile, ending at W (inside form B's reach)
        expect(f).toContain("(1.0 - ss(uW - max(3.0 * uAA, 0.02 * uH), uW, D)) * ss(-uAA, uAA, D)");
        expect(f).not.toContain("ss(uW - uAA, uW + uAA, D)");
        // every label write records the label's piece or corner
        const labs = f.split(/labC = (?!-1)/).length - 1;
        const recs = f.split(/lkJ = /).length - 1;
        expect(recs).toBeGreaterThanOrEqual(Math.min(labs, 1));
      }
    }
    // the full program records its surfaces' pieces and corners
    const full = lookForm(programs[programs.length - 1]);
    expect(full).toContain("lkj[e] = j;");
    expect(full).toContain("lkJ = lkj[top];");
  });
  it("leaves the original programs as they were", () => {
    for (const src of programs) {
      expect(src).not.toContain("lkCo");
      expect(src).not.toContain("uLk");
      expect(src).not.toContain("out vec4 o1;\n#endif");
    }
    expect(gfFs(false, true)).toBe(programs[programs.length - 1]);
  });
  it("refuses a program without its anchors", () => {
    expect(() => lookForm("void main() {}")).toThrow(/gf look/);
  });
  it("composites the colour target, a label-less fringe taking its neighbour's", () => {
    expect(LOOK_COMP_FS).toContain("vec4 k = texelFetch(uCo, q, 0);");
    expect(LOOK_COMP_FS).toContain("vec3 C = k.a > 0.0 ? k.rgb : uFill;");
  });
  it("K1492: the border outline fades over the gap's whole ramp (the flag lane carries 1 - lkg)", () => {
    for (const src of programs) expect(lookForm(src)).toContain("lkHiA *= 1.0 - lkg2.y; if (lkCo.a > 0.0) lkCo.a = max(1.0 - lkg, 1.0 / 255.0);");
    // the composite's border alpha, mirrored on RGBA8 values (both targets round to 1/255)
    const u8 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255) / 255;
    const A = (x: number) => Math.min(1, Math.max(0, (x - 0.36) * 3.5));
    const alpha = (ink0: number, keep: number) => { const m = u8(Math.max(keep, 1 / 255)), ink = u8(ink0 * keep); return A(Math.min(ink / m, 1)) * m; };
    const was = (ink0: number, keep: number) => A(u8(ink0 * keep));
    // the band's full ink: the outline follows the gap's factor; the old threshold moved it only within [0.36, 0.65]
    let span = 0, spanWas = 0;
    for (let i = 0; i <= 1000; i++) {
      const keep = i / 1000;
      expect(Math.abs(alpha(1, keep) - keep)).toBeLessThan(0.006);
      if (alpha(1, keep) > 0.1 && alpha(1, keep) < 0.9) span++;
      if (was(1, keep) > 0.1 && was(1, keep) < 0.9) spanWas++;
    }
    expect(span / 1000).toBeGreaterThan(0.79);
    expect(spanWas / 1000).toBeLessThan(0.24);
    // a partial band (AA, thin threads) keeps its own alpha, scaled by the gap; no gap changes nothing
    for (const ink0 of [0.3, 0.45, 0.6, 0.8, 1]) {
      expect(alpha(ink0, 1)).toBeCloseTo(was(ink0, 1), 9);
      for (const keep of [0.25, 0.5, 0.75]) expect(Math.abs(alpha(ink0, keep) - A(u8(ink0)) * keep)).toBeLessThan(0.02);
    }
    expect(alpha(1, 0)).toBe(0);
  });
  it("K1415/K1417: the gap cut ramps over fadeP at the pixel and the gap clears to the background", () => {
    for (const src of programs) {
      const f = lookForm(src);
      expect(f).toContain("uniform float uLkF;");
      expect(f).toContain("vec2 lkGap(float key, vec2 p, vec2 qU, int cU)");
      // K1458: sc = the side's joint clearance scales (margin, fade), 1 away from a fused joint
      expect(f).toContain("float fw = max(uLkF * sc.y * bs * max(sinT, 0.2), 2.0 * uAA);");
      expect(f).toContain("float e = d - uH - uLkG * sc.x * bs;");
      expect(f).toContain("float kk = clamp((e + 0.5 * pxw) / max(fw, pxw), 0.0, 1.0);");
      expect(f).toContain("float cut = (1.0 - kk * kk * (3.0 - 2.0 * kk)) * inner * exg;");
      expect(f).not.toContain("CASE");
      // K1584 s10: lkBall's .y (a tight wedge's open form) recomputes the gap even where the coded cut is 0
      // K1604 s12: one lkGap call site (a second trip of the loop recomputes it with the ball's scale)
      // K1604 s13: the tier never discards inside lkGap (a value-returning function): ANGLE's D3D11 translation drops
      // the return after a discard, D3DCompile rejects the function (X3507) and the draw recompiles for ~30 s on the GPU
      // main thread; the tier sets lkDk there and discards in main's body (LKDK) instead.
      // K1633: the tier handles a flagged arc itself (lkInhAt in every program), so lkDk is never set for one;
      // the guard stands: no discard inside lkGap, in any program
      expect(f).not.toContain("if (iF) { discard;");
      expect(f).toContain("if (iF) lkInhAt(cU, qU, p, tu);");
      expect(f).toContain("#define LKDK if (lkDk) discard;");
      // K1673: the fringe pixel's gap comes from the same site (lkFringeSel picks its piece, lkFringeCut applies it), so
      // FXC compiles lkGap once; the discard stays after that site, in main
      // K1456 S1b: the fringe piece is picked before the label's branch, and one lookQ serves the label's piece or it
      expect(f).toContain("if (lab < 0 && (ink > 0.0 || cov > 0.0)) lkFj = lkFringeSel(p, lkCk);");
      expect(f).toContain("int lkQj = lab >= 0 ? lkJb : lkFj; vec2 lkQ0 = vec2(0.0); if (lkQj >= 0) lkQ0 = lookQ(lkQj, p);");
      expect(f).toContain("if (lkKb < BIG) { lkCq = lq; lkCk = lkKb; lkCc = lab; if (lkKib >= 0 && lkJb < 0) lkCc = lkCornerArm(lab, p, lkCq, lkCk); lkGo = true; } } else if (lkFj >= 0) { lkCq = lkQ0; lkCc = PC(lkFj); lkAr = lkArc(lkCc, lkCq); lkGo = true; }");
      expect(f).toContain("if (lkGo) { int lkgN = 1; for (int lkgI = 0; lkgI < lkgN; lkgI++) { lkg2 = lkGap(lkCk, p, lkCq, lkCc); if (lkgI > 0 || lab < 0) break; vec2 lkb2 = lkBall(p, lab, lkAr); if (lkb2.y > 0.0 || ((lkg2.x > 0.0 || lkg2.y > 0.0) && lkb2.x < 1.0)) { lkBs = lkb2.x; lkTw = lkb2.y; lkgN = 2; } } lkBs = 1.0; lkTw = 0.0; LKDK }");
      expect(f.split("lkGap(").length - 1).toBe(2); // its definition and the one call
      // K1456 S1b: one lkMarker site for the label and the fringe piece; lkFringeCut takes its cut
      expect(f).toContain("float lkMk = 0.0; if (lab >= 0 ? lkJb >= 0 : lkFj >= 0) lkMk = lkMarker(lab >= 0 ? lab : lkCc, lkAr, p);");
      expect(f).toContain("} else if (lkFj >= 0) { lkFringeCut(lkCk, lkMk, lkg2, ink, cov); }");
      expect(f).toContain("if (lab >= 0) { float lkg = lkg2.x; if (lkJb >= 0) { float mk = lkMk; lkg = max(lkg, mk); lkg2.y = max(lkg2.y, mk); } ink *= 1.0 - lkg; cov *= 1.0 - lkg2.y;");
    }
    expect(LOOK_COMP_FS).toContain("if (!(ink > 0.0) && !(cov > 0.0))");
    expect(LOOK_COMP_FS).not.toContain("CASE");
    expect(LOOK_COMP_FS).toContain("vec3 Sb = mix(S, vec3(0.055, 0.07, 0.10), 0.85); float m = k.a > 0.0 ? k.a : 1.0; float a = clamp((min(ink / m, 1.0) - 0.36) * 3.5, 0.0, 1.0) * m; if (uRvFx > 0.5) { float ia = clamp(c.z, 0.0, 1.0) * cov * (1.0 - a); o = vec4(C * ia + Sb * a * (1.0 - ia), ia + a * (1.0 - ia)); } else { float ia = clamp(hh.a, 0.0, 1.0) * cov * (1.0 - clamp(c.w, 0.0, 1.0)); o = vec4(hh.rgb * ia + Sb * a * (1.0 - ia), ia + a * (1.0 - ia)); }");
    expect(LOOK_COMP_FS).toContain("uniform float uRvFx;");
    expect(lookGap({ style: { casingWidth: 0.34, threadWidth: 0.26 } })).toBeCloseTo(0.07, 9);
    expect(lookFade({ fadeLength: 0.14 })).toBe(0.14);
    expect(lookFade({ fadeLength: -1 })).toBe(0);
  });
});

describe("K1389 s2 colour table", () => {
  // A chain on a line, x 0..4 in 5 samples, its 5 controls at arcs 0..4 (so sample k sits at ctrl k), and a closed
  // unit square of 4 samples, controls at arcs 0..3. The section read is mocked to write (ctrl, chain, 0), linear in
  // ctrl, so the table's lerp is exact and a colour reads back as its ctrl.
  const geom = new Float32Array(64);
  // chain 0: G0 at texel 0 (total 4, arcPer 1), arcs 0..4 at texels 1-2; chain 1: G0 at texel 4 (total 4, arcPer 1),
  // arcs 0..3 at texel 5
  geom.set([4, 1, 0, 0, 0, 1, 2, 3, 4, 0, 0, 0], 0);
  geom.set([4, 1, 0, 0, 0, 1, 2, 3], 16);
  const kd = { stat: new Float32Array(16), geom, reveal: new Float32Array(4), paint: new Float32Array(4) } as KData;
  const kcv = [
    { ch: 0, nCtrl: 5, closed: false, count: 5, geom: 0, total: 4 },
    { ch: 1, nCtrl: 4, closed: true, count: 4, geom: 4, total: 4 },
  ] as unknown as KChain[];
  const chainSamples = [
    { positions: new Float32Array([0, 0, 1, 0, 2, 0, 3, 0, 4, 0]), count: 5 },
    { positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), count: 4 },
  ];
  const R1 = LOOK_R + 1;
  it("lays out one header per chain, then each slot's section colours by ctrl", () => {
    const L = new GfLookTable();
    expect(L.build({ kd, kcv, chainSamples })).toBe(true);
    const d = L.data;
    // (first colour texel, first position, sample count, closed)
    expect([d[0], d[1], d[2], d[3]]).toEqual([2, 0, 5, 0]);
    expect([d[4], d[5], d[6], d[7]]).toEqual([2 + 5 * R1, 6 - 1, 4, 1]);
    expect(L.nColors).toBe(9 * R1);
    expect(L.nPos).toBe(5 + 5);
    // slot sl's texel i holds ctrl sl + i / R (the last the slot's end); an open chain stops at its last control
    for (const [sl, i] of [[0, 0], [1, 3], [2, LOOK_R], [4, 5]]) {
      const o = 4 * (2 + sl * R1 + i);
      expect(d[o]).toBeCloseTo(Math.min(4, sl + i / LOOK_R), 6);
      expect([d[o + 1], d[o + 3]]).toEqual([0, 1]);
    }
    const o = 4 * (2 + 5 * R1 + 3 * R1 + LOOK_R);
    expect(d[o]).toBeCloseTo(4, 6);
    expect(d[o + 1]).toBe(1);
    // a rebuild from the same state changes nothing, and moved arcs need no rebuild (the key reads no geometry)
    const v = L.version;
    expect(L.build({ kd, kcv, chainSamples })).toBe(false);
    expect(L.version).toBe(v);
    const k0 = lookKey({ kd, kcv, chainSamples });
    const g2 = geom.slice(); g2[5] = 0.5;
    expect(lookKey({ kd: { ...kd, geom: g2 }, kcv, chainSamples })).toBe(k0);
  });
  it("places the samples by the current arcs and lerps a segment's two colours", () => {
    const L = new GfLookTable();
    L.build({ kd, kcv, chainSamples });
    const P = L.positions({ kd, kcv, chainSamples });
    expect(Array.from(P.subarray(0, 10))).toEqual([0, R1, 2 * R1, 3 * R1, 4 * R1, 0, R1, 2 * R1, 3 * R1, 0]);
    expect(P.length % 64).toBe(0);
    const at = (c: number, k: number, u: number): number[] | null => lookColour(L, P, c, k, u);
    expect(at(0, 1, 0.25)![0]).toBeCloseTo(1.25, 6);
    expect(at(0, 1, 0.25)![1]).toBe(0);
    // the closed chain's last segment runs from sample 3 back to sample 0
    expect(at(1, 3, 0.5)![0]).toBeCloseTo(1.5, 6);
    expect(at(1, 3, 0.5)![1]).toBe(1);
    // clamped to the chain's samples
    expect(at(0, -1, 0.7)![0]).toBe(0);
    expect(at(0, 9, 0.5)![0]).toBeCloseTo(4, 6);
    // the arcs move (control 1 to arc 0.5): sample 1 (arc 1) is a third into slot 1, with no table rebuild
    const g2 = geom.slice(); g2[5] = 0.5;
    const P2 = L.positions({ kd: { ...kd, geom: g2 }, kcv, chainSamples });
    expect(lookColour(L, P2, 0, 1, 0)![0]).toBeCloseTo(1 + 1 / 3, 5);
    expect(lookColour(L, P2, 0, 0, 0.5)![0]).toBeCloseTo((0 + 1 + 1 / 3) / 2, 5);
  });
  it("indexes the field scene's kept samples (scene_export mapChain), not every sample", () => {
    // chain 0's sample 2 repeats sample 1: the pass's vertices are samples 0, 1, 3, 4, and the tail holds the end;
    // the ring's last sample repeats its first: no vertex, and the closing vertex is sample 0
    const cs2 = [
      { positions: new Float32Array([0, 0, 1, 0, 1, 0, 3, 0, 4, 0]), count: 5 },
      { positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 0]), count: 4 },
    ];
    const L = new GfLookTable();
    L.build({ kd, kcv, chainSamples: cs2 });
    const P = L.positions({ kd, kcv, chainSamples: cs2 });
    expect(Array.from(P.subarray(0, 10))).toEqual([0, R1, 3 * R1, 4 * R1, 4 * R1, 0, R1, 2 * R1, 0, 0]);
    // vertex 2 (sample 3) halfway to vertex 3 (sample 4): ctrl 3.5
    expect(lookColour(L, P, 0, 2, 0.5)![0]).toBeCloseTo(3.5, 6);
  });
  it("gives a chain without controls no label", () => {
    const L = new GfLookTable();
    const kc2 = [kcv[0], { ...kcv[1], nCtrl: 0 }] as unknown as KChain[];
    L.build({ kd, kcv: kc2, chainSamples });
    const P = L.positions({ kd, kcv: kc2, chainSamples });
    expect(lookColour(L, P, 1, 0, 0)).toBeNull();
    expect(lookColour(L, P, 0, 2, 0)![0]).toBeCloseTo(2, 6);
  });
  it("K1425: the border indication over black matches today's hi composition", () => {
    const U = {
      uKGold: new Float32Array([1, 0.82, 0.29]),
      uKHlPulse: new Float32Array([1, 1, 1]),
      uKTele: new Float32Array([0.9, 0.7, 0.2, 1]),
      uKHlHover: new Float32Array([1, 1, 1]),
    } as unknown as KUniforms;
    const cases: [number, number, number, number][] = [
      [0, 0, 0, 0], [1, 0, 0, 0], [0.4, 0.7, 0, 0], [0, 0, 0.8, 0], [0.2, 0.5, 0.6, 0.3], [0, 0.9, 0, 0.4],
    ];
    for (const [gp, pv, tt, rv] of cases) {
      const S = [0, 0, 0];
      const st: KPaintState = { p: gp, band: pv > 0, v: pv, rim: 0, tele: 0 };
      kComposePaint(U, S, st, 0);
      if (tt > 0) kTeleOver(U, S, tt);
      if (rv > 0) kRimOver(S, rv, U);
      const hi = lookHi([1, 0.82, 0.29], gp, [1, 1, 1], pv, [0.9, 0.7, 0.2], tt, [1, 1, 1], rv);
      expect(hi[0]).toBeCloseTo(S[0], 6);
      expect(hi[1]).toBeCloseTo(S[1], 6);
      expect(hi[2]).toBeCloseTo(S[2], 6);
      expect(hi[3]).toBeCloseTo(Math.max(gp, pv, tt, rv), 6);
    }
    // the look form carries the indication to a third target; the composite's
    // fill branch never reads it (the fill look stays byte-identical)
    const f = lookForm(gfFs(false, true));
    expect(f).toContain("lkHiC = uGold * lkgp;");
    expect(f).toContain("lkE = 0.7 * ss(0.62, 0.85, lke);");
    expect(f).toContain("lkHiA = clamp(max(max(lkgp, lkPulseHi), max(lkRimV, lkTeleHi)), 0.0, 1.0);");
    // K1447: no pulse hi inside a junction fan (today's fan fills dark there)
    expect(f).toContain("float lkFanWin(vec4 w)");
    // K1713: nor inside today's junction cuts (the border look's lookA cut, kJunctionCut / kJunctionSideCut)
    // (K1456 S1b: the fan window reads the label's walk; the cut, the label's tangent and foot; f1, the one lkFx read)
    expect(f).toContain("lkPulseHi = lkJb >= 0 && lkv > 0.0 ? lkv * lkFanWin(lkW) * lkJCut(lkTn, lkFt, p, lkF1) : 0.0;");
    expect(LOOK_COMP_FS).toContain("uniform sampler2D uHi;");
    expect(LOOK_COMP_FS).toContain("vec4 hh = texelFetch(uHi, q, 0);");
    expect(LOOK_COMP_FS).toContain("if (uLook == 0) o = vec4(C * cov, cov);");
  });
  it("lets the hash decide when the source has no revision", () => {
    const G = new GfLookGate();
    expect(G.changed({ kd, kcv, chainSamples })).toBe(true);
    expect(G.changed({ kd, kcv, chainSamples })).toBe(true);
  });
});

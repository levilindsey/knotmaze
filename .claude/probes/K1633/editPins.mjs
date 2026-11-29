import { readFileSync, writeFileSync } from "node:fs";
const load = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const save = (p, s) => writeFileSync(p, s.replace(/\n/g, "\r\n"));
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error("not found: " + a.slice(0, 70)); return s.replace(a, b); };

let f = load("test/render/gf_look.test.ts");
f = rep(f, `      // main thread; the tier sets lkDk there and discards in main's body (LKDK) instead
      expect(f).not.toContain("if (iF) { discard;");
      expect(f).toContain("if (iF) { lkDk = true; return vec2(0.0); }");`,
`      // main thread; the tier sets lkDk there and discards in main's body (LKDK) instead.
      // K1633: the tier handles a flagged arc itself (lkInhAt in every program), so lkDk is never set for one;
      // the guard stands: no discard inside lkGap, in any program
      expect(f).not.toContain("if (iF) { discard;");
      expect(f).toContain("if (iF) lkInhAt(cU, qU, p, tu);");`);
save("test/render/gf_look.test.ts", f);

let g = load("test/render/gf_inherit.test.ts");
g = rep(g, `    // K1604 s12: a tier routes a flagged arc's pixel to the full program before the inherited match; s13: by a flag
    // that main's body discards on (LKDK), not a discard inside lkGap (ANGLE D3D11: X3507, a ~30 s draw-time recompile)
    expect(one).toContain("bool iF = lkGF; iN = 0; #ifdef TIER if (iF) { lkDk = true; return vec2(0.0); } #else if (iF) lkInhAt(cU, qU, p, tu); #endif");`,
`    // K1604 s12/s13: a tier routed a flagged arc's pixel to the full program (by LKDK, not a discard inside
    // lkGap: ANGLE D3D11 X3507, a ~30 s draw-time recompile). K1633: the tier handles a flagged arc itself,
    // so lkInhAt runs in every program and no program discards for a flagged arc
    expect(one).toContain("bool iF = lkGF; iN = 0; if (iF) lkInhAt(cU, qU, p, tu);");`);
g = rep(g, `  // K1604 s14: row 11's hard edge was the far term's depth gate; past it the cut now tapers (lkInhRz), full program only
  it("tapers the inherited far term below its depth gate, in the full program only, with no discard", () => {`,
`  // K1604 s14: row 11's hard edge was the far term's depth gate; past it the cut now tapers (lkInhRz).
  // K1633: in every program (the tier handles a flagged arc itself), still with no discard
  it("tapers the inherited far term below its depth gate, in every program, with no discard", () => {`);
g = rep(g, `    const a = one.indexOf("float lkInhRz("), b = one.indexOf("vec2 lkGap(");
    expect(a).toBeGreaterThan(0);
    expect(one.slice(a - 13, a)).toBe("#ifndef TIER ");`,
`    const a = one.indexOf("float lkInhRz("), b = one.indexOf("vec2 lkGap(");
    expect(a).toBeGreaterThan(0);
    expect(one.slice(Math.max(0, a - 13), a)).not.toBe("#ifndef TIER ");`);
g = rep(g, `    expect(body).toContain("mz = mz0;");
    expect(body.trimEnd().endsWith("#endif")).toBe(true);`,
`    expect(body).toContain("mz = mz0;");
    expect(body.trimEnd().endsWith("#endif")).toBe(false);`);
save("test/render/gf_inherit.test.ts", g);
console.log("pins updated");
